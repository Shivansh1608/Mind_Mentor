import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, ClipboardCheck, Flame, History, RotateCcw, Zap } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import CrisisBanner from '../components/CrisisBanner';
import DisclaimerBox from '../components/DisclaimerBox';

export default function SelfCheckPage() {
  const { user, updateUserGamification } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [likertOptions, setLikertOptions] = useState([]);
  const [answersMap, setAnswersMap] = useState({});
  const [currentIdx, setCurrentIdx] = useState(0);
  const [resumedBanner, setResumedBanner] = useState(false);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resultPayload, setResultPayload] = useState(null);
  const [pastResults, setPastResults] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const [qRes, progRes, histRes] = await Promise.all([
          api.get('/screening/questions'),
          api.get('/screening/progress'),
          api.get('/screening'),
        ]);
        setQuestions(qRes.questions || []);
        setLikertOptions(qRes.likertOptions || []);
        setPastResults(histRes.results || []);

        const savedAnswers = progRes.answers || {};
        const count = Object.keys(savedAnswers).length;
        if (count > 0) {
          setAnswersMap(savedAnswers);
          setCurrentIdx(Math.min(69, progRes.currentQuestionIndex || 0));
          setResumedBanner(true);
        }
      } catch (err) {
        setError(err.message || t('common.errorGeneric'));
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  async function persistProgress(nextMap, nextIdx) {
    try {
      await api.put('/screening/progress', {
        answers: nextMap,
        currentQuestionIndex: nextIdx,
      });
    } catch {
      // Non-blocking auto-save
    }
  }

  function handleSelectOption(val) {
    const nextMap = { ...answersMap, [String(currentIdx)]: val };
    setAnswersMap(nextMap);
    const nextIdx = currentIdx < questions.length - 1 ? currentIdx + 1 : currentIdx;
    persistProgress(nextMap, nextIdx);
    if (currentIdx < questions.length - 1) {
      setCurrentIdx(nextIdx);
    }
  }

  async function handleSubmit() {
    if (Object.keys(answersMap).length < questions.length) {
      setError(`Please answer all ${questions.length} questions before submitting.`);
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const answersArray = questions.map((_, idx) => Number(answersMap[String(idx)]));
      const res = await api.post('/screening', { answers: answersArray });
      setResultPayload(res);
      setAnswersMap({});
      setCurrentIdx(0);
      setResumedBanner(false);
      if (res.gamification) {
        updateUserGamification(res.gamification);
      }
      const histRes = await api.get('/screening');
      setPastResults(histRes.results || []);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  }

  const streak = Number(user?.streak) || 0;
  const answeredCount = Object.keys(answersMap).length;
  const currentQuestion = questions[currentIdx];

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto rounded-3xl bg-white p-10 text-center text-sm text-slate-500 shadow-soft">
        {t('common.loading')}
      </div>
    );
  }

  // Results View
  if (resultPayload?.result) {
    const r = resultPayload.result;
    const subscales = Object.values(r.subscaleScores || {});
    return (
      <div className="max-w-4xl mx-auto space-y-5">
        <CrisisBanner safety={resultPayload.safety} />

        <div className="rounded-3xl bg-white border border-indigo-100 p-6 sm:p-8 shadow-soft space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900">{t('selfCheck.resultsTitle')}</h1>
              <p className="text-xs text-slate-500 mt-1">{t('selfCheck.subtitle')}</p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setResultPayload(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 text-white px-4 py-2 text-xs font-semibold hover:bg-indigo-700 transition"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t('selfCheck.retakeBtn')}</span>
              </button>
            </div>
          </div>

          {r.usedFallback && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-800">
              {t('common.fallbackNotice')}
            </div>
          )}

          {/* Overall Index */}
          <div className="rounded-2xl bg-gradient-to-r from-indigo-50 to-violet-50 border border-indigo-100 p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                {t('selfCheck.overallIndex')}
              </div>
              <div className="text-3xl font-extrabold text-slate-900 mt-1">
                {r.overallIndex} <span className="text-base font-semibold text-slate-500">/ 100</span>
              </div>
            </div>
            <p className="text-sm text-slate-700 max-w-xl leading-relaxed">{r.summary}</p>
          </div>

          {/* 8 Subscale Bars */}
          <div className="space-y-3">
            <h2 className="font-bold text-slate-900 text-base">{t('selfCheck.subscalesTitle')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {subscales.map((sub) => {
                const barColor =
                  sub.score <= 33 ? 'bg-emerald-500' : sub.score <= 66 ? 'bg-amber-500' : 'bg-rose-500';
                return (
                  <div key={sub.key} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-800">{sub.label}</span>
                      <span className="text-slate-600">
                        {sub.score}/100 · {sub.band}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div className={`h-full rounded-full ${barColor}`} style={{ width: `${sub.score}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Strengths & Suggestions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 space-y-2">
              <h3 className="font-bold text-emerald-900 text-sm">{t('selfCheck.strengthsTitle')}</h3>
              <ul className="space-y-1.5 text-xs text-emerald-950 list-disc pl-4">
                {(r.strengths || []).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 space-y-2">
              <h3 className="font-bold text-indigo-900 text-sm">{t('selfCheck.suggestionsTitle')}</h3>
              <ul className="space-y-1.5 text-xs text-indigo-950 list-disc pl-4">
                {(r.suggestions || []).map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Calculation Explanation & Referral */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs text-slate-600">
            <div className="font-bold text-slate-800">{t('selfCheck.howCalculatedTitle')}</div>
            <p>{t('selfCheck.howCalculatedDesc')}</p>
            <div className="font-bold text-slate-800 pt-2">{t('selfCheck.whenToSeekHelpTitle')}</div>
            <p>{r.whenToSeekHelp}</p>
            <p className="font-semibold text-rose-700 pt-1">
              India Support Resources: Emergency 112 · Tele-MANAS 24/7 Helpline: 14416 / 1800-891-4416
            </p>
          </div>

          <DisclaimerBox text={resultPayload.disclaimer} />
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-5">
      {/* Keep the Momentum Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-orange-500 via-rose-500 to-red-500 p-6 text-white shadow-soft flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-white/20 border border-white/25 flex items-center justify-center shrink-0">
            {streak > 0 ? <Flame className="w-6 h-6" /> : <Zap className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold">{t('selfCheck.streakBannerTitle')}</h2>
            <p className="text-xs sm:text-sm text-white/90 mt-0.5">
              {streak > 0
                ? t('selfCheck.streakActiveMsg', { streak })
                : t('selfCheck.streakStartMsg')}
            </p>
            <button
              type="button"
              onClick={() => navigate('/mood-journal')}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-white/20 hover:bg-white/30 border border-white/30 px-4 py-1.5 text-xs font-semibold transition"
            >
              📝 {t('selfCheck.logMoodBtn')}
            </button>
          </div>
        </div>

        {pastResults.length > 0 && (
          <button
            type="button"
            onClick={() => setShowHistory((s) => !s)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white text-rose-600 px-3.5 py-2 text-xs font-bold shadow-xs"
          >
            <History className="w-4 h-4" />
            <span>
              {t('selfCheck.viewHistory')} ({pastResults.length})
            </span>
          </button>
        )}
      </div>

      {showHistory && pastResults.length > 0 && (
        <div className="rounded-2xl bg-white border border-indigo-100 p-4 shadow-soft space-y-2">
          {pastResults.map((pr) => (
            <button
              key={pr._id}
              type="button"
              onClick={() =>
                setResultPayload({
                  result: pr,
                  disclaimer: pr.disclaimer,
                  safety: { crisisTriggered: pr.crisisTriggered },
                })
              }
              className="w-full text-left rounded-xl border border-slate-100 hover:bg-indigo-50/60 px-4 py-2.5 flex items-center justify-between text-xs"
            >
              <span className="font-semibold text-slate-800">
                Overall Index: {pr.overallIndex}/100
              </span>
              <span className="text-slate-500">{new Date(pr.createdAt).toLocaleString()}</span>
            </button>
          ))}
        </div>
      )}

      {/* Questionnaire Card */}
      <div className="rounded-3xl bg-white border border-indigo-100 p-6 sm:p-8 shadow-soft space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <ClipboardCheck className="w-6 h-6 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">{t('selfCheck.title')}</h1>
              <p className="text-xs text-slate-500 mt-0.5">{t('selfCheck.subtitle')}</p>
            </div>
          </div>
          <span className="text-[11px] font-medium text-emerald-600 bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg">
            {t('selfCheck.saveProgress')}
          </span>
        </div>

        {resumedBanner && (
          <div className="rounded-xl bg-indigo-50 border border-indigo-100 px-3.5 py-2 text-xs text-indigo-700">
            {t('selfCheck.resumeBanner', { answered: answeredCount })}
          </div>
        )}

        {/* Progress Bar */}
        <div className="space-y-2">
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${Math.round((answeredCount / Math.max(1, questions.length)) * 100)}%` }}
            />
          </div>
          <div className="text-xs text-slate-500 font-medium">
            {t('selfCheck.questionCounter', {
              current: currentIdx + 1,
              total: questions.length,
              answered: answeredCount,
            })}
          </div>
        </div>

        {/* Question Prompt & Likert Options */}
        {currentQuestion && (
          <div className="rounded-2xl bg-indigo-50/50 border border-indigo-100 p-5 sm:p-6 space-y-5">
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{currentQuestion.text}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5" role="radiogroup" aria-label={currentQuestion.text}>
              {likertOptions.map((opt) => {
                const selected = answersMap[String(currentIdx)] === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => handleSelectOption(opt.value)}
                    className={`rounded-xl border px-3 py-3 text-xs sm:text-sm font-semibold text-center transition ${
                      selected
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/60'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Navigation Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={currentIdx === 0}
            onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            ← {t('selfCheck.back')}
          </button>

          <div className="flex items-center gap-2.5">
            {currentIdx < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIdx((i) => Math.min(questions.length - 1, i + 1))}
                className="rounded-xl bg-indigo-600 text-white px-5 py-2.5 text-sm font-semibold hover:bg-indigo-700 transition"
              >
                {t('selfCheck.next')} →
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting || answeredCount < questions.length}
                onClick={handleSubmit}
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-6 py-2.5 text-sm font-semibold inline-flex items-center gap-2 shadow-sm disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>{submitting ? t('selfCheck.submitting') : t('selfCheck.submit')}</span>
              </button>
            )}
          </div>
        </div>

        <DisclaimerBox />
      </div>
    </div>
  );
}
