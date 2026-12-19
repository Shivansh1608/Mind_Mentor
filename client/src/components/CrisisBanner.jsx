import { AlertTriangle, PhoneCall, ShieldAlert } from 'lucide-react';
import { useI18n } from '../context/I18nContext';

export default function CrisisBanner({ safety }) {
  const { t } = useI18n();
  if (!safety?.crisisTriggered) return null;

  return (
    <div
      role="alert"
      aria-live="assertive"
      data-testid="crisis-banner"
      className="rounded-2xl border-2 border-rose-300 bg-rose-50/95 p-4 sm:p-5 text-rose-950 shadow-soft mb-4"
    >
      <div className="flex items-start gap-3">
        <div className="p-2.5 rounded-xl bg-rose-600 text-white shrink-0">
          <ShieldAlert className="w-5 h-5" aria-hidden="true" />
        </div>
        <div className="space-y-2 flex-1">
          <h3 className="font-bold text-base sm:text-lg flex items-center gap-2">
            <span>{t('safety.crisisHeading')}</span>
          </h3>
          <p className="text-sm text-rose-900">{t('safety.crisisSubtext')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <a
              href="tel:112"
              className="flex items-center gap-2.5 rounded-xl bg-white border border-rose-200 px-3.5 py-2.5 text-sm font-semibold text-rose-900 hover:bg-rose-100 transition"
            >
              <PhoneCall className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
              <span>{t('safety.emergencyIndia')}</span>
            </a>
            <a
              href="tel:14416"
              className="flex items-center gap-2.5 rounded-xl bg-white border border-rose-200 px-3.5 py-2.5 text-sm font-semibold text-rose-900 hover:bg-rose-100 transition"
            >
              <PhoneCall className="w-4 h-4 text-rose-600 shrink-0" aria-hidden="true" />
              <span>{t('safety.teleManas')}</span>
            </a>
          </div>
          <p className="text-xs sm:text-sm font-medium text-rose-800 flex items-center gap-1.5 pt-1">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t('safety.trustedPerson')}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
