import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import authRoutes from './routes/auth.routes.js';
import moodRoutes from './routes/mood.routes.js';
import chatRoutes from './routes/chat.routes.js';
import screeningRoutes from './routes/screening.routes.js';
import roadmapRoutes from './routes/roadmap.routes.js';
import careerBrainRoutes from './routes/careerBrain.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import profileRoutes from './routes/profile.routes.js';

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.CLIENT_ORIGINS.includes(origin)) return callback(null, true);
        const err = new Error('CORS origin not allowed');
        err.status = 403;
        return callback(err);
      },
      credentials: true,
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(generalLimiter);

  app.get('/api/health', (_req, res) => {
    const hasGemini = Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'your_gemini_api_key_here');
    const hasOpenRouter = Boolean(env.OPENROUTER_API_KEY);
    res.json({
      status: 'ok',
      service: 'mindmentor-api',
      geminiConfigured: hasGemini || hasOpenRouter,
      provider: hasGemini && !env.GEMINI_API_KEY.startsWith('sk-or-') ? 'gemini' : hasOpenRouter || env.GEMINI_API_KEY.startsWith('sk-or-') ? 'openrouter' : 'fallback',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/mood', moodRoutes);
  app.use('/api/chat', chatRoutes);
  app.use('/api/screening', screeningRoutes);
  app.use('/api/roadmap', roadmapRoutes);
  app.use('/api/career-brain', careerBrainRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/profile', profileRoutes);

  app.use((_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(errorHandler);
  return app;
}

export default createApp;
