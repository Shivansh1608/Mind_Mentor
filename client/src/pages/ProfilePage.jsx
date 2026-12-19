import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Download, Save, Shield, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

export default function ProfilePage() {
  const { user, setUser, logout } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [targetRole, setTargetRole] = useState(user?.targetRole || '');
  const [skillsText, setSkillsText] = useState((user?.skills || []).join(', '));
  const [bio, setBio] = useState(user?.bio || '');
  const [consentSelfCheckForCareer, setConsentSelfCheckForCareer] = useState(
    Boolean(user?.consentSelfCheckForCareer)
  );
  const [consentSafetyContentLogging, setConsentSafetyContentLogging] = useState(
    Boolean(user?.consentSafetyContentLogging)
  );

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [deleteStep, setDeleteStep] = useState(false);
  const [deleteText, setDeleteText] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/profile');
        const p = res.profile;
        setFirstName(p.firstName || '');
        setLastName(p.lastName || '');
        setTargetRole(p.targetRole || '');
        setSkillsText((p.skills || []).join(', '));
        setBio(p.bio || '');
        setConsentSelfCheckForCareer(Boolean(p.consentSelfCheckForCareer));
        setConsentSafetyContentLogging(Boolean(p.consentSafetyContentLogging));
        setUser(p);
      } catch {
        // Use auth context state
      }
    }
    load();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSavedMsg('');
    try {
      const skills = skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await api.patch('/profile', {
        firstName,
        lastName,
        targetRole,
        skills,
        bio,
        consentSelfCheckForCareer,
        consentSafetyContentLogging,
      });
      setUser(res.profile);
      setSavedMsg(t('profile.saved'));
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setSaving(false);
    }
  }

  async function handleExport() {
    try {
      const data = await api.get('/profile/export');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'mindmentor-data-export.json';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    }
  }

  async function handleDeleteAccount() {
    if (deleteText.trim() !== 'DELETE') return;
    try {
      await api.delete('/profile');
      logout();
      navigate('/auth');
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <form
        onSubmit={handleSave}
        className="rounded-3xl bg-white border border-indigo-100 p-6 sm:p-8 shadow-soft space-y-5"
      >
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{t('profile.title')}</h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">{t('profile.subtitle')}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-first" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('profile.firstName')}
            </label>
            <input
              id="prof-first"
              type="text"
              required
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <div>
            <label htmlFor="prof-last" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('profile.lastName')}
            </label>
            <input
              id="prof-last"
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-role" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('profile.targetRole')}
            </label>
            <input
              id="prof-role"
              type="text"
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder="Full Stack Developer"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <div>
            <label htmlFor="prof-skills" className="block text-xs font-semibold text-slate-700 mb-1">
              {t('profile.skills')}
            </label>
            <input
              id="prof-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              placeholder="React, Node.js, Python, MongoDB"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-700 mb-1">
            {t('profile.bio')}
          </label>
          <textarea
            id="prof-bio"
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>

        {/* Consent Toggles */}
        <div className="rounded-2xl bg-indigo-50/50 border border-indigo-100 p-4 space-y-3">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <Shield className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <span>{t('profile.consentTitle')}</span>
          </div>
          <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={consentSelfCheckForCareer}
              onChange={(e) => setConsentSelfCheckForCareer(e.target.checked)}
              className="mt-0.5 accent-indigo-600"
            />
            <span>{t('profile.consentCareerLabel')}</span>
          </label>
          <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={consentSafetyContentLogging}
              onChange={(e) => setConsentSafetyContentLogging(e.target.checked)}
              className="mt-0.5 accent-indigo-600"
            />
            <span>{t('profile.consentSafetyLabel')}</span>
          </label>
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

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-5 py-2.5 text-sm shadow-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? t('common.loading') : t('profile.saveProfile')}</span>
        </button>
      </form>

      {/* Badges */}
      <div className="rounded-3xl bg-white border border-indigo-100 p-6 shadow-soft space-y-3">
        <h2 className="font-bold text-slate-900 flex items-center gap-2 text-base">
          <Award className="w-5 h-5 text-amber-500" aria-hidden="true" />
          <span>{t('profile.badgesTitle')}</span>
        </h2>
        {user?.badges?.length ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {user.badges.map((b) => (
              <div key={b.id} className="rounded-2xl border border-amber-100 bg-amber-50/50 p-3.5">
                <div className="font-bold text-sm text-amber-900">{b.name}</div>
                <div className="text-xs text-amber-800/80 mt-0.5">{b.description}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">{t('profile.noBadges')}</p>
        )}
      </div>

      {/* Data Rights: Export & Delete */}
      <div className="rounded-3xl bg-white border border-rose-100 p-6 shadow-soft space-y-4">
        <h2 className="font-bold text-slate-900 text-base">{t('profile.dataControlsTitle')}</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold px-4 py-2.5 text-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>{t('profile.exportDataBtn')}</span>
          </button>

          <button
            type="button"
            onClick={() => setDeleteStep((s) => !s)}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold px-4 py-2.5 text-sm transition"
          >
            <Trash2 className="w-4 h-4" />
            <span>{t('profile.deleteAccountBtn')}</span>
          </button>
        </div>

        {deleteStep && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 space-y-3">
            <p className="text-xs font-medium text-rose-900">{t('profile.deleteConfirm')}</p>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                placeholder="DELETE"
                className="rounded-xl border border-rose-300 bg-white px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={deleteText.trim() !== 'DELETE'}
                onClick={handleDeleteAccount}
                className="rounded-xl bg-rose-600 text-white px-4 py-2 text-sm font-semibold disabled:opacity-40"
              >
                Confirm Permanent Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
