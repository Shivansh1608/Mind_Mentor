import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import User from '../src/models/User.js';
import { clearGeminiMock, setGeminiMock } from '../src/services/geminiService.js';

let mongod;
let app;

const timings = {};

async function timedRequest(label, fn) {
  const start = performance.now();
  const res = await fn();
  timings[label] = Number((performance.now() - start).toFixed(1));
  return res;
}

describe('MindMentor Black-Box Test Suite (BB-1 .. BB-9)', () => {
  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    app = createApp();

    setGeminiMock(async ({ responseMimeType }) => {
      if (responseMimeType === 'application/json') {
        return {
          ok: true,
          text: JSON.stringify({
            summary: 'Your self-check indicates balanced emotional routines with moderate attention on daily stress.',
            strengths: ['Social connection shows steady support.', 'Mood balance remains resilient.'],
            suggestions: [
              'Take a 10-minute screen-free break between study blocks.',
              'Keep tracking mood entries to observe weekly energy patterns.',
              'Share priorities with a mentor or peer.',
            ],
            whenToSeekHelp:
              'If feelings of overwhelm persist beyond two weeks, reach out to a counsellor or Tele-MANAS (14416 / 1800-891-4416).',
          }),
          fallbackReason: null,
        };
      }
      return {
        ok: true,
        text: 'Thank you for sharing that you are feeling stressed. Take a slow breath—what single task feels heaviest right now?',
        fallbackReason: null,
      };
    });
  });

  afterAll(async () => {
    clearGeminiMock();
    await mongoose.disconnect();
    await mongod.stop();
    console.log('BLACKBOX_TIMINGS_MS:', JSON.stringify(timings));
  });

  beforeEach(async () => {
    const collections = await mongoose.connection.db.collections();
    for (const col of collections) {
      await col.deleteMany({});
    }
  });

  it('BB-1: Register with valid data returns 201 and hashes password', async () => {
    const res = await timedRequest('BB-1', () =>
      request(app).post('/api/auth/register').send({
        firstName: 'Aarav',
        lastName: 'Sharma',
        email: 'aarav@example.com',
        password: 'StrongPassword123',
      })
    );
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('aarav@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.user.level).toBe(1);
    expect(res.body.user.streak).toBe(0);

    const dbUser = await User.findOne({ email: 'aarav@example.com' }).select('+passwordHash');
    expect(dbUser.passwordHash).toBeTruthy();
    expect(dbUser.passwordHash).not.toBe('StrongPassword123');
    expect(dbUser.passwordHash.startsWith('$2')).toBe(true);
  });

  it('BB-2: Register with duplicate email returns 409', async () => {
    await request(app).post('/api/auth/register').send({
      firstName: 'Aarav',
      email: 'dup@example.com',
      password: 'StrongPassword123',
    });

    const res = await timedRequest('BB-2', () =>
      request(app).post('/api/auth/register').send({
        firstName: 'Other',
        email: 'dup@example.com',
        password: 'StrongPassword123',
      })
    );
    expect(res.status).toBe(409);
  });

  it('BB-3: Login with wrong password returns 401', async () => {
    await request(app).post('/api/auth/register').send({
      firstName: 'Aarav',
      email: 'login@example.com',
      password: 'StrongPassword123',
    });

    const res = await timedRequest('BB-3', () =>
      request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword999',
      })
    );
    expect(res.status).toBe(401);
  });

  it('BB-4: Mood entry without JWT returns 401 unauthorized', async () => {
    const res = await timedRequest('BB-4', () =>
      request(app).post('/api/mood').send({
        moodLabel: 'Happy',
        moodScore: 8,
        stressLevel: 3,
        energyLevel: 7,
      })
    );
    expect(res.status).toBe(401);
  });

  it('BB-5: Mood entry with valid JWT stores entry and updates history, XP, and streak', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Diya',
      email: 'diya@example.com',
      password: 'StrongPassword123',
    });
    const token = reg.body.token;

    const res = await timedRequest('BB-5', () =>
      request(app)
        .post('/api/mood')
        .set('Authorization', `Bearer ${token}`)
        .send({
          moodLabel: 'Happy',
          moodScore: 8,
          stressLevel: 3,
          energyLevel: 8,
          note: 'Finished my project milestone smoothly.',
        })
    );
    expect(res.status).toBe(201);
    expect(res.body.entry.moodLabel).toBe('Happy');
    expect(res.body.gamification.xpAwarded).toBe(20);
    expect(res.body.gamification.streak).toBe(1);

    const hist = await request(app)
      .get('/api/mood/history?days=7')
      .set('Authorization', `Bearer ${token}`);
    expect(hist.status).toBe(200);
    expect(hist.body.entries.length).toBe(1);
    expect(hist.body.entries[0].note).toContain('project milestone');
  });

  it('BB-6: Screening with 69 answers is rejected with 400', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Rohan',
      email: 'rohan@example.com',
      password: 'StrongPassword123',
    });
    const token = reg.body.token;

    const res = await timedRequest('BB-6', () =>
      request(app)
        .post('/api/screening')
        .set('Authorization', `Bearer ${token}`)
        .send({ answers: new Array(69).fill(2) })
    );
    expect(res.status).toBe(400);
  });

  it('BB-7: Screening with 70 valid answers creates result with 8 sub-scales, summary, and disclaimer', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Meera',
      email: 'meera@example.com',
      password: 'StrongPassword123',
    });
    const token = reg.body.token;

    const res = await timedRequest('BB-7', () =>
      request(app)
        .post('/api/screening')
        .set('Authorization', `Bearer ${token}`)
        .send({ answers: new Array(70).fill(2) })
    );
    expect(res.status).toBe(201);
    expect(Object.keys(res.body.result.subscaleScores)).toHaveLength(8);
    expect(res.body.result.summary).toBeTruthy();
    expect(res.body.result.suggestions.length).toBeGreaterThan(0);
    expect(res.body.disclaimer).toContain('non-diagnostic');
  });

  it('BB-8: Chat message returns 200 empathetic reply with non-diagnostic disclaimer', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Kabir',
      email: 'kabir@example.com',
      password: 'StrongPassword123',
    });
    const token = reg.body.token;

    const res = await timedRequest('BB-8', () =>
      request(app)
        .post('/api/chat/support')
        .set('Authorization', `Bearer ${token}`)
        .send({ message: 'Hello, I feel stressed' })
    );
    expect(res.status).toBe(200);
    expect(res.body.reply).toBeTruthy();
    expect(res.body.crisisTriggered).toBe(false);
    expect(res.body.disclaimer).toContain('non-diagnostic');
  });

  it("BB-9: Accessing another user's screening result returns 403 and exposes no data", async () => {
    const userA = await request(app).post('/api/auth/register').send({
      firstName: 'UserA',
      email: 'usera@example.com',
      password: 'StrongPassword123',
    });
    const userB = await request(app).post('/api/auth/register').send({
      firstName: 'UserB',
      email: 'userb@example.com',
      password: 'StrongPassword123',
    });

    const created = await request(app)
      .post('/api/screening')
      .set('Authorization', `Bearer ${userA.body.token}`)
      .send({ answers: new Array(70).fill(1) });
    const resultId = created.body.result._id;

    const res = await timedRequest('BB-9', () =>
      request(app)
        .get(`/api/screening/${resultId}`)
        .set('Authorization', `Bearer ${userB.body.token}`)
    );
    expect(res.status).toBe(403);
    expect(res.body.result).toBeUndefined();
  });

  it('Privacy controls: User can export their own data and permanently delete account', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      firstName: 'Priya',
      email: 'priya@example.com',
      password: 'StrongPassword123',
    });
    const token = reg.body.token;

    await request(app)
      .post('/api/mood')
      .set('Authorization', `Bearer ${token}`)
      .send({ moodLabel: 'Neutral', moodScore: 5, stressLevel: 5, energyLevel: 5 });

    const exp = await request(app)
      .get('/api/profile/export')
      .set('Authorization', `Bearer ${token}`);
    expect(exp.status).toBe(200);
    expect(exp.body.moodEntries.length).toBe(1);

    const del = await request(app)
      .delete('/api/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);

    const after = await request(app)
      .get('/api/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(after.status).toBe(404);
  });
});
