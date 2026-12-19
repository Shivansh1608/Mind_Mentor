import { Router } from 'express';
import { z } from 'zod';
import ChatSession from '../models/ChatSession.js';
import User from '../models/User.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { aiLimiter } from '../middleware/rateLimit.js';
import {
  CAREER_MENTOR_SYSTEM_PROMPT,
  EMOTIONAL_SUPPORT_SYSTEM_PROMPT,
  NON_DIAGNOSTIC_DISCLAIMER,
} from '../config/safety.js';
import {
  attachDisclaimer,
  buildCrisisPayload,
  screenAssistantOutput,
  screenUserInput,
} from '../services/safetyService.js';
import { generateWithGemini } from '../services/geminiService.js';
import { applyGamificationEvent } from '../services/gamificationService.js';

const router = Router();

const chatBodySchema = z.object({
  message: z.string().trim().min(1, 'Message cannot be empty').max(2000),
  mode: z.enum(['support', 'career']).optional(),
  language: z.enum(['en', 'hi', 'hinglish', 'es']).optional(),
});

async function handleChat(req, res, next, fixedMode) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const { message, mode, language } = req.validatedBody;
    const activeMode = fixedMode || mode || 'support';
    const source = activeMode === 'career' ? 'chat_career' : 'chat_support';
    const preferredLang = language || user.language || 'en';

    let session = await ChatSession.findOne({ userId: user._id, mode: activeMode });
    if (!session) {
      session = new ChatSession({ userId: user._id, mode: activeMode, messages: [] });
    }

    // 1. Pre-LLM Crisis Detection
    const preCheck = await screenUserInput(message, {
      userId: user._id,
      source,
      consentSafetyContentLogging: user.consentSafetyContentLogging,
    });

    session.messages.push({
      role: 'user',
      text: message,
      crisisTriggered: preCheck.triggered,
      disclaimer: '',
    });

    if (preCheck.triggered) {
      const crisis = buildCrisisPayload(preCheck.category);
      session.messages.push({
        role: 'assistant',
        text: crisis.reply,
        crisisTriggered: true,
        disclaimer: crisis.disclaimer,
      });
      await session.save();
      return res.json({
        ...crisis,
        mode: activeMode,
        sessionId: session._id,
        messages: session.messages.slice(-30),
      });
    }

    // 2. Build prompt context
    const recentHistory = session.messages
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
      .join('\n');

    let systemInstruction =
      activeMode === 'career' ? CAREER_MENTOR_SYSTEM_PROMPT : EMOTIONAL_SUPPORT_SYSTEM_PROMPT;

    if (activeMode === 'career') {
      const profileContext = `User Profile -> Target Role: ${user.targetRole || 'Not specified'}; Skills: ${
        user.skills?.length ? user.skills.join(', ') : 'Not specified'
      }. Preferred Language: ${preferredLang}.`;
      systemInstruction = `${systemInstruction}\n${profileContext}`;
    } else {
      systemInstruction = `${systemInstruction}\nPreferred Language: ${preferredLang}.`;
    }

    const aiRes = await generateWithGemini({
      systemInstruction,
      contents: `Recent conversation:\n${recentHistory}\n\nRespond to the latest user message empathetically and helpfully.`,
      temperature: activeMode === 'career' ? 0.5 : 0.6,
      maxOutputTokens: activeMode === 'career' ? 500 : 320,
    });

    let replyText = aiRes.text;
    let usedFallback = false;

    if (!aiRes.ok || !replyText) {
      usedFallback = true;
      replyText =
        activeMode === 'career'
          ? `I'm temporarily unable to reach the AI service, but here is a solid next step for ${
              user.targetRole || 'your career goal'
            }: pick one core skill gap, build a small weekend project around it, and check off milestones in your Career Roadmap.`
          : "Thank you for sharing what's on your mind. Even though the AI service is briefly unavailable right now, take one slow breath, pause for a small glass of water, and consider talking with a trusted friend or counselor if things feel heavy.";
    }

    // 3. Post-LLM Safety Check
    const postCheck = await screenAssistantOutput(replyText, {
      userId: user._id,
      source,
    });

    if (postCheck.triggered) {
      const crisis = buildCrisisPayload('unsafe_output');
      session.messages.push({
        role: 'assistant',
        text: crisis.reply,
        crisisTriggered: true,
        disclaimer: crisis.disclaimer,
      });
      await session.save();
      return res.json({
        ...crisis,
        mode: activeMode,
        sessionId: session._id,
        messages: session.messages.slice(-30),
      });
    }

    session.messages.push({
      role: 'assistant',
      text: postCheck.reply,
      crisisTriggered: false,
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
    });
    await session.save();

    const gamification = applyGamificationEvent(user, { type: 'chat_message' });
    await user.save();

    return res.json(
      attachDisclaimer({
        reply: postCheck.reply,
        mode: activeMode,
        usedFallback,
        sessionId: session._id,
        messages: session.messages.slice(-30),
        gamification: {
          xpAwarded: gamification.xpAwarded,
          levelInfo: gamification.levelInfo,
          streak: gamification.streak,
        },
      })
    );
  } catch (err) {
    return next(err);
  }
}

router.post('/support', requireAuth, aiLimiter, validateBody(chatBodySchema), (req, res, next) =>
  handleChat(req, res, next, 'support')
);

router.post('/career', requireAuth, aiLimiter, validateBody(chatBodySchema), (req, res, next) =>
  handleChat(req, res, next, 'career')
);

// Compatibility alias for /api/chat
router.post('/', requireAuth, aiLimiter, validateBody(chatBodySchema), (req, res, next) =>
  handleChat(req, res, next, null)
);

router.get('/history', requireAuth, async (req, res, next) => {
  try {
    const mode = req.query.mode === 'career' ? 'career' : 'support';
    const session = await ChatSession.findOne({ userId: req.user.id, mode });
    return res.json(
      attachDisclaimer({
        mode,
        messages: session ? session.messages.slice(-50) : [],
      })
    );
  } catch (err) {
    return next(err);
  }
});

export default router;
