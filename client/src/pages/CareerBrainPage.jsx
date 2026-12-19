import { useEffect, useState } from 'react';
import { CheckCircle2, Network, RotateCcw, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import SkillGraphView from '../components/SkillGraphView';

export default function CareerBrainPage() {
  const { user, updateUserGamification } = useAuth();
  const { t } = useI18n();

  const [commonRoles, setCommonRoles] = useState([]);
  const [resumeText, setResumeText] = useState(user?.bio || '');
  const [githubUsername, setGithubUsername] = useState('');
  const [linkedinSummary, setLinkedinSummary] = useState('');
  const [leetcodeSummary, setLeetcodeSummary] = useState('');
  const [targetRole, setTargetRole] = useState(user?.targetRole || 'Full Stack Developer');

  const [viewMode, setViewMode] = useState('simple');
  const [showLabels, setShowLabels] = useState(true);
  const [highContrast, setHighContrast] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  const [graph, setGraph] = useState(null);
  const [loading, setLoading] = useState(true);
  const [building, setBuilding] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.get('/career-brain');
        setCommonRoles(res.commonRoles || []);
        if (res.graph) {
          setGraph(res.graph);
          setResumeText(res.graph.resumeText || '');
          setGithubUsername(res.graph.githubUsername || '');
          setLinkedinSummary(res.graph.linkedinSummary || '');
          setLeetcodeSummary(res.graph.leetcodeSummary || '');
          setTargetRole(res.graph.targetRole || 'Full Stack Developer');
        }
      } catch (err) {
        setError(err.message || t('common.errorGeneric'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleBuild(e) {
    e.preventDefault();
    setBuilding(true);
    setError('');
    try {
      const res = await api.post('/career-brain/build', {
        resumeText,
        githubUsername,
        linkedinSummary,
        leetcodeSummary,
        targetRole: targetRole.trim() || 'Full Stack Developer',
      });
      setGraph(res.graph);
      if (res.gamification) {
        updateUserGamification(res.gamification);
      }
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setBuilding(false);
    }
  }

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Top Ingestion & Controls Card */}
      <form
        onSubmit={handleBuild}
        className="rounded-3xl bg-white border border-indigo-100 p-6 shadow-soft space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-indigo-600 flex items-center gap-2">
              <Network className="w-6 h-6" aria-hidden="true" />
              <span>{t('graph.title')}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t('graph.ingestTitle')}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode('simple')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  viewMode === 'simple' ? 'bg-violet-100 text-violet-700' : 'text-slate-600'
                }`}
              >
                {t('graph.simple')}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('force')}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  viewMode === 'force' ? 'bg-violet-100 text-violet-700' : 'text-slate-600'
                }`}
              >
                {t('graph.force')}
              </button>
            </div>

            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => setShowLabels(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>{t('graph.labels')}</span>
            </label>

            <label className="inline-flex items-center gap-1.5 font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={highContrast}
                onChange={(e) => setHighContrast(e.target.checked)}
                className="accent-indigo-600"
              />
              <span>{t('graph.highContrast')}</span>
            </label>

            <button
              type="button"
              onClick={() => setResetSignal((n) => n + 1)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('graph.reset')}</span>
            </button>

            <button
              type="submit"
              disabled={building}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5b5ce2] to-[#4f46e5] text-white font-semibold px-4 py-2 text-xs sm:text-sm shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{building ? t('graph.building') : t('graph.buildGraph')}</span>
            </button>
          </div>
        </div>

        {/* Inputs Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <textarea
            rows={6}
            value={resumeText}
            onChange={(e) => setResumeText(e.target.value)}
            placeholder={t('graph.resumePlaceholder')}
            aria-label={t('graph.resumePlaceholder')}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />

          <div className="space-y-3">
            <input
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder={t('graph.github')}
              aria-label={t('graph.github')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <input
              type="text"
              value={linkedinSummary}
              onChange={(e) => setLinkedinSummary(e.target.value)}
              placeholder={t('graph.linkedin')}
              aria-label={t('graph.linkedin')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <input
              type="text"
              value={leetcodeSummary}
              onChange={(e) => setLeetcodeSummary(e.target.value)}
              placeholder={t('graph.leetcode')}
              aria-label={t('graph.leetcode')}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                placeholder={t('graph.targetRole')}
                aria-label={t('graph.targetRole')}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
              />
              <select
                aria-label={t('graph.selectCommonRole')}
                value={commonRoles.includes(targetRole) ? targetRole : ''}
                onChange={(e) => {
                  if (e.target.value) setTargetRole(e.target.value);
                }}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                <option value="">{t('graph.selectCommonRole')}</option>
                {commonRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}
      </form>

      {/* Graph Canvas Card */}
      <div className="rounded-3xl bg-white border border-indigo-100 p-6 shadow-soft">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">{t('common.loading')}</div>
        ) : (
          <SkillGraphView
            nodes={graph?.nodes || []}
            edges={graph?.edges || []}
            viewMode={viewMode}
            showLabels={showLabels}
            highContrast={highContrast}
            resetSignal={resetSignal}
          />
        )}
      </div>

      {/* Extracted Skills & Skill Gaps */}
      {graph && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-3xl bg-white border border-emerald-100 p-5 shadow-soft space-y-3">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-sm sm:text-base">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" aria-hidden="true" />
              <span>{t('graph.extractedSkillsTitle')}</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {(graph.extractedSkills || []).map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-white border border-rose-100 p-5 shadow-soft space-y-3">
            <h2 className="font-bold text-slate-900 text-sm sm:text-base">
              {t('graph.gapsTitle')} ({graph.targetRole})
            </h2>
            {graph.missingSkills?.length ? (
              <div className="flex flex-wrap gap-2">
                {graph.missingSkills.map((gap) => (
                  <span
                    key={gap}
                    className="rounded-full bg-rose-50 border border-rose-200 px-3 py-1 text-xs font-semibold text-rose-800"
                  >
                    {gap}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-700 font-medium">{t('graph.noGaps')}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
