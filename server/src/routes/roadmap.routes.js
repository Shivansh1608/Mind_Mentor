import { Router } from 'express';
import { z } from 'zod';
import CareerRoadmap from '../models/CareerRoadmap.js';
import ScreeningResult from '../models/ScreeningResult.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { buildFallbackRoadmap, generatePersonalizedRoadmap } from '../services/careerService.js';
import { applyGamificationEvent } from '../services/gamificationService.js';

const router = Router();

const generateSchema = z.object({
  targetRole: z.string().trim().min(2).max(120).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
});

const toggleTaskSchema = z.object({
  completed: z.boolean(),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    let roadmap = await CareerRoadmap.findOne({ userId: user._id });
    if (!roadmap) {
      const starter = buildFallbackRoadmap(user.targetRole || 'Full Stack Developer', user.skills || []);
      roadmap = await CareerRoadmap.create({
        userId: user._id,
        targetRole: starter.targetRole,
        stages: starter.stages,
        usedFallback: true,
      });
    }
    return res.json({ roadmap });
  } catch (err) {
    return next(err);
  }
});

router.post('/generate', requireAuth, aiLimiter, validateBody(generateSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const role = req.validatedBody.targetRole || user.targetRole || 'Full Stack Developer';
    const skills = req.validatedBody.skills || user.skills || [];

    if (req.validatedBody.targetRole) {
      user.targetRole = req.validatedBody.targetRole;
      await user.save();
    }

    let wellnessThemes = null;
    if (user.consentSelfCheckForCareer) {
      const latest = await ScreeningResult.findOne({ userId: user._id }).sort({ createdAt: -1 });
      if (latest?.subscaleScores) {
        wellnessThemes = Object.values(latest.subscaleScores)
          .sort((a, b) => b.score - a.score)
          .slice(0, 2)
          .map((s) => s.label);
      }
    }

    const generated = await generatePersonalizedRoadmap({
      targetRole: role,
      skills,
      wellnessThemes,
    });

    const roadmap = await CareerRoadmap.findOneAndUpdate(
      { userId: user._id },
      {
        targetRole: generated.targetRole,
        stages: generated.stages,
        usedFallback: generated.usedFallback,
      },
      { upsert: true, new: true }
    );

    return res.json({ roadmap });
  } catch (err) {
    return next(err);
  }
});

router.patch('/task/:taskId', requireAuth, validateBody(toggleTaskSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const roadmap = await CareerRoadmap.findOne({ userId: user._id });
    if (!roadmap) return res.status(404).json({ error: 'Career roadmap not found.' });

    let foundTask = null;
    for (const stage of roadmap.stages) {
      const t = stage.tasks.find((item) => item.taskId === req.params.taskId);
      if (t) {
        foundTask = t;
        break;
      }
    }
    if (!foundTask) {
      return res.status(404).json({ error: 'Roadmap task not found.' });
    }

    foundTask.completed = req.validatedBody.completed;
    foundTask.completedAt = req.validatedBody.completed ? new Date() : null;
    await roadmap.save();

    let gamification = null;
    if (req.validatedBody.completed) {
      const key = `roadmap:${roadmap.targetRole}:${foundTask.taskId}`;
      gamification = applyGamificationEvent(user, {
        type: 'roadmap_task',
        idempotencyKey: key,
      });
      await user.save();
    }

    return res.json({
      roadmap,
      gamification: gamification
        ? {
            xpAwarded: gamification.xpAwarded,
            levelInfo: gamification.levelInfo,
            streak: gamification.streak,
            badges: user.badges,
          }
        : null,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
