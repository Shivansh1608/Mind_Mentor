import { Router } from 'express';
import User from '../models/User.js';
import MoodEntry from '../models/MoodEntry.js';
import ScreeningResult from '../models/ScreeningResult.js';
import CareerRoadmap from '../models/CareerRoadmap.js';
import ChatSession from '../models/ChatSession.js';
import { requireAuth } from '../middleware/auth.js';
import { computeLevelInfo } from '../config/gamification.js';
import { getEffectiveStreak, toCalendarDate } from '../services/gamificationService.js';

const router = Router();

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

router.get('/overview', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found.' });

    const [moodCount, recentMoods, recentScreenings, roadmap, chatSessions] = await Promise.all([
      MoodEntry.countDocuments({ userId: user._id }),
      MoodEntry.find({ userId: user._id }).sort({ createdAt: -1 }).limit(30),
      ScreeningResult.find({ userId: user._id }).sort({ createdAt: -1 }).limit(5),
      CareerRoadmap.findOne({ userId: user._id }),
      ChatSession.find({ userId: user._id }).sort({ updatedAt: -1 }).limit(2),
    ]);

    // Build real 7-day progress overview (ending today)
    const weeklySeries = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now.getTime() - offset * 86400000);
      const dateKey = toCalendarDate(d);
      const dayLabel = WEEK_DAYS[d.getUTCDay()];
      const dayMoods = recentMoods.filter((m) => toCalendarDate(m.createdAt) === dateKey);
      const avgMood = dayMoods.length
        ? Number((dayMoods.reduce((s, m) => s + m.moodScore, 0) / dayMoods.length).toFixed(1))
        : null;
      const avgStress = dayMoods.length
        ? Number((dayMoods.reduce((s, m) => s + m.stressLevel, 0) / dayMoods.length).toFixed(1))
        : null;
      const avgEnergy = dayMoods.length
        ? Number((dayMoods.reduce((s, m) => s + m.energyLevel, 0) / dayMoods.length).toFixed(1))
        : null;
      weeklySeries.push({
        date: dateKey,
        day: dayLabel,
        entries: dayMoods.length,
        avgMood,
        avgStress,
        avgEnergy,
      });
    }

    // Build real chronological recent activity
    const activities = [];
    for (const m of recentMoods.slice(0, 4)) {
      activities.push({
        id: `mood-${m._id}`,
        type: 'mood',
        title: `Mood log: ${m.moodLabel}`,
        subtitle: `Mood ${m.moodScore}/10 · Stress ${m.stressLevel}/10 · Energy ${m.energyLevel}/10`,
        createdAt: m.createdAt,
      });
    }
    for (const s of recentScreenings.slice(0, 2)) {
      activities.push({
        id: `screening-${s._id}`,
        type: 'screening',
        title: '70-Question Self-Check completed',
        subtitle: `Overall attention index: ${s.overallIndex}/100`,
        createdAt: s.createdAt,
      });
    }
    if (roadmap) {
      const completedTasks = roadmap.stages.flatMap((st) =>
        st.tasks.filter((t) => t.completed && t.completedAt)
      );
      for (const t of completedTasks.slice(0, 3)) {
        activities.push({
          id: `task-${t.taskId}`,
          type: 'roadmap',
          title: `Milestone completed`,
          subtitle: t.title,
          createdAt: t.completedAt,
        });
      }
    }
    for (const cs of chatSessions) {
      if (cs.messages?.length) {
        activities.push({
          id: `chat-${cs._id}`,
          type: 'chat',
          title: cs.mode === 'career' ? 'Career Mentor session' : 'Emotional Support session',
          subtitle: `${cs.messages.length} messages exchanged`,
          createdAt: cs.updatedAt,
        });
      }
    }

    activities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    // Career roadmap progress
    let totalTasks = 0;
    let completedTaskCount = 0;
    if (roadmap) {
      for (const st of roadmap.stages) {
        totalTasks += st.tasks.length;
        completedTaskCount += st.tasks.filter((t) => t.completed).length;
      }
    }

    const levelInfo = computeLevelInfo(user.xp);
    const streak = getEffectiveStreak(user);

    return res.json({
      gamification: {
        level: levelInfo.level,
        xp: levelInfo.xp,
        levelInfo,
        streak,
        achievementsCount: user.badges?.length || 0,
        badges: user.badges || [],
      },
      stats: {
        moodEntriesCount: moodCount,
        screeningsCount: recentScreenings.length,
        latestScreening: recentScreenings[0]
          ? {
              id: recentScreenings[0]._id,
              overallIndex: recentScreenings[0].overallIndex,
              createdAt: recentScreenings[0].createdAt,
            }
          : null,
      },
      careerGoal: {
        targetRole: user.targetRole || roadmap?.targetRole || '',
        totalTasks,
        completedTasks: completedTaskCount,
        progressPercent: totalTasks ? Math.round((completedTaskCount / totalTasks) * 100) : 0,
      },
      weeklySeries,
      recentActivity: activities.slice(0, 6),
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
