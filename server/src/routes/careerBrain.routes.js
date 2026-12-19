import { Router } from 'express';
import { z } from 'zod';
import CareerGraph from '../models/CareerGraph.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import { COMMON_ROLES, buildCareerBrainGraph } from '../services/careerService.js';
import { applyGamificationEvent, toCalendarDate } from '../services/gamificationService.js';

const router = Router();

const buildGraphSchema = z.object({
  resumeText: z.string().max(8000).optional().default(''),
  githubUsername: z.string().max(100).optional().default(''),
  linkedinSummary: z.string().max(3000).optional().default(''),
  leetcodeSummary: z.string().max(1000).optional().default(''),
  targetRole: z.string().trim().min(2).max(120).optional().default('Full Stack Developer'),
});

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const graph = await CareerGraph.findOne({ userId: req.user.id });
    return res.json({
      commonRoles: COMMON_ROLES,
      graph: graph || null,
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/build', requireAuth, aiLimiter, validateBody(buildGraphSchema), async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const body = req.validatedBody;
    const built = await buildCareerBrainGraph({
      userName: user.firstName || user.name,
      resumeText: body.resumeText,
      githubUsername: body.githubUsername,
      linkedinSummary: body.linkedinSummary,
      leetcodeSummary: body.leetcodeSummary,
      targetRole: body.targetRole,
      existingSkills: user.skills || [],
    });

    const graph = await CareerGraph.findOneAndUpdate(
      { userId: user._id },
      {
        targetRole: built.targetRole,
        resumeText: body.resumeText,
        githubUsername: body.githubUsername,
        linkedinSummary: body.linkedinSummary,
        leetcodeSummary: body.leetcodeSummary,
        extractedSkills: built.extractedSkills,
        missingSkills: built.missingSkills,
        nodes: built.nodes,
        edges: built.edges,
        usedFallback: built.usedFallback,
      },
      { upsert: true, new: true }
    );

    if (built.extractedSkills.length > 0) {
      user.skills = Array.from(new Set([...(user.skills || []), ...built.extractedSkills])).slice(0, 30);
    }
    if (!user.targetRole && body.targetRole) {
      user.targetRole = body.targetRole;
    }

    const gamification = applyGamificationEvent(user, {
      type: 'career_brain_build',
      idempotencyKey: `brain:${toCalendarDate()}`,
    });
    await user.save();

    return res.json({
      graph,
      githubStatus: built.githubStatus,
      githubReposAnalyzed: built.githubReposAnalyzed,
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

export default router;
