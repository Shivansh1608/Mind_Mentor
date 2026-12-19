import { useEffect, useRef, useState } from 'react';
import { Bot, Send } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import CrisisBanner from '../components/CrisisBanner';
import DisclaimerBox from '../components/DisclaimerBox';

export default function CareerMentorPage() {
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
        const res = await api.get('/chat/history?mode=career');
        setMessages(res.messages || []);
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
      const res = await api.post('/chat/career', { message: text, language });
      if (res.safety?.crisisTriggered) {
        setSafety(res.safety);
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

  const chips = [t('careerMentor.chipRoadmap'), t('careerMentor.chipProjects'), t('careerMentor.chipSkills')];
  const displayName = user?.firstName || user?.name || 'Friend';

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <CrisisBanner safety={safety} />

      {/* Header */}
      <div className="rounded-3xl bg-white border border-indigo-100 p-4 sm:p-5 shadow-soft flex items-center gap-3.5">
        <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white flex items-center justify-center shrink-0">
          <Bot className="w-6 h-6" aria-hidden="true" />
          <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white" />
        </div>
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-indigo-700">{t('careerMentor.title')}</h1>
          <p className="text-xs text-slate-500">● {t('careerMentor.status')}</p>
        </div>
      </div>

      {/* Chat Box */}
      <div className="rounded-3xl bg-white border border-indigo-100 p-4 sm:p-6 shadow-soft flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {chips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => sendMessage(chip)}
              disabled={sending}
              className="rounded-xl border border-indigo-100 bg-indigo-50/60 hover:bg-indigo-100/80 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 transition"
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {/* Welcome message */}
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white flex items-center justify-center shrink-0 mt-1">
              <Bot className="w-4 h-4" />
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-100 px-4 py-3 text-sm text-slate-700 max-w-2xl">
              {t('careerMentor.welcome', { name: displayName })}
            </div>
          </div>

          {loading ? (
            <div className="text-xs text-slate-400 py-4 text-center">{t('common.loading')}</div>
          ) : (
            messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'items-start gap-2.5'}`}>
                {m.role === 'assistant' && (
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-fuchsia-500 text-white flex items-center justify-center shrink-0 mt-1">
                    <Bot className="w-4 h-4" />
                  </div>
                )}
                <div
                  className={`rounded-2xl px-4 py-3 text-sm whitespace-pre-line max-w-2xl ${
                    m.role === 'user'
                      ? 'bg-indigo-600 text-white'
                      : m.crisisTriggered
                      ? 'bg-rose-50 border border-rose-200 text-rose-950'
                      : 'bg-slate-50 border border-slate-100 text-slate-700'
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
            placeholder={t('careerMentor.placeholder')}
            aria-label={t('careerMentor.placeholder')}
            className="flex-1 rounded-2xl border border-slate-200 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="rounded-2xl bg-gradient-to-r from-indigo-500 to-violet-500 text-white font-semibold px-5 py-3 text-sm inline-flex items-center gap-2 shadow-sm disabled:opacity-50 transition"
          >
            <Send className="w-4 h-4" />
            <span>{t('careerMentor.send')}</span>
          </button>
        </form>

        <DisclaimerBox />
      </div>
    </div>
  );
}
