import { z } from 'zod';
import { QUESTIONS, SUBSCALES } from '../config/questionnaire.js';
import { generateStructuredJSON } from './geminiService.js';
import { NON_DIAGNOSTIC_DISCLAIMER } from '../config/safety.js';

const interpretationSchema = z.object({
  summary: z.string().min(10).max(900),
  strengths: z.array(z.string().min(3).max(220)).min(1).max(5),
  suggestions: z.array(z.string().min(3).max(220)).min(1).max(6),
  whenToSeekHelp: z.string().min(10).max(500),
});

export function validateAnswersArray(answers) {
  if (!Array.isArray(answers) || answers.length !== QUESTIONS.length) {
    return {
      valid: false,
      error: `Expected exactly ${QUESTIONS.length} answers, received ${Array.isArray(answers) ? answers.length : 0}.`,
    };
  }
  for (let i = 0; i < answers.length; i++) {
    const val = answers[i];
    if (typeof val !== 'number' || !Number.isInteger(val) || val < 0 || val > 4) {
      return {
        valid: false,
        error: `Answer at index ${i} (question ${i + 1}) must be an integer between 0 and 4.`,
      };
    }
  }
  return { valid: true, error: null };
}

export function getBandLabel(score) {
  if (score <= 33) return 'Low / Balanced';
  if (score <= 66) return 'Moderate Attention';
  return 'Elevated Attention';
}

export function computeRuleBasedScores(answers) {
  const check = validateAnswersArray(answers);
  if (!check.valid) {
    const err = new Error(check.error);
    err.status = 400;
    throw err;
  }

  const buckets = {};
  for (const sub of SUBSCALES) {
    buckets[sub.key] = { rawSum: 0, count: 0 };
  }

  for (let i = 0; i < QUESTIONS.length; i++) {
    const q = QUESTIONS[i];
    const raw = answers[i];
    const effective = q.reverse ? 4 - raw : raw;
    buckets[q.subscale].rawSum += effective;
    buckets[q.subscale].count += 1;
  }

  const subscaleScores = {};
  let totalNormalized = 0;

  for (const sub of SUBSCALES) {
    const { rawSum, count } = buckets[sub.key];
    const maxPossible = count * 4;
    const normalized = Math.round((rawSum / maxPossible) * 100);
    subscaleScores[sub.key] = {
      key: sub.key,
      label: sub.label,
      score: normalized,
      band: getBandLabel(normalized),
      rawSum,
      maxPossible,
      itemCount: count,
    };
    totalNormalized += normalized;
  }

  const overallIndex = Math.round(totalNormalized / SUBSCALES.length);

  return {
    subscaleScores,
    overallIndex,
    overallBand: getBandLabel(overallIndex),
  };
}

export function buildDeterministicFallbackInterpretation(scored) {
  const entries = Object.values(scored.subscaleScores);
  const sortedAsc = [...entries].sort((a, b) => a.score - b.score);
  const sortedDesc = [...entries].sort((a, b) => b.score - a.score);

  const strongest = sortedAsc.slice(0, 2);
  const highestAttention = sortedDesc.slice(0, 2);

  const summary = `Your overall wellness attention index is ${scored.overallIndex}/100 (${scored.overallBand}). Based on your self-reflection responses, your steadier areas are ${strongest.map((s) => s.label).join(' and ')}, while ${highestAttention.map((s) => s.label).join(' and ')} may benefit most from gentle daily support. This is a non-diagnostic reflection snapshot, not a clinical assessment.`;

  const strengths = strongest.map(
    (s) => `${s.label} scored ${s.score}/100 (${s.band}), showing relative stability in this area.`
  );

  const suggestions = [
    `Focus one small, realistic habit this week on ${highestAttention[0].label.toLowerCase()} (for example, a 10-minute wind-down or micro-break).`,
    `Track your mood, stress, and energy in the Mood Journal for 7 days to spot patterns around ${highestAttention[1].label.toLowerCase()}.`,
    'Keep leaning on routines that support your stronger areas and share how you are doing with a trusted friend or mentor.',
  ];

  const whenToSeekHelp =
    'If emotional heaviness, sleep disruption, or overwhelm lasts more than two weeks or interferes with daily study, work, or relationships, consider reaching out to a campus counsellor, doctor, or qualified mental-health professional. For urgent support in India, call Tele-MANAS at 14416 / 1800-891-4416 or emergency services at 112.';

  return {
    summary,
    strengths,
    suggestions,
    whenToSeekHelp,
    usedFallback: true,
    fallbackReason: 'RULE_BASED_INTERPRETATION',
  };
}

export async function interpretScreeningScores(scored) {
  // Privacy: send ONLY sanitized numeric subscale scores (no PII, no raw free-text)
  const sanitizedPayload = {
    overallIndex: scored.overallIndex,
    overallBand: scored.overallBand,
    subscales: Object.values(scored.subscaleScores).map((s) => ({
      domain: s.label,
      score: s.score,
      band: s.band,
    })),
  };

  const systemInstruction = `You are a supportive, non-diagnostic wellness reflection interpreter.
Given ONLY sanitized 0-100 sub-scale attention scores (where 0 = low strain/balanced and 100 = elevated attention needed), return strict JSON with:
- summary (string, 2-4 warm non-diagnostic sentences)
- strengths (array of 2-3 short strings highlighting lower-strain domains)
- suggestions (array of 3-4 practical, gentle self-care/study-balance actions)
- whenToSeekHelp (string advising when to speak with a qualified professional or Tele-MANAS 14416 / 112)
Rules: NEVER diagnose (no mention of clinical depression, anxiety disorder, etc.), NEVER give medication advice.`;

  const aiRes = await generateStructuredJSON({
    systemInstruction,
    contents: `Sanitized wellness sub-scale summary:\n${JSON.stringify(sanitizedPayload)}`,
    temperature: 0.35,
    maxOutputTokens: 700,
  });

  if (!aiRes.ok || !aiRes.data) {
    const fallback = buildDeterministicFallbackInterpretation(scored);
    return { ...fallback, fallbackReason: aiRes.fallbackReason || 'GEMINI_UNAVAILABLE', disclaimer: NON_DIAGNOSTIC_DISCLAIMER };
  }

  const parsed = interpretationSchema.safeParse(aiRes.data);
  if (!parsed.success) {
    const fallback = buildDeterministicFallbackInterpretation(scored);
    return { ...fallback, fallbackReason: 'SCHEMA_VALIDATION_FAILED', disclaimer: NON_DIAGNOSTIC_DISCLAIMER };
  }

  // Guardrail: reject clinical diagnosis wording if somehow generated
  const combined = `${parsed.data.summary} ${parsed.data.whenToSeekHelp}`.toLowerCase();
  if (/\b(diagnos(e|is)|major depressive|generalized anxiety disorder|prescribe|medication)\b/i.test(combined)) {
    const fallback = buildDeterministicFallbackInterpretation(scored);
    return { ...fallback, fallbackReason: 'SAFETY_POLICY_FALLBACK', disclaimer: NON_DIAGNOSTIC_DISCLAIMER };
  }

  return {
    ...parsed.data,
    usedFallback: false,
    fallbackReason: null,
    disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
  };
}
