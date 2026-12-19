export const LEVEL_THRESHOLDS = [
  { level: 1, minXp: 0 },
  { level: 2, minXp: 100 },
  { level: 3, minXp: 250 },
  { level: 4, minXp: 450 },
  { level: 5, minXp: 700 },
  { level: 6, minXp: 1000 },
  { level: 7, minXp: 1400 },
  { level: 8, minXp: 1900 },
  { level: 9, minXp: 2500 },
  { level: 10, minXp: 3200 },
];

export const XP_RULES = {
  mood_entry: { xp: 20, dailyCap: 2, qualifiesForStreak: true },
  chat_message: { xp: 10, dailyCap: 1, qualifiesForStreak: false },
  screening_complete: { xp: 100, dailyCap: 1, qualifiesForStreak: true },
  roadmap_task: { xp: 25, dailyCap: 10, qualifiesForStreak: true },
  career_brain_build: { xp: 40, dailyCap: 1, qualifiesForStreak: true },
};

export const BADGE_DEFINITIONS = [
  {
    id: 'first_step',
    name: 'First Step',
    description: 'Logged your first mood check-in',
  },
  {
    id: 'streak_3',
    name: '3-Day Momentum',
    description: 'Completed qualifying wellness or career activities 3 days in a row',
  },
  {
    id: 'streak_7',
    name: '7-Day Consistency',
    description: 'Maintained a 7-day qualifying activity streak',
  },
  {
    id: 'self_aware',
    name: 'Self-Aware',
    description: 'Completed the 70-question wellness self-check',
  },
  {
    id: 'pathfinder',
    name: 'Pathfinder',
    description: 'Completed a personalized Career Roadmap task',
  },
  {
    id: 'skill_mapper',
    name: 'Skill Mapper',
    description: 'Generated your Career Brain skill graph',
  },
];

export function computeLevelInfo(rawXp = 0) {
  const xp = Math.max(0, Math.floor(Number(rawXp) || 0));
  let current = LEVEL_THRESHOLDS[0];
  let next = LEVEL_THRESHOLDS[1] || null;

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i++) {
    if (xp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] || null;
    } else {
      break;
    }
  }

  if (!next) {
    return {
      level: current.level,
      xp,
      currentLevelFloor: current.minXp,
      nextLevelXp: current.minXp,
      progressPercent: 100,
    };
  }

  const span = next.minXp - current.minXp;
  const gained = xp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));

  return {
    level: current.level,
    xp,
    currentLevelFloor: current.minXp,
    nextLevelXp: next.minXp,
    progressPercent,
  };
}
