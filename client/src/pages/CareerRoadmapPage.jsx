import { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Circle, Code2, ExternalLink, Rocket, Sparkles, Trophy } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const STAGE_STYLES = {
  foundation: { icon: Rocket, badgeBg: 'bg-blue-500', ring: 'border-blue-200' },
  development: { icon: Code2, badgeBg: 'bg-violet-500', ring: 'border-violet-200' },
  professional: { icon: Briefcase, badgeBg: 'bg-pink-500', ring: 'border-pink-200' },
  expert: { icon: Trophy, badgeBg: 'bg-amber-500', ring: 'border-amber-200' },
};

export default function CareerRoadmapPage() {
  const { user, updateUserGamification } = useAuth();
  const { t } = useI18n();

  const [roadmap, setRoadmap] = useState(null);
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.get('/roadmap');
        setRoadmap(res.roadmap);
        if (res.roadmap?.targetRole) {
          setTargetRole(res.roadmap.targetRole);
        }
      } catch (err) {
        setError(err.message || t('common.errorGeneric'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleGenerate(e) {
    e.preventDefault();
    setGenerating(true);
    setError('');
    try {
      const res = await api.post('/roadmap/generate', {
        targetRole: targetRole.trim() || 'Full Stack Developer',
        skills: user?.skills || [],
      });
      setRoadmap(res.roadmap);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setGenerating(false);
    }
  }

  async function toggleTask(taskId, currentDone) {
    try {
      const res = await api.patch(`/roadmap/task/${encodeURIComponent(taskId)}`, {
        completed: !currentDone,
      });
      setRoadmap(res.roadmap);
      if (res.gamification) {
        updateUserGamification(res.gamification);
      }
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="rounded-3xl bg-white border border-indigo-100 p-6 sm:p-8 shadow-soft space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-fuchsia-600">
            {t('roadmap.title')}
          </h1>
          <p className="text-sm text-slate-500">{t('roadmap.subtitle')}</p>
          {roadmap?.targetRole && (
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-100 px-3.5 py-1 text-xs font-semibold text-indigo-700">
              <span>{t('roadmap.targetRoleLabel')}: {roadmap.targetRole}</span>
              {roadmap.usedFallback && <span className="text-amber-600">· Starter Template</span>}
            </div>
          )}
        </div>

        {/* Target Role Personalization Form */}
        <form
          onSubmit={handleGenerate}
          className="max-w-2xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-indigo-50/50 border border-indigo-100 rounded-2xl p-3"
        >
          <label htmlFor="roadmap-role" className="sr-only">
            {t('roadmap.targetRoleLabel')}
          </label>
          <input
            id="roadmap-role"
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder={t('roadmap.targetRoleLabel')}
            className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            type="submit"
            disabled={generating}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-semibold px-5 py-2.5 text-sm inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generating ? t('roadmap.generating') : t('roadmap.generateBtn')}</span>
          </button>
        </form>

        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">{t('common.loading')}</div>
        ) : (
          <div className="relative space-y-8 py-4">
            <div className="hidden md:block absolute left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-blue-300 via-pink-300 to-amber-300 -translate-x-1/2" />

            {(roadmap?.stages || []).map((stage, idx) => {
              const style = STAGE_STYLES[stage.stageKey] || STAGE_STYLES.foundation;
              const Icon = style.icon;
              const isLeft = idx % 2 === 0;
              const doneCount = stage.tasks.filter((tk) => tk.completed).length;

              return (
                <div
                  key={stage.stageKey}
                  className={`relative flex flex-col md:flex-row items-center gap-6 ${
                    isLeft ? 'md:flex-row' : 'md:flex-row-reverse'
                  }`}
                >
                  {/* Card */}
                  <div className={`w-full md:w-[46%] rounded-2xl bg-white border ${style.ring} p-5 shadow-soft space-y-3`}>
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                        <span>{t(`roadmap.${stage.stageKey}`)}</span>
                      </h2>
                      <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg">
                        {t('roadmap.completedCount', { done: doneCount, total: stage.tasks.length })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{stage.description}</p>

                    <ul className="space-y-2 pt-1">
                      {stage.tasks.map((task) => (
                        <li
                          key={task.taskId}
                          className={`rounded-xl border p-3 flex items-start gap-2.5 transition ${
                            task.completed
                              ? 'bg-emerald-50/60 border-emerald-200'
                              : 'bg-slate-50/70 border-slate-100'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleTask(task.taskId, task.completed)}
                            aria-label={`Toggle ${task.title}`}
                            className="mt-0.5 text-indigo-600 shrink-0"
                          >
                            {task.completed ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                            ) : (
                              <Circle className="w-5 h-5 text-slate-400 hover:text-indigo-600" />
                            )}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div
                              className={`text-xs sm:text-sm font-medium ${
                                task.completed ? 'line-through text-slate-500' : 'text-slate-800'
                              }`}
                            >
                              {task.title}
                            </div>
                            {task.resourceLabel && (
                              <div className="mt-1">
                                {task.resourceUrl ? (
                                  <a
                                    href={task.resourceUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                                  >
                                    <span>{task.resourceLabel}</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                ) : (
                                  <span className="text-[11px] text-slate-500">{task.resourceLabel}</span>
                                )}
                              </div>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Center Node Badge */}
                  <div className="relative z-10 flex items-center justify-center shrink-0">
                    <div
                      className={`w-12 h-12 rounded-full ${style.badgeBg} text-white flex items-center justify-center shadow-lg border-4 border-white`}
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-white text-slate-700 text-[10px] font-bold border border-slate-200 flex items-center justify-center">
                      {stage.order}
                    </span>
                  </div>

                  <div className="hidden md:block md:w-[46%]" />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
