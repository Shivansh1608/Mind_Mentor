import { useEffect, useRef, useState } from 'react';
import { Heart, Send } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import CrisisBanner from '../components/CrisisBanner';
import DisclaimerBox from '../components/DisclaimerBox';

export default function EmotionalSupportPage() {
  const { user, updateUserGamification } = useAuth();
  const { t, language } = useI18n();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [safety, setSafety] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get('/chat/history?mode=support');
        const list = res.messages || [];
        setMessages(list);
        if (list.some((m) => m.crisisTriggered)) {
          setSafety({ crisisTriggered: true });
        }
      } catch (err) {
        setError(err.message || t('common.errorGeneric'));
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function sendMessage(textToSend) {
    const text = (textToSend ?? input).trim();
    if (!text || sending) return;
    setError('');
    setInput('');
    setSending(true);

    const optimistic = { role: 'user', text, createdAt: new Date().toISOString() };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await api.post('/chat/support', { message: text, language });
      if (res.safety?.crisisTriggered || res.crisisTriggered) {
        setSafety(res.safety || { crisisTriggered: true });
      }
      if (res.messages) {
        setMessages(res.messages);
      } else {
        setMessages((prev) => [...prev, { role: 'assistant', text: res.reply, createdAt: new Date().toISOString() }]);
      }
      if (res.gamification) {
        updateUserGamification(res.gamification);
      }
    } catch (err) {
      setError(err.message || t('common.errorGeneric'));
    } finally {
      setSending(false);
    }
  }

  const quickChips = [
    { text: t('support.chipStressed'), bg: 'from-amber-50 to-orange-50 border-orange-100' },
    { text: t('support.chipBurnedOut'), bg: 'from-pink-50 to-rose-50 border-pink-100' },
    { text: t('support.chipAnxious'), bg: 'from-indigo-50 to-blue-50 border-indigo-100' },
    { text: t('support.chipMotivation'), bg: 'from-emerald-50 to-teal-50 border-emerald-100' },
  ];

  const displayName = user?.firstName || user?.name || 'Friend';

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <CrisisBanner safety={safety} />

      {/* Header */}
      <div className="rounded-3xl bg-white border border-pink-100 p-4 sm:p-5 shadow-soft flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center shrink-0">
            <Heart className="w-6 h-6 fill-white" aria-hidden="true" />
            <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-rose-600">{t('support.title')}</h1>
            <p className="text-xs text-slate-500">● {t('support.status')}</p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full bg-pink-50 border border-pink-100 px-3.5 py-1.5 text-xs font-semibold text-rose-600">
          <Heart className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{t('support.badge')}</span>
        </div>
      </div>

      {/* Chat Area */}
      <div className="rounded-3xl bg-white border border-pink-100 p-4 sm:p-6 shadow-soft flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {quickChips.map((chip) => (
            <button
              key={chip.text}
              type="button"
              onClick={() => sendMessage(chip.text)}
              disabled={sending}
              className={`text-left rounded-2xl border bg-gradient-to-r ${chip.bg} px-4 py-3 text-xs sm:text-sm font-medium text-slate-700 hover:opacity-90 transition`}
            >
              {chip.text}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center shrink-0 mt-1">
              <Heart className="w-4 h-4 fill-white" />
            </div>
            <div className="rounded-2xl bg-rose-50/70 border border-rose-100 px-4 py-3 text-sm text-slate-700 max-w-2xl">
              {t('support.welcome', { name: displayName })}
            </div>
          </div>

          {loading ? (
            <div className="text-xs text-slate-400 py-4 text-center">{t('common.loading')}</div>
          ) : (
            messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'items-start gap-2.5'}`}>
                {m.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-pink-500 to-rose-500 text-white flex items-center justify-center shrink-0 mt-1">
                    <Heart className="w-4 h-4 fill-white" />
                  </div>
                )}
                <div
                  className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-line max-w-2xl ${
                    m.role === 'user'
                      ? 'bg-rose-500 text-white'
                      : m.crisisTriggered
                      ? 'bg-rose-100 border border-rose-300 text-rose-950 font-medium'
                      : 'bg-rose-50/70 border border-rose-100 text-slate-700'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div role="alert" className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex items-center gap-2.5 pt-2 border-t border-slate-100"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t('support.placeholder')}
            aria-label={t('support.placeholder')}
            className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-pink-400"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-2xl bg-gradient-to-r from-pink-400 to-rose-400 hover:from-pink-500 hover:to-rose-500 text-white font-semibold px-5 py-3 text-sm inline-flex items-center gap-2 shadow-sm disabled:opacity-50 transition"
          >
            <Send className="w-4 h-4" />
            <span>{t('support.send')}</span>
          </button>
        </form>

        <DisclaimerBox />
      </div>
    </div>
  );
}
