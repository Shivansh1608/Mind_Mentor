import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, LogIn, MessageSquare, Sparkles, Target, UserPlus } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import DisclaimerBox from '../components/DisclaimerBox';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const { loginSuccess } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await api.post('/auth/login', { email, password });
        loginSuccess(res.token, res.user);
      } else {
        const res = await api.post('/auth/register', { firstName, lastName, email, password });
        loginSuccess(res.token, res.user);
      }
      navigate('/');
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen mind-canvas flex flex-col items-center justify-center p-4 sm:p-6">
      {/* Brand Header */}
      <div className="text-center mb-6 space-y-2">
        <div className="inline-flex items-center justify-center gap-2">
          <div className="relative w-14 h-14 rounded-full bg-white shadow-lg border border-indigo-100 flex items-center justify-center">
            <Brain className="w-8 h-8 text-indigo-600" aria-hidden="true" />
            <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-pink-500 text-white text-[10px] flex items-center justify-center">
              ♥
            </span>
          </div>
          <Sparkles className="w-6 h-6 text-amber-400" aria-hidden="true" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-indigo-600 tracking-tight">
          {t('brand.name')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 font-medium">
          ✨ {t('brand.heroSubtitle')} ✨
        </p>
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-soft border border-indigo-100/80 p-6 sm:p-8">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-slate-900">
            {mode === 'login' ? t('auth.welcomeBack') : t('auth.createAccountTitle')}
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            {mode === 'login' ? t('auth.signInSubtitle') : t('auth.createAccountSubtitle')}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="auth-first" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('auth.firstName')}
                </label>
                <input
                  id="auth-first"
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="John"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
              <div>
                <label htmlFor="auth-last" className="block text-xs font-semibold text-slate-700 mb-1">
                  {t('auth.lastName')}
                </label>
                <input
                  id="auth-last"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Doe"
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('auth.email')}
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('auth.password')}
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gradient-to-r from-[#5b5ce2] to-[#4f46e5] hover:opacity-95 text-white font-semibold py-2.5 px-4 text-sm flex items-center justify-center gap-2 shadow-md disabled:opacity-60 transition"
          >
            {mode === 'login' ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            <span>
              {submitting
                ? t('common.loading')
                : mode === 'login'
                ? t('auth.signInBtn')
                : t('auth.createAccountBtn')}
            </span>
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>OR</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <p className="text-center text-xs sm:text-sm text-slate-600">
          {mode === 'login' ? t('auth.noAccount') : t('auth.hasAccount')}{' '}
          <button
            type="button"
            onClick={() => {
              setError('');
              setMode(mode === 'login' ? 'register' : 'login');
            }}
            className="font-semibold text-indigo-600 hover:underline"
          >
            {mode === 'login' ? `${t('auth.createOneNow')} ✨` : `${t('auth.signInLink')} ✨`}
          </button>
        </p>
      </div>

      {/* Feature Highlights */}
      <div className="w-full max-w-md mt-4 space-y-2.5">
        <div className="bg-white/90 rounded-2xl border border-indigo-100 px-4 py-3 flex items-center gap-3 shadow-xs">
          <div className="w-8 h-8 rounded-xl bg-pink-500 text-white flex items-center justify-center shrink-0">
            <Target className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold text-slate-700">{t('auth.featureRoadmaps')}</span>
        </div>
        <div className="bg-white/90 rounded-2xl border border-indigo-100 px-4 py-3 flex items-center gap-3 shadow-xs">
          <div className="w-8 h-8 rounded-xl bg-violet-500 text-white flex items-center justify-center shrink-0">
            <MessageSquare className="w-4 h-4" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold text-slate-700">{t('auth.featureMentorship')}</span>
        </div>
        <DisclaimerBox className="mt-2" />
      </div>
    </div>
  );
}
