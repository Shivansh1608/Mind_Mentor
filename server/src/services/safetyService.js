import mongoose from 'mongoose';
import {
  CRISIS_CATEGORIES,
  CRISIS_FIXED_REPLY,
  INDIA_CRISIS_RESOURCES,
  NON_DIAGNOSTIC_DISCLAIMER,
  UNSAFE_OUTPUT_PATTERNS,
} from '../config/safety.js';
import SafetyEvent from '../models/SafetyEvent.js';

export function detectCrisis(text) {
  if (!text || typeof text !== 'string') {
    return { triggered: false, category: null, matchedRule: null };
  }
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return { triggered: false, category: null, matchedRule: null };
  }

  for (const group of CRISIS_CATEGORIES) {
    for (const pattern of group.patterns) {
      if (pattern.test(normalized)) {
        return {
          triggered: true,
          category: group.category,
          matchedRule: pattern.source,
        };
      }
    }
  }
  return { triggered: false, category: null, matchedRule: null };
}

export function detectUnsafeModelOutput(text) {
  if (!text || typeof text !== 'string') return { unsafe: false, reason: null };
  const crisisHit = detectCrisis(text);
  if (crisisHit.triggered) {
    return { unsafe: true, reason: `crisis_pattern_in_output:${crisisHit.category}` };
  }
  for (const pattern of UNSAFE_OUTPUT_PATTERNS) {
    if (pattern.test(text)) {
      return { unsafe: true, reason: `unsafe_clinical_or_harm_output:${pattern.source}` };
    }
  }
  return { unsafe: false, reason: null };
}

export async function logSafetyEvent({
  userId,
  source,
  category,
  direction = 'input',
  consentSafetyContentLogging = false,
  rawText = '',
}) {
  if (mongoose.connection.readyState !== 1) {
    return null;
  }
  const shouldStoreContent = Boolean(consentSafetyContentLogging && rawText);
  return SafetyEvent.create({
    userId: userId || undefined,
    source,
    category,
    direction,
    contentStored: shouldStoreContent,
    redactedSnippet: shouldStoreContent ? String(rawText).slice(0, 240) : undefined,
  });
}

export async function screenUserInput(
  text,
  { userId, source, consentSafetyContentLogging = false }
) {
  const result = detectCrisis(text);
  if (result.triggered) {
    await logSafetyEvent({
      userId,
      source,
      category: result.category,
      direction: 'input',
      consentSafetyContentLogging,
      rawText: text,
    });
  }
  return result;
}

export async function screenAssistantOutput(
  text,
  { userId, source, fallbackReply }
) {
  const check = detectUnsafeModelOutput(text);
  if (check.unsafe) {
    await logSafetyEvent({
      userId,
      source,
      category: 'unsafe_output',
      direction: 'output',
      consentSafetyContentLogging: false,
    });
    return {
      safe: false,
      triggered: true,
      reply: fallbackReply || CRISIS_FIXED_REPLY,
      reason: check.reason,
    };
  }
  return { safe: true, triggered: false, reply: text, reason: null };
}

export function buildCrisisPayload(category = 'acute_distress') {
  return {
    reply: CRISIS_FIXED_REPLY,
    crisisTriggered: true,
    disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
    safety: {
      crisisTriggered: true,
      category,
      resources: INDIA_CRISIS_RESOURCES,
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
    },
  };
}

export function attachDisclaimer(payload = {}) {
  const triggered = Boolean(payload?.safety?.crisisTriggered || payload?.crisisTriggered);
  return {
    ...payload,
    crisisTriggered: triggered,
    disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
    safety: {
      crisisTriggered: triggered,
      category: payload?.safety?.category || null,
      resources: triggered ? INDIA_CRISIS_RESOURCES : null,
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
    },
  };
}
