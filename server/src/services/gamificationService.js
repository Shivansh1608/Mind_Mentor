import { BADGE_DEFINITIONS, XP_RULES, computeLevelInfo } from '../config/gamification.js';

export function toCalendarDate(date = new Date()) {
  const d = new Date(date);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffCalendarDays(dateStrA, dateStrB) {
  if (!dateStrA || !dateStrB) return null;
  const a = Date.parse(`${dateStrA}T00:00:00Z`);
  const b = Date.parse(`${dateStrB}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86400000);
}

/**
 * Pure streak transition function (used by both runtime & unit tests).
 * Rules:
 * - No prior qualifying date -> streak becomes 1
 * - Same calendar day -> streak unchanged
 * - Consecutive day (diff === 1) -> streak incremented by 1
 * - Gap > 1 day (or clock skew < 0) -> streak resets to 1 for today's activity
 */
export function calculateNextStreak(currentStreak, lastQualifyingDate, now = new Date()) {
  const today = toCalendarDate(now);
  if (!lastQualifyingDate) {
    return { streak: 1, lastQualifyingDate: today, outcome: 'started' };
  }
  const diff = diffCalendarDays(lastQualifyingDate, today);
  if (diff === 0) {
    return {
      streak: Math.max(1, Number(currentStreak) || 1),
      lastQualifyingDate: today,
      outcome: 'unchanged',
    };
  }
  if (diff === 1) {
    return {
      streak: (Number(currentStreak) || 0) + 1,
      lastQualifyingDate: today,
      outcome: 'incremented',
    };
  }
  return {
    streak: 1,
    lastQualifyingDate: today,
    outcome: 'reset',
  };
}

export function getEffectiveStreak(user, now = new Date()) {
  if (!user?.lastQualifyingDate) return 0;
  const today = toCalendarDate(now);
  const diff = diffCalendarDays(user.lastQualifyingDate, today);
  if (diff === 0 || diff === 1) {
    return Math.max(0, Number(user.streak) || 0);
  }
  return 0;
}

function ensureBadge(user, badgeId) {
  const def = BADGE_DEFINITIONS.find((b) => b.id === badgeId);
  if (!def) return;
  if (!user.badges.some((b) => b.id === badgeId)) {
    user.badges.push({
      id: def.id,
      name: def.name,
      description: def.description,
      unlockedAt: new Date(),
    });
  }
}

export function applyGamificationEvent(user, { type, idempotencyKey = null, now = new Date() }) {
  const rule = XP_RULES[type];
  if (!rule) {
    return { xpAwarded: 0, levelInfo: computeLevelInfo(user.xp), streak: getEffectiveStreak(user, now) };
  }

  const today = toCalendarDate(now);
  if (!user.dailyXpTracker || user.dailyXpTracker.date !== today) {
    user.dailyXpTracker = { date: today, moodCount: 0, chatCount: 0 };
  }
  if (!Array.isArray(user.awardedKeys)) {
    user.awardedKeys = [];
  }
  if (!Array.isArray(user.badges)) {
    user.badges = [];
  }

  // Update streak if qualifying activity
  if (rule.qualifiesForStreak) {
    const next = calculateNextStreak(user.streak, user.lastQualifyingDate, now);
    user.streak = next.streak;
    user.lastQualifyingDate = next.lastQualifyingDate;
  }

  // Anti-farming idempotency & daily caps
  let canAwardXp = true;
  if (idempotencyKey && user.awardedKeys.includes(idempotencyKey)) {
    canAwardXp = false;
  }
  if (type === 'mood_entry' && user.dailyXpTracker.moodCount >= rule.dailyCap) {
    canAwardXp = false;
  }
  if (type === 'chat_message' && user.dailyXpTracker.chatCount >= rule.dailyCap) {
    canAwardXp = false;
  }

  let xpAwarded = 0;
  if (canAwardXp) {
    xpAwarded = rule.xp;
    user.xp = (user.xp || 0) + xpAwarded;
    if (idempotencyKey) {
      user.awardedKeys.push(idempotencyKey);
    }
    if (type === 'mood_entry') {
      user.dailyXpTracker.moodCount += 1;
    } else if (type === 'chat_message') {
      user.dailyXpTracker.chatCount += 1;
    }
  }

  const levelInfo = computeLevelInfo(user.xp);
  user.level = levelInfo.level;

  // Badge unlocks
  if (type === 'mood_entry') ensureBadge(user, 'first_step');
  if (type === 'screening_complete') ensureBadge(user, 'self_aware');
  if (type === 'roadmap_task') ensureBadge(user, 'pathfinder');
  if (type === 'career_brain_build') ensureBadge(user, 'skill_mapper');
  if (user.streak >= 3) ensureBadge(user, 'streak_3');
  if (user.streak >= 7) ensureBadge(user, 'streak_7');

  return { xpAwarded, levelInfo, streak: user.streak };
}
