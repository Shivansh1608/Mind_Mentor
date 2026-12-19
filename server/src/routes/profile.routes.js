import { Router } from 'express';
import { z } from 'zod';
import User from '../models/User.js';
import MoodEntry from '../models/MoodEntry.js';
import ChatSession from '../models/ChatSession.js';
import ScreeningResult from '../models/ScreeningResult.js';
import ScreeningProgress from '../models/ScreeningProgress.js';
import CareerRoadmap from '../models/CareerRoadmap.js';
import CareerGraph from '../models/CareerGraph.js';
import SafetyEvent from '../models/SafetyEvent.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { computeLevelInfo } from '../config/gamification.js';
import { getEffectiveStreak } from '../services/gamificationService.js';

const router = Router();

const updateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(60).optional(),
  lastName: z.string().trim().max(60).optional(),
  targetRole: z.string().trim().max(120).optional(),
  skills: z.array(z.string().trim().min(1).max(60)).max(35).optional(),
  bio: z.string().max(2000).optional(),
  language: z.enum(['en', 'hi', 'hinglish', 'es']).optional(),
  motionEnabled: z.boolean().optional(),
  consentSelfCheckForCareer: z.boolean().optional(),
  consentSafetyContentLogging: z.boolean().optional(),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });
    const safe = user.toSafeJSON();
    const levelInfo = computeLevelInfo(safe.xp);
    return res.json({
      profile: {
        ...safe,
        level: levelInfo.level,
        levelInfo,
        streak: getEffectiveStreak(user),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.patch('/', requireAuth, validateBody(updateProfileSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const data = req.validatedBody;
    if (data.firstName !== undefined) user.firstName = data.firstName;
    if (data.lastName !== undefined) user.lastName = data.lastName;
    if (data.firstName !== undefined || data.lastName !== undefined) {
      user.name = `${user.firstName} ${user.lastName}`.trim();
    }
    if (data.targetRole !== undefined) user.targetRole = data.targetRole;
    if (data.skills !== undefined) user.skills = data.skills;
    if (data.bio !== undefined) user.bio = data.bio;
    if (data.language !== undefined) user.language = data.language;
    if (data.motionEnabled !== undefined) user.motionEnabled = data.motionEnabled;
    if (data.consentSelfCheckForCareer !== undefined) {
      user.consentSelfCheckForCareer = data.consentSelfCheckForCareer;
    }
    if (data.consentSafetyContentLogging !== undefined) {
      user.consentSafetyContentLogging = data.consentSafetyContentLogging;
    }

    await user.save();
    const safe = user.toSafeJSON();
    const levelInfo = computeLevelInfo(safe.xp);
    return res.json({
      profile: {
        ...safe,
        level: levelInfo.level,
        levelInfo,
        streak: getEffectiveStreak(user),
      },
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/export', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const [moods, chats, screenings, roadmap, graph, safetyEvents] = await Promise.all([
      MoodEntry.find({ userId: user._id }).sort({ createdAt: -1 }),
      ChatSession.find({ userId: user._id }),
      ScreeningResult.find({ userId: user._id }).sort({ createdAt: -1 }),
      CareerRoadmap.findOne({ userId: user._id }),
      CareerGraph.findOne({ userId: user._id }),
      SafetyEvent.find({ userId: user._id }).sort({ createdAt: -1 }),
    ]);

    const exportPayload = {
      exportedAt: new Date().toISOString(),
      application: 'MindMentor',
      user: user.toSafeJSON(),
      moodEntries: moods,
      chatSessions: chats,
      screeningResults: screenings,
      careerRoadmap: roadmap,
      careerGraph: graph,
      safetyEvents,
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="mindmentor-data-export.json"');
    return res.json(exportPayload);
  } catch (err) {
    return next(err);
  }
});

router.delete('/', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    await Promise.all([
      MoodEntry.deleteMany({ userId }),
      ChatSession.deleteMany({ userId }),
      ScreeningResult.deleteMany({ userId }),
      ScreeningProgress.deleteMany({ userId }),
      CareerRoadmap.deleteMany({ userId }),
      CareerGraph.deleteMany({ userId }),
      SafetyEvent.deleteMany({ userId }),
      User.deleteOne({ _id: userId }),
    ]);

    return res.json({ message: 'Account and all associated personal data deleted permanently.' });
  } catch (err) {
    return next(err);
  }
});

export default router;
