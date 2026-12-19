import { Info } from 'lucide-react';

export const DEFAULT_DISCLAIMER =
  'MindMentor is a supportive, non-diagnostic wellness aid. It does not diagnose, treat, or replace professional mental-health care or medical advice.';

export default function DisclaimerBox({ text = DEFAULT_DISCLAIMER, className = '' }) {
  return (
    <div
      role="note"
      data-testid="non-diagnostic-disclaimer"
      className={`flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-slate-600 ${className}`}
    >
      <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
