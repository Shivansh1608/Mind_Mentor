import { useEffect, useState } from 'react';
import { Sparkles, TrendingUp } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import CrisisBanner from '../components/CrisisBanner';
import DisclaimerBox from '../components/DisclaimerBox';

const MOODS = [
  { key: 'Happy', emoji: '😊', labelKey: 'mood.happy' },
  { key: 'Neutral', emoji: '😐', labelKey: 'mood.neutral' },
  { key: 'Stressed', emoji: '😰', labelKey: 'mood.stressed' },
  { key: 'Anxious', emoji: '😟', labelKey: 'mood.anxious' },
  { key: 'Burned Out', emoji: '😫', labelKey: 'mood.burnedOut' },
];

export default function MoodJournalPage() {
  const { updateUserGamification } = useAuth();
  const { t } = useI18n();

  const [moodLabel, setMoodLabel] = useState('Neutral');
  const [moodScore, setMoodScore] = useState(5);
  const [stressLevel, setStressLevel] = useState(5);
  const [energyLevel, setEnergyLevel] = useState(5);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [safety, setSafety] = useState(null);

  const [days, setDays] = useState(7);
  const [entries, setEntries] = useState([]);
  const [insight, setInsight] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);

  async function loadMoodData(windowDays = days) {
    setLoadingHistory(true);
    try {
      const [histRes, insightRes] = await Promise.all([
        api.get(`/mood/history?days=${windowDays}`),
        api.get(`/mood/insight?days=${windowDays}`),
      ]);
      setEntries(histRes.entries || []);
      setInsight(insightRes.insight || '');
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setLoadingHistory(false);
    }
  }

  useEffect(() => {
    loadMoodData(days);
  }, [days]);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const res = await api.post('/mood', {
        moodLabel,
        moodScore: Number(moodScore),
        stressLevel: Number(stressLevel),
        energyLevel: Number(energyLevel),
        note,
      });
      if (res.safety?.crisisTriggered) {
        setSafety(res.safety);
      } else {
        setSafety(null);
      }
      if (res.gamification) {
        updateUserGamification(res.gamification);
      }
      setNote('');
      setSavedMsg(t('mood.savedSuccess'));
      await loadMoodData(days);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <CrisisBanner safety={safety} />

      {/* Log Mood Card */}
      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-white border border-indigo-100 p-6 sm:p-8 shadow-soft space-y-6"
      >
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('mood.title')}</h1>
          <p className="text-sm text-slate-500 mt-1">✨ {t('mood.howDoYouFeel')}</p>
        </div>

        {/* Mood Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3" role="radiogroup" aria-label={t('mood.howDoYouFeel')}>
          {MOODS.map((m) => {
            const active = moodLabel === m.key;
            return (
              <button
                key={m.key}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setMoodLabel(m.key)}
                className={`rounded-2xl border p-4 flex flex-col items-center gap-2 transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-300'
                    : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100/70'
                }`}
              >
                <span className="text-3xl" aria-hidden="true">
                  {m.emoji}
                </span>
                <span className="text-xs sm:text-sm font-semibold text-slate-700">{t(m.labelKey)}</span>
              </button>
            );
          })}
        </div>

        {/* Sliders */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-indigo-50/60 border border-indigo-100 p-4">
            <div className="flex justify-between text-sm font-bold mb-2">
              <label htmlFor="mood-score-slider" className="text-slate-800">
                😊 {t('mood.moodScore')}
              </label>
              <span className="text-indigo-600">{moodScore}/10</span>
            </div>
            <input
              id="mood-score-slider"
              type="range"
              min="1"
              max="10"
              value={moodScore}
              onChange={(e) => setMoodScore(Number(e.target.value))}
              className="w-full accent-indigo-600"
            />
          </div>

          <div className="rounded-2xl bg-rose-50/60 border border-rose-100 p-4">
            <div className="flex justify-between text-sm font-bold mb-2">
              <label htmlFor="stress-level-slider" className="text-slate-800">
                😰 {t('mood.stressLevel')}
              </label>
              <span className="text-rose-600">{stressLevel}/10</span>
            </div>
            <input
              id="stress-level-slider"
              type="range"
              min="1"
              max="10"
              value={stressLevel}
              onChange={(e) => setStressLevel(Number(e.target.value))}
              className="w-full accent-rose-500"
            />
          </div>

          <div className="rounded-2xl bg-emerald-50/60 border border-emerald-100 p-4">
            <div className="flex justify-between text-sm font-bold mb-2">
              <label htmlFor="energy-level-slider" className="text-slate-800">
                ⚡ {t('mood.energyLevel')}
              </label>
              <span className="text-emerald-600">{energyLevel}/10</span>
            </div>
            <input
              id="energy-level-slider"
              type="range"
              min="1"
              max="10"
              value={energyLevel}
              onChange={(e) => setEnergyLevel(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>
        </div>

        {/* Reflection Note */}
        <div>
          <label htmlFor="mood-note" className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('mood.noteLabel')}
          </label>
          <textarea
            id="mood-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t('mood.notePlaceholder')}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>

        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}
        {savedMsg && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-medium text-emerald-700">
            {savedMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-gradient-to-r from-[#5b5ce2] to-[#4f46e5] text-white font-semibold px-6 py-3 text-sm shadow-md hover:opacity-95 disabled:opacity-50 transition"
          >
            {saving ? t('mood.saving') : t('mood.saveEntry')}
          </button>
        </div>

        <DisclaimerBox />
      </form>

      {/* History & Weekly Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-3xl bg-white border border-indigo-100 p-6 shadow-soft space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
              <TrendingUp className="w-5 h-5 text-indigo-500" aria-hidden="true" />
              <span>{t('mood.historyTitle')}</span>
            </h2>
            <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setDays(7)}
                className={`px-3 py-1 rounded-lg transition ${days === 7 ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'}`}
              >
                {t('mood.last7Days')}
              </button>
              <button
                type="button"
                onClick={() => setDays(30)}
                className={`px-3 py-1 rounded-lg transition ${days === 30 ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'}`}
              >
                {t('mood.last30Days')}
              </button>
            </div>
          </div>

          {loadingHistory ? (
            <div className="text-xs text-slate-400 py-8 text-center">{t('common.loading')}</div>
          ) : entries.length === 0 ? (
            <div className="text-sm text-slate-500 py-8 text-center">{t('mood.noEntries')}</div>
          ) : (
            <>
              {/* Mini Trend Bar Chart */}
              <div className="h-32 flex items-end gap-2 border-b border-slate-100 pb-2 pt-3">
                {[...entries].slice(0, 14).reverse().map((e) => (
                  <div key={e._id} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                    <div className="w-full flex items-end justify-center gap-0.5 h-24">
                      <div
                        title={`Mood ${e.moodScore}/10`}
                        className="w-2.5 rounded-t bg-indigo-500"
                        style={{ height: `${e.moodScore * 10}%` }}
                      />
                      <div
                        title={`Stress ${e.stressLevel}/10`}
                        className="w-2.5 rounded-t bg-rose-400"
                        style={{ height: `${e.stressLevel * 10}%` }}
                      />
                      <div
                        title={`Energy ${e.energyLevel}/10`}
                        className="w-2.5 rounded-t bg-emerald-400"
                        style={{ height: `${e.energyLevel * 10}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Entries List */}
              <ul className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {entries.map((entry) => (
                  <li
                    key={entry._id}
                    className="rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-800">{entry.moodLabel}</div>
                      {entry.note && <p className="text-xs text-slate-600 mt-0.5">{entry.note}</p>}
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <div className="font-semibold text-slate-700">
                        M:{entry.moodScore} · S:{entry.stressLevel} · E:{entry.energyLevel}
                      </div>
                      <div>{new Date(entry.createdAt).toLocaleDateString()}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        {/* Weekly Insight Card */}
        <div className="rounded-3xl bg-gradient-to-br from-indigo-50/80 to-white border border-indigo-100 p-6 shadow-soft flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" aria-hidden="true" />
              <span>{t('mood.weeklyInsightTitle')}</span>
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              {loadingHistory ? t('common.loading') : insight}
            </p>
          </div>
          <DisclaimerBox />
        </div>
      </div>
    </div>
  );
}
