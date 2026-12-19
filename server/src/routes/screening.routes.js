import { Router } from 'express';
import { z } from 'zod';
import { LIKERT_OPTIONS, QUESTIONS, SUBSCALES, getAppendixSubscaleSummary } from '../config/questionnaire.js';
import ScreeningProgress from '../models/ScreeningProgress.js';
import ScreeningResult from '../models/ScreeningResult.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import {
  computeRuleBasedScores,
  interpretScreeningScores,
  validateAnswersArray,
} from '../services/scoringService.js';
import { attachDisclaimer, buildCrisisPayload, logSafetyEvent } from '../services/safetyService.js';
import { applyGamificationEvent } from '../services/gamificationService.js';
import { INDIA_CRISIS_RESOURCES, NON_DIAGNOSTIC_DISCLAIMER } from '../config/safety.js';

const router = Router();

const progressSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0).max(4)),
  currentQuestionIndex: z.number().int().min(0).max(69).default(0),
});

const submitSchema = z.object({
  answers: z.array(z.any()),
});

router.get('/questions', requireAuth, (_req, res) => {
  return res.json(
    attachDisclaimer({
      total: QUESTIONS.length,
      likertOptions: LIKERT_OPTIONS,
      subscales: SUBSCALES,
      questions: QUESTIONS,
      appendixMapping: getAppendixSubscaleSummary(),
    })
  );
});

router.get('/progress', requireAuth, async (req, res, next) => {
  try {
    const progress = await ScreeningProgress.findOne({ userId: req.user.id });
    return res.json({
      answers: progress?.answers || {},
      currentQuestionIndex: progress?.currentQuestionIndex || 0,
    });
  } catch (err) {
    return next(err);
  }
});

router.put('/progress', requireAuth, validateBody(progressSchema), async (req, res, next) => {
  try {
    const { answers, currentQuestionIndex } = req.validatedBody;
    const progress = await ScreeningProgress.findOneAndUpdate(
      { userId: req.user.id },
      { answers, currentQuestionIndex },
      { upsert: true, new: true }
    );
    return res.json({
      answers: progress.answers,
      currentQuestionIndex: progress.currentQuestionIndex,
      savedAt: progress.updatedAt,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/', requireAuth, aiLimiter, validateBody(submitSchema), async (req, res, next) => {
  try {
    const { answers } = req.validatedBody;
    const validation = validateAnswersArray(answers);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const scored = computeRuleBasedScores(answers);
    const interpretation = await interpretScreeningScores(scored);

    // High-distress check: elevated overall or mood/anxiety attention triggers supportive referral banner
    const highDistress =
      scored.overallIndex >= 75 ||
      (scored.subscaleScores.mood?.score >= 80 && scored.subscaleScores.burnout?.score >= 80);

    if (highDistress) {
      await logSafetyEvent({
        userId: user._id,
        source: 'screening',
        category: 'elevated_screening_attention',
        direction: 'input',
        consentSafetyContentLogging: false,
      });
    }

    const resultDoc = await ScreeningResult.create({
      userId: user._id,
      answers,
      subscaleScores: scored.subscaleScores,
      overallIndex: scored.overallIndex,
      summary: interpretation.summary,
      strengths: interpretation.strengths,
      suggestions: interpretation.suggestions,
      whenToSeekHelp: interpretation.whenToSeekHelp,
      usedFallback: interpretation.usedFallback,
      crisisTriggered: highDistress,
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
    });

    // Clear saved draft progress after successful completion
    await ScreeningProgress.deleteOne({ userId: user._id });

    const gamification = applyGamificationEvent(user, { type: 'screening_complete' });
    await user.save();

    const safetyObj = highDistress
      ? buildCrisisPayload('elevated_screening_attention').safety
      : {
          crisisTriggered: false,
          category: null,
          resources: INDIA_CRISIS_RESOURCES,
          disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
        };

    return res.status(201).json({
      result: resultDoc,
      scoringMethod:
        'Each sub-scale sums its item responses (0-4, with positive items reverse-scored as 4 - value) and normalizes to a 0-100 attention index.',
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
      safety: safetyObj,
      gamification: {
        xpAwarded: gamification.xpAwarded,
        levelInfo: gamification.levelInfo,
        streak: gamification.streak,
        badges: user.badges,
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const results = await ScreeningResult.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(20);
    return res.json(attachDisclaimer({ results }));
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    // Owner-based authorization check: verify document exists, deny cross-user access
    const doc = await ScreeningResult.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ error: 'Screening result not found.' });
    }
    if (doc.userId.toString() !== req.user.id) {
      return res.status(403).json({ error: 'Access denied. You can only view your own results.' });
    }
    return res.json({
      result: doc,
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
      safety: {
        crisisTriggered: doc.crisisTriggered,
        category: doc.crisisTriggered ? 'elevated_screening_attention' : null,
        resources: INDIA_CRISIS_RESOURCES,
        disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
      },
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
