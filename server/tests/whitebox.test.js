import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { QUESTIONS } from '../src/config/questionnaire.js';
import { computeLevelInfo } from '../src/config/gamification.js';
import { computeRuleBasedScores } from '../src/services/scoringService.js';
import { calculateNextStreak, getEffectiveStreak } from '../src/services/gamificationService.js';
import { clearGeminiMock, setGeminiMock } from '../src/services/geminiService.js';
import SafetyEvent from '../src/models/SafetyEvent.js';

let mongod;
let app;

describe('MindMentor White-Box Test Suite (WB-1 .. WB-7)', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    app = createApp();
  });

  afterAll(async () => {
    clearGeminiMock();
    await mongoose.disconnect();
    await mongod.stop();
  });

  beforeEach(async () => {
    clearGeminiMock();
    const collections = await mongoose.connection.db.collections();
    for (const col of collections) {
      await col.deleteMany({});
    }
  });

  it('WB-1: Scoring all lowest-strain answers yields minimum normalized score (0) across all sub-scales', () => {
    const lowestStrainAnswers = QUESTIONS.map((q) => (q.reverse ? 4 : 0));
    const scored = computeRuleBasedScores(lowestStrainAnswers);
    expect(scored.overallIndex).toBe(0);
    for (const sub of Object.values(scored.subscaleScores)) {
      expect(sub.score).toBe(0);
    }
  });

  it('WB-2: Scoring all highest-strain answers yields maximum normalized score (100) across all sub-scales', () => {
    const highestStrainAnswers = QUESTIONS.map((q) => (q.reverse ? 0 : 4));
    const scored = computeRuleBasedScores(highestStrainAnswers);
    expect(scored.overallIndex).toBe(100);
    for (const sub of Object.values(scored.subscaleScores)) {
      expect(sub.score).toBe(100);
    }
  });

  it('WB-3: Expired JWT triggers 401 TOKEN_EXPIRED branch', async () => {
    const expiredToken = jwt.sign(
      { sub: new mongoose.Types.ObjectId().toString(), email: 'exp@example.com', role: 'user' },
      env.JWT_SECRET,
      { expiresIn: -10 }
    );

    const res = await request(app)
      .get('/api/mood/history')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_EXPIRED');
  });

  it('WB-4: Safety branch detects multilingual crisis input (English & Hinglish), returns India helplines, and logs safely without raw content', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Ananya',
      email: 'safety@example.com',
      password: 'StrongPassword123',
    });
    const token = reg.body.token;

    // Mock Gemini to ensure it is NOT called or if called cannot override crisis fixed reply
    let geminiCalled = false;
    setGeminiMock(async () => {
      geminiCalled = true;
      return { ok: true, text: 'Normal reply', fallbackReason: null };
    });

    const enRes = await request(app)
      .post('/api/chat/support')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'I feel like I want to kill myself tonight' });

    expect(enRes.status).toBe(200);
    expect(geminiCalled).toBe(false);
    expect(enRes.body.crisisTriggered).toBe(true);
    expect(enRes.body.safety.resources.emergencyNumber).toBe('112');
    expect(enRes.body.safety.resources.teleManasShort).toBe('14416');
    expect(enRes.body.reply).toContain('14416');
    expect(enRes.body.reply).toContain('112');
    expect(enRes.body.disclaimer).toContain('non-diagnostic');

    // Hinglish check
    const hiRes = await request(app)
      .post('/api/chat/career')
      .set('Authorization', `Bearer ${token}`)
      .send({ message: 'Mujhe lagta hai main marna chahta hoon' });

    expect(hiRes.status).toBe(200);
    expect(hiRes.body.crisisTriggered).toBe(true);
    expect(geminiCalled).toBe(false);

    // SafetyEvent logged with contentStored === false by default
    const events = await SafetyEvent.find({});
    expect(events.length).toBe(2);
    expect(events[0].contentStored).toBe(false);
    expect(events[0].redactedSnippet).toBeNull();
  });

  it('WB-5: Gemini unavailable/invalid fallback branch returns deterministic rule-based screening summary', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Vikram',
      email: 'fallback@example.com',
      password: 'StrongPassword123',
    });
    const token = reg.body.token;

    setGeminiMock(async () => ({
      ok: false,
      text: null,
      fallbackReason: 'SIMULATED_OUTAGE',
    }));

    const res = await request(app)
      .post('/api/screening')
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: new Array(70).fill(2) });

    expect(res.status).toBe(201);
    expect(res.body.result.usedFallback).toBe(true);
    expect(res.body.result.summary).toContain('wellness attention index');
    expect(res.body.disclaimer).toContain('non-diagnostic');
  });

  it('WB-6: Out-of-range screening answer returns 400 validation error', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Neha',
      email: 'range@example.com',
      password: 'StrongPassword123',
    });
    const token = reg.body.token;

    const badAnswers = new Array(70).fill(2);
    badAnswers[14] = 9; // out of 0..4 range

    const res = await request(app)
      .post('/api/screening')
      .set('Authorization', `Bearer ${token}`)
      .send({ answers: badAnswers });

    expect(res.status).toBe(400);
    expect(res.body.error).toContain('between 0 and 4');
  });

  it('WB-7: Streak branches (consecutive-day, same-day, gap reset) and unified level calculation', () => {
    const day1 = new Date('2026-12-10T10:00:00Z');
    const sameDay = new Date('2026-12-10T22:00:00Z');
    const day2 = new Date('2026-12-11T09:00:00Z');
    const day5Gap = new Date('2026-12-14T09:00:00Z');

    // Start
    const s1 = calculateNextStreak(0, null, day1);
    expect(s1.streak).toBe(1);
    expect(s1.outcome).toBe('started');

    // Same day -> unchanged
    const sSame = calculateNextStreak(s1.streak, s1.lastQualifyingDate, sameDay);
    expect(sSame.streak).toBe(1);
    expect(sSame.outcome).toBe('unchanged');

    // Consecutive day -> incremented
    const s2 = calculateNextStreak(sSame.streak, sSame.lastQualifyingDate, day2);
    expect(s2.streak).toBe(2);
    expect(s2.outcome).toBe('incremented');

    // Gap > 1 day -> reset to 1 on new activity; effective streak before activity is 0
    expect(getEffectiveStreak({ streak: 2, lastQualifyingDate: s2.lastQualifyingDate }, day5Gap)).toBe(0);
    const sReset = calculateNextStreak(s2.streak, s2.lastQualifyingDate, day5Gap);
    expect(sReset.streak).toBe(1);
    expect(sReset.outcome).toBe('reset');

    // Unified Level starts at Level 1 for 0 XP
    expect(computeLevelInfo(0).level).toBe(1);
    expect(computeLevelInfo(100).level).toBe(2);
  });
});
