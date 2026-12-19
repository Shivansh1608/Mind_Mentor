import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  Flame,
  Heart,
  Target,
  Trophy,
  Zap,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

export default function OverviewPage() {
  const { user, updateUserGamification } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadOverview() {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/overview');
      setData(res);
      updateUserGamification(res.gamification);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  const levelInfo = data?.gamification?.levelInfo ||
    user?.levelInfo || {
      level: Math.max(1, Number(user?.level) || 1),
      xp: Number(user?.xp) || 0,
      currentLevelFloor: 0,
      nextLevelXp: 100,
      progressPercent: 0,
    };

  const streak = data?.gamification?.streak ?? user?.streak ?? 0;
  const achievementsCount = data?.gamification?.achievementsCount ?? user?.badges?.length ?? 0;
  const moodEntriesCount = data?.stats?.moodEntriesCount ?? 0;
  const displayName = user?.firstName || user?.name || 'Friend';

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center justify-between text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={loadOverview} className="font-semibold underline">
            {t('common.retry')}
          </button>
        </div>
      )}

      {/* Top Hero + Current Level Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-3xl bg-gradient-to-r from-[#5a60e6] via-[#6b5ce7] to-[#8b5cf6] p-6 sm:p-8 text-white shadow-soft relative overflow-hidden">
          <div className="relative z-10 max-w-xl space-y-3">
            <div className="text-sm text-indigo-100 font-medium">
              {t(new Date().getHours() < 12 ? 'header.morning' : new Date().getHours() < 17 ? 'header.afternoon' : 'header.evening')}, {displayName}!
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              {t('overview.bannerTitle')}
            </h1>
            <p className="text-sm sm:text-base text-indigo-100/90">{t('overview.bannerSubtitle')}</p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => navigate('/profile')}
                className="inline-flex items-center gap-2 rounded-xl bg-white text-indigo-700 font-semibold px-4 py-2.5 text-sm shadow-sm hover:bg-indigo-50 transition"
              >
                <span>{t('overview.updateProfile')} →</span>
              </button>
            </div>
          </div>
        </div>

        {/* Unified Current Level Card */}
        <div className="rounded-3xl bg-white border border-indigo-100 p-6 shadow-soft flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                {t('overview.currentLevel')}
              </div>
              <div data-testid="overview-level-value" className="text-4xl font-extrabold text-slate-900 mt-1">
                {levelInfo.level}
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-5 space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>{levelInfo.xp} XP</span>
              <span>{levelInfo.nextLevelXp} XP</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 5 Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="rounded-2xl bg-white border border-indigo-100 p-4 shadow-soft flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">{t('overview.yourLevel')}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{levelInfo.level}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-indigo-100 p-4 shadow-soft flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">{t('overview.totalXp')}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{levelInfo.xp}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-500 flex items-center justify-center">
            <Zap className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-indigo-100 p-4 shadow-soft flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">{t('overview.dayStreak')}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{streak}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center">
            <Flame className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-indigo-100 p-4 shadow-soft flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">{t('overview.achievements')}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{achievementsCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-500 flex items-center justify-center">
            <Award className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1 rounded-2xl bg-white border border-indigo-100 p-4 shadow-soft flex items-center justify-between">
          <div>
            <div className="text-xs text-slate-500 font-medium">{t('overview.moodEntries')}</div>
            <div className="text-2xl font-extrabold text-slate-900 mt-1">{moodEntriesCount}</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
            <Heart className="w-5 h-5" aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* Bottom 3 Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Progress Overview Real Weekly Chart */}
        <div className="rounded-3xl bg-white border border-indigo-100 p-5 shadow-soft flex flex-col justify-between">
          <div className="flex items-start justify-between mb-4">
            <div>
              <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
                <BarChart3 className="w-4 h-4 text-indigo-500" aria-hidden="true" />
                <span>{t('overview.progressOverview')}</span>
              </h2>
              <p className="text-xs text-slate-500">{t('overview.moodAndActivity')}</p>
            </div>
            <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg">
              {t('overview.thisWeek')}
            </span>
          </div>

          {loading ? (
            <div className="h-36 flex items-center justify-center text-xs text-slate-400">
              {t('common.loading')}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="h-36 flex items-end justify-between gap-2 pt-3 border-b border-slate-100 pb-2">
                {(data?.weeklySeries || []).map((point) => {
                  const moodHeight = point.avgMood ? Math.max(14, (point.avgMood / 10) * 100) : 6;
                  const stressHeight = point.avgStress ? Math.max(14, (point.avgStress / 10) * 100) : 0;
                  return (
                    <div key={point.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                      <div className="w-full flex items-end justify-center gap-1 h-28">
                        <div
                          title={point.avgMood ? `Mood: ${point.avgMood}/10` : 'No entry'}
                          className={`w-2.5 rounded-t-md transition-all ${
                            point.avgMood ? 'bg-indigo-500' : 'bg-slate-200'
                          }`}
                          style={{ height: `${moodHeight}%` }}
                        />
                        {stressHeight > 0 && (
                          <div
                            title={`Stress: ${point.avgStress}/10`}
                            className="w-2.5 rounded-t-md bg-rose-400 transition-all"
                            style={{ height: `${stressHeight}%` }}
                          />
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">{point.day}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-4 text-[11px] text-slate-500 pt-1">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-indigo-500 inline-block" /> Mood (1-10)
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-rose-400 inline-block" /> Stress (1-10)
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Real Recent Activity */}
        <div className="rounded-3xl bg-white border border-indigo-100 p-5 shadow-soft">
          <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base mb-4">
            <Zap className="w-4 h-4 text-amber-500" aria-hidden="true" />
            <span>{t('overview.recentActivity')}</span>
          </h2>
          {loading ? (
            <div className="text-xs text-slate-400 py-8 text-center">{t('common.loading')}</div>
          ) : data?.recentActivity?.length ? (
            <ul className="space-y-3">
              {data.recentActivity.slice(0, 4).map((act) => (
                <li
                  key={act.id}
                  className="flex items-start gap-3 rounded-2xl bg-slate-50/80 border border-slate-100 p-3"
                >
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    {act.type === 'mood' ? (
                      <Heart className="w-4 h-4 text-emerald-500" />
                    ) : act.type === 'screening' ? (
                      <Activity className="w-4 h-4 text-indigo-500" />
                    ) : (
                      <BookOpen className="w-4 h-4 text-violet-500" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-slate-800 truncate">{act.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{act.subtitle}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-500 py-6 text-center">{t('overview.noRecentActivity')}</p>
          )}
        </div>

        {/* Career Goal Progress */}
        <div className="rounded-3xl bg-gradient-to-br from-white to-fuchsia-50/70 border border-fuchsia-100 p-5 shadow-soft flex flex-col justify-between">
          <div>
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base mb-3">
              <Target className="w-4 h-4 text-violet-600" aria-hidden="true" />
              <span>{t('overview.yourCareerGoal')}</span>
            </h2>
            {data?.careerGoal?.targetRole ? (
              <div className="space-y-3">
                <div className="text-lg font-extrabold text-violet-800">
                  {data.careerGoal.targetRole}
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-600 font-medium">
                    <span>{t('overview.goalProgress')}</span>
                    <span>
                      {data.careerGoal.completedTasks}/{data.careerGoal.totalTasks} (
                      {data.careerGoal.progressPercent}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-fuchsia-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500"
                      style={{ width: `${data.careerGoal.progressPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <div className="font-bold text-slate-800 text-sm">{t('overview.setCareerGoal')}</div>
                <p className="text-xs text-slate-500 mt-1">{t('overview.setCareerGoalDesc')}</p>
              </div>
            )}
          </div>
          <div className="pt-4">
            <button
              type="button"
              onClick={() => navigate(data?.careerGoal?.targetRole ? '/career-roadmap' : '/profile')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 text-white text-xs font-semibold px-4 py-2.5 shadow-sm hover:opacity-95 transition"
            >
              <span>{data?.careerGoal?.targetRole ? t('nav.careerRoadmap') : t('overview.setGoalBtn')} →</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
