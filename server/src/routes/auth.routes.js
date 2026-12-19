import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '../models/User.js';
import { validateBody } from '../middleware/validate.js';
import { requireAuth, signAuthToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { computeLevelInfo } from '../config/gamification.js';
import { getEffectiveStreak } from '../services/gamificationService.js';

const router = Router();

const registerSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(60).optional(),
  lastName: z.string().trim().max(60).optional().default(''),
  name: z.string().trim().min(1).max(125).optional(),
  email: z.string().trim().email('Valid email is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

function formatUserResponse(user) {
  const safe = user.toSafeJSON();
  const levelInfo = computeLevelInfo(safe.xp);
  const streak = getEffectiveStreak(user);
  return {
    ...safe,
    level: levelInfo.level,
    levelInfo,
    streak,
  };
}

router.post('/register', authLimiter, validateBody(registerSchema), async (req, res, next) => {
  try {
    const { firstName, lastName, name, email, password } = req.validatedBody;
    const normalizedEmail = email.toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const derivedFirst = firstName || (name ? name.split(' ')[0] : '');
    const derivedLast = lastName || (name ? name.split(' ').slice(1).join(' ') : '');
    if (!derivedFirst) {
      return res.status(400).json({ error: 'First name or full name is required.' });
    }
    const fullName = (name || `${derivedFirst} ${derivedLast}`).trim();

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      firstName: derivedFirst,
      lastName: derivedLast,
      name: fullName,
      email: normalizedEmail,
      passwordHash,
      xp: 0,
      level: 1,
      streak: 0,
    });

    const token = signAuthToken(user);
    return res.status(201).json({
      message: 'Account created successfully',
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', authLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.validatedBody;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const match = await bcrypt.compare(password, user.passwordHash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signAuthToken(user);
    return res.json({
      token,
      user: formatUserResponse(user),
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    return res.json({ user: formatUserResponse(user) });
  } catch (err) {
    return next(err);
  }
});

export default router;
