import { Router } from 'express';
import { z } from 'zod';
import MoodEntry from '../models/MoodEntry.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { applyGamificationEvent } from '../services/gamificationService.js';
import {
  attachDisclaimer,
  buildCrisisPayload,
  screenUserInput,
} from '../services/safetyService.js';
import { generateWithGemini } from '../services/geminiService.js';
import { NON_DIAGNOSTIC_DISCLAIMER } from '../config/safety.js';

const router = Router();

const createMoodSchema = z.object({
  moodLabel: z.enum(['Happy', 'Neutral', 'Stressed', 'Anxious', 'Burned Out']).optional(),
  mood: z.string().optional(),
  moodScore: z.number().int().min(1).max(10).default(5),
  stressLevel: z.number().int().min(1).max(10).default(5),
  energyLevel: z.number().int().min(1).max(10).default(5),
  note: z.string().max(1000).optional().default(''),
});

const MOOD_LABEL_MAP = {
  happy: 'Happy',
  neutral: 'Neutral',
  calm: 'Happy',
  stressed: 'Stressed',
  anxious: 'Anxious',
  'burned out': 'Burned Out',
  burnedout: 'Burned Out',
};

router.post('/', requireAuth, validateBody(createMoodSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const body = req.validatedBody;
    const rawMood = (body.moodLabel || body.mood || 'Neutral').toString().trim();
    const resolvedLabel = MOOD_LABEL_MAP[rawMood.toLowerCase()] || 'Neutral';

    const safetyCheck = await screenUserInput(body.note, {
      userId: user._id,
      source: 'mood_journal',
      consentSafetyContentLogging: user.consentSafetyContentLogging,
    });

    const entry = await MoodEntry.create({
      userId: user._id,
      moodLabel: resolvedLabel,
      moodScore: body.moodScore,
      stressLevel: body.stressLevel,
      energyLevel: body.energyLevel,
      note: body.note,
      crisisTriggered: safetyCheck.triggered,
    });

    const gamification = applyGamificationEvent(user, { type: 'mood_entry' });
    await user.save();

    const baseResponse = {
      entry,
      gamification: {
        xpAwarded: gamification.xpAwarded,
        levelInfo: gamification.levelInfo,
        streak: gamification.streak,
        badges: user.badges,
      },
    };

    if (safetyCheck.triggered) {
      const crisis = buildCrisisPayload(safetyCheck.category);
      return res.status(201).json({
        ...baseResponse,
        disclaimer: crisis.disclaimer,
        safety: crisis.safety,
      });
    }

    return res.status(201).json(attachDisclaimer(baseResponse));
  } catch (err) {
    return next(err);
  }
});

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const days = Math.min(90, Math.max(1, Number(req.query.days) || 30));
    const since = new Date(Date.now() - days * 86400000);

    const entries = await MoodEntry.find({
      userId: req.user.id,
      createdAt: { $gte: since },
    })
      .sort({ createdAt: -1 })
      .limit(200);

    return res.json(attachDisclaimer({ days, entries }));
  } catch (err) {
    return next(err);
  }
});

router.get('/insight', requireAuth, aiLimiter, async (req, res, next) => {
  try {
    const days = Math.min(30, Math.max(1, Number(req.query.days) || 7));
    const since = new Date(Date.now() - days * 86400000);

    const entries = await MoodEntry.find({
      userId: req.user.id,
      createdAt: { $gte: since },
    }).sort({ createdAt: 1 });

    if (entries.length === 0) {
      return res.json(
        attachDisclaimer({
          insight: 'Log a few mood check-ins to unlock personalized trend reflections for your week.',
          usedFallback: true,
          stats: null,
        })
      );
    }

    const avg = (arr) => Number((arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1));
    const avgMood = avg(entries.map((e) => e.moodScore));
    const avgStress = avg(entries.map((e) => e.stressLevel));
    const avgEnergy = avg(entries.map((e) => e.energyLevel));

    // Only pass sanitized numeric trend summary (never raw notes)
    const numericSummary = {
      days,
      entryCount: entries.length,
      avgMoodOutOf10: avgMood,
      avgStressOutOf10: avgStress,
      avgEnergyOutOf10: avgEnergy,
    };

    const aiRes = await generateWithGemini({
      systemInstruction:
        'You are a gentle, non-diagnostic wellness reflection assistant. Given ONLY numeric mood/stress/energy averages, write 2-3 encouraging sentences noticing patterns and suggesting one small restorative habit. Never diagnose.',
      contents: JSON.stringify(numericSummary),
      temperature: 0.45,
      maxOutputTokens: 200,
    });

    const fallbackInsight = `Over the last ${days} days (${entries.length} check-ins), your average mood was ${avgMood}/10, stress was ${avgStress}/10, and energy was ${avgEnergy}/10. ${
      avgStress >= 7
        ? 'Your stress load looks elevated—consider scheduling short screen-free breaks and sharing priorities with someone you trust.'
        : 'Keep noticing which daily routines support steady energy and restorative rest.'
    }`;

    return res.json({
      insight: aiRes.ok ? aiRes.text : fallbackInsight,
      usedFallback: !aiRes.ok,
      stats: numericSummary,
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
