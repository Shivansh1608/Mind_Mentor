import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Brain,
  Briefcase,
  CheckSquare,
  Flame,
  GitBranch,
  Heart,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Network,
  Sparkles,
  Sun,
  User,
  X,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { useMotion } from '../context/MotionContext';
import { api } from '../services/api';

function getTimeGreetingKey() {
  const hour = new Date().getHours();
  if (hour < 12) return 'header.morning';
  if (hour < 17) return 'header.afternoon';
  return 'header.evening';
}

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { t, language, setLanguage, languages } = useI18n();
  const { motionEnabled, toggleMotion } = useMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === 'Escape') setMobileOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navItems = [
    { to: '/', label: t('nav.overview'), icon: LayoutGrid },
    { to: '/career-mentor', label: t('nav.careerMentor'), icon: Briefcase },
    { to: '/emotional-support', label: t('nav.emotionalSupport'), icon: Heart },
    { to: '/mood-journal', label: t('nav.moodJournal'), icon: BookOpen },
    { to: '/self-check', label: t('nav.selfCheck'), icon: CheckSquare },
    { to: '/career-roadmap', label: t('nav.careerRoadmap'), icon: GitBranch },
    { to: '/career-brain', label: t('nav.careerBrain'), icon: Network },
    { to: '/profile', label: t('nav.profile'), icon: User },
  ];

  // Unified Level 1+ computation matching backend
  const levelInfo = user?.levelInfo || {
    level: Math.max(1, Number(user?.level) || 1),
    xp: Number(user?.xp) || 0,
    progressPercent: 0,
  };
  const streak = Number(user?.streak) || 0;
  const streakLabel =
    streak >= 7 ? t('header.streakStrong') : streak > 0 ? t('header.streakKeep') : t('header.streakStart');

  async function handleLanguageChange(code) {
    setLanguage(code);
    try {
      await api.patch('/profile', { language: code });
    } catch {
      // Non-blocking preference sync
    }
  }

  async function handleMotionToggle() {
    const next = !motionEnabled;
    toggleMotion();
    try {
      await api.patch('/profile', { motionEnabled: next });
    } catch {
      // Non-blocking preference sync
    }
  }

  const displayName = user?.firstName || user?.name || 'Friend';
  const greetingKey = getTimeGreetingKey();
  const isEvening = greetingKey === 'header.evening';

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#1e1b6e] via-[#221f78] to-[#1a185e] text-white w-64 select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 pt-6 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shadow-inner">
            <Brain className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div>
            <div className="font-bold text-lg tracking-tight leading-tight">{t('brand.name')}</div>
            <div className="text-[11px] text-indigo-200/80">{t('brand.tagline')}</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-indigo-200 hover:bg-white/10"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Primary Navigation" className="flex-1 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-white/18 text-white shadow-sm border border-white/15'
                    : 'text-indigo-100/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Motivational Card */}
      <div className="p-4">
        <div className="rounded-2xl bg-white/10 border border-white/10 p-4 space-y-2.5">
          <div>
            <div className="font-semibold text-sm">{t('brand.sidebarCardTitle')}</div>
            <div className="text-xs text-indigo-200/80">{t('brand.sidebarCardSubtitle')}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              navigate('/mood-journal');
            }}
            className="w-full py-1.5 px-3 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition text-center"
          >
            {t('brand.sidebarCardCta')} →
          </button>
        </div>
        <div className="text-center text-[11px] text-indigo-300/60 mt-3">v1.0.0</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex mind-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen z-30">{sidebarContent}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-indigo-100/70 px-4 sm:px-6 py-3">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
            {/* Left greeting & brand badge */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="lg:hidden p-2 rounded-xl border border-indigo-100 bg-white text-slate-700 hover:bg-indigo-50"
                aria-label={t('header.menu')}
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="relative w-10 h-10 rounded-full bg-white shadow-md border border-indigo-100 flex items-center justify-center shrink-0">
                <Brain className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-pink-500 text-white flex items-center justify-center text-[9px]">
                  ♥
                </span>
              </div>
              <div>
                <div className="font-bold text-slate-900 text-base sm:text-lg flex items-center gap-1.5">
                  <span>{t('brand.name')}</span>
                  <Sparkles className="w-4 h-4 text-amber-400" aria-hidden="true" />
                </div>
                <div className="text-xs text-slate-500 flex items-center gap-1">
                  {isEvening ? (
                    <Moon className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  )}
                  <span>
                    {t(greetingKey)}, {displayName}!
                  </span>
                </div>
              </div>
            </div>

            {/* Right controls */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {/* Language Selector */}
              <label className="sr-only" htmlFor="lang-select">
                Language
              </label>
              <select
                id="lang-select"
                aria-label="Language"
                value={language}
                onChange={(e) => handleLanguageChange(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs sm:text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>

              {/* Motion Toggle */}
              <button
                type="button"
                onClick={handleMotionToggle}
                aria-pressed={motionEnabled}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs sm:text-sm font-medium transition ${
                  motionEnabled
                    ? 'border-indigo-200 bg-white text-slate-700 hover:bg-indigo-50'
                    : 'border-slate-300 bg-slate-100 text-slate-600'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                <span>{motionEnabled ? t('header.motionOn') : t('header.motionOff')}</span>
              </button>

              {/* Unified Level & XP Pill */}
              <div
                data-testid="header-level-pill"
                className="flex items-center gap-2.5 rounded-2xl border border-indigo-100 bg-white px-3 py-1.5 shadow-xs"
              >
                <div className="w-7 h-7 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
                  <Zap className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
                </div>
                <div className="leading-tight">
                  <div className="text-[11px] font-semibold text-slate-500">
                    {t('header.level')} {levelInfo.level}
                  </div>
                  <div className="text-xs font-bold text-indigo-600">
                    {levelInfo.xp} {t('header.xp')}
                  </div>
                </div>
                <div className="hidden sm:block w-12 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-indigo-500 rounded-full"
                    style={{ width: `${levelInfo.progressPercent}%` }}
                  />
                </div>
              </div>

              {/* Streak Pill */}
              <div
                data-testid="header-streak-pill"
                className="flex items-center gap-2 rounded-2xl border border-amber-100 bg-white px-3 py-1.5 shadow-xs"
              >
                <Flame className="w-5 h-5 text-amber-500" aria-hidden="true" />
                <div className="leading-tight">
                  <div className="text-[10px] font-medium text-slate-500">{t('header.dayStreak')}</div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold text-amber-600">{streak}</span>
                    <span className="hidden md:inline text-[10px] font-semibold text-amber-600/90">
                      {streakLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Logout */}
              <button
                type="button"
                onClick={() => {
                  logout();
                  navigate('/auth');
                }}
                aria-label={t('header.logout')}
                title={t('header.logout')}
                className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-200 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Page Outlet */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
