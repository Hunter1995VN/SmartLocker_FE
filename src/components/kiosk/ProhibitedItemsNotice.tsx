import { useState } from 'react';
import { Flame, ShieldAlert, Ban, Droplets, Check, Info, X, FileText, ShieldCheck } from 'lucide-react';
import type { KioskLanguage } from '../../utils/kioskI18n';
import { kioskText } from '../../utils/kioskMessages';

interface ProhibitedItemsNoticeProps {
  lang: KioskLanguage;
  mode: 'step' | 'consent' | 'reminder';
  checked?: boolean;
  onChange?: (next: boolean) => void;
  onBack?: () => void;
  onContinue?: () => void;
  outdoorMode?: boolean;
  highlightError?: boolean;
}

type LegalModalType = 'details' | 'terms' | 'privacy' | null;

export default function ProhibitedItemsNotice({
  lang,
  mode,
  checked = false,
  onChange,
  onBack,
  onContinue,
  outdoorMode = true,
  highlightError = false,
}: ProhibitedItemsNoticeProps) {
  const x = kioskText(lang);
  const [activeModal, setActiveModal] = useState<LegalModalType>(null);

  const items = [
    { Icon: Flame, label: x('prohibitedFire'), tone: 'text-orange-600 bg-orange-500/10 border-orange-500/30' },
    { Icon: ShieldAlert, label: x('prohibitedWeapon'), tone: 'text-rose-600 bg-rose-500/10 border-rose-500/30' },
    { Icon: Ban, label: x('prohibitedIllegal'), tone: 'text-red-600 bg-red-500/10 border-red-500/30' },
    { Icon: Droplets, label: x('prohibitedPerishable'), tone: 'text-amber-700 bg-amber-500/10 border-amber-500/30' },
  ];

  const legalModal = activeModal && (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) setActiveModal(null);
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full max-w-lg rounded-[28px] border p-6 md:p-7 space-y-5 shadow-2xl ${
          outdoorMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#141b27] border-slate-700 text-white'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {activeModal === 'terms' ? (
              <FileText className="w-6 h-6 text-sky-500 shrink-0" />
            ) : activeModal === 'privacy' ? (
              <ShieldCheck className="w-6 h-6 text-emerald-500 shrink-0" />
            ) : (
              <ShieldAlert className="w-6 h-6 text-amber-500 shrink-0" />
            )}
            <h3 className="text-xl font-extrabold">
              {activeModal === 'terms'
                ? x('termsLink')
                : activeModal === 'privacy'
                  ? x('privacyLink')
                  : x('prohibitedNoticeTitle')}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            aria-label={x('closeModal')}
            className={`w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
              outdoorMode ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {activeModal === 'details' ? (
          <>
            <div className="grid grid-cols-1 gap-2.5">
              {items.map(({ Icon, label, tone }, idx) => (
                <div
                  key={idx}
                  className={`p-3.5 rounded-2xl border flex items-center gap-3 ${
                    outdoorMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${tone}`}>
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="text-sm font-bold">{label}</span>
                </div>
              ))}
            </div>
            <p className={`text-sm leading-relaxed ${outdoorMode ? 'text-slate-600' : 'text-slate-300'}`}>
              {x('prohibitedModalDesc')}
            </p>
          </>
        ) : (
          <div
            className={`rounded-2xl border p-4 max-h-64 overflow-y-auto whitespace-pre-line text-sm leading-relaxed ${
              outdoorMode ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-900 border-slate-800 text-slate-200'
            }`}
          >
            {activeModal === 'terms' ? x('termsContent') : x('privacyContent')}
          </div>
        )}

        <button
          type="button"
          onClick={() => setActiveModal(null)}
          className="w-full py-4 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white text-base font-extrabold cursor-pointer active:scale-[0.99] transition-all"
        >
          {x('closeModal')}
        </button>
      </div>
    </div>
  );

  // Dedicated Step 1 Touch Screen: Safety Notice & Terms
  if (mode === 'step') {
    return (
      <>
        <div
          className={`kiosk-enter w-full max-w-3xl border rounded-[28px] p-6 md:p-8 shadow-xl my-auto max-h-full overflow-y-auto space-y-6 ${
            outdoorMode
              ? 'bg-white border-slate-200 text-slate-900'
              : 'bg-[#141b27] border-slate-800 text-slate-100'
          }`}
        >
          {/* Step Header */}
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                outdoorMode ? 'bg-amber-100 text-amber-700' : 'bg-amber-500/20 text-amber-400'
              }`}>
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight">
                  {x('prohibitedNoticeTitle')}
                </h2>
                <p className={`text-sm md:text-base mt-1 ${outdoorMode ? 'text-slate-600' : 'text-slate-300'}`}>
                  {x('safetyConsentSubtitle')}
                </p>
              </div>
            </div>
          </div>

          {/* 4 Prominent Prohibited Item Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {items.map(({ Icon, label, tone }, idx) => (
              <div
                key={idx}
                className={`rounded-2xl border p-4 flex items-center gap-3.5 transition-colors ${
                  outdoorMode
                    ? 'bg-slate-50/90 border-slate-200'
                    : 'bg-slate-900/80 border-slate-800'
                }`}
              >
                <span className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${tone}`}>
                  <Icon className="w-6 h-6" />
                </span>
                <span className={`text-sm md:text-base font-bold leading-snug ${outdoorMode ? 'text-slate-900' : 'text-slate-100'}`}>
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Mandatory Consent Checkbox with clickable Terms & Privacy Links */}
          <div
            role="checkbox"
            aria-checked={checked}
            tabIndex={0}
            onClick={() => onChange?.(!checked)}
            onKeyDown={(e) => {
              if (e.key === ' ' || e.key === 'Enter') {
                e.preventDefault();
                onChange?.(!checked);
              }
            }}
            className={`flex items-start gap-3.5 p-4 md:p-5 rounded-2xl border-2 cursor-pointer transition-all select-none ${
              checked
                ? (outdoorMode ? 'bg-emerald-50 border-emerald-500' : 'bg-emerald-950/40 border-emerald-500')
                : (outdoorMode ? 'bg-amber-50/60 border-amber-300 hover:border-amber-500' : 'bg-slate-900 border-slate-700 hover:border-amber-500')
            }`}
          >
            <span
              aria-hidden="true"
              className={`mt-0.5 w-7 h-7 rounded-lg border-2 flex items-center justify-center shrink-0 transition-colors ${
                checked
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : (outdoorMode ? 'bg-white border-slate-400' : 'bg-slate-800 border-slate-500')
              }`}
            >
              {checked && <Check className="w-5 h-5 stroke-[3]" />}
            </span>
            <p className={`text-sm md:text-base font-bold leading-relaxed ${outdoorMode ? 'text-slate-900' : 'text-slate-100'}`}>
              {x('consentPrefix')}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveModal('terms');
                }}
                className={`underline font-extrabold cursor-pointer ${
                  outdoorMode ? 'text-sky-600 hover:text-sky-700' : 'text-sky-400 hover:text-sky-300'
                }`}
              >
                {x('termsLink')}
              </button>
              {x('consentAnd')}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveModal('privacy');
                }}
                className={`underline font-extrabold cursor-pointer ${
                  outdoorMode ? 'text-sky-600 hover:text-sky-700' : 'text-sky-400 hover:text-sky-300'
                }`}
              >
                {x('privacyLink')}
              </button>
              {x('consentSuffix')}{' '}
              <span className="text-rose-600">*</span>
            </p>
          </div>

          {/* Action Buttons: Back & Continue */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
            <button
              type="button"
              onClick={onBack}
              className={`py-4 px-6 rounded-2xl border-2 text-base font-extrabold transition-all cursor-pointer active:scale-[0.99] ${
                outdoorMode
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-800'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              ← {x('back')}
            </button>

            <button
              type="button"
              disabled={!checked}
              onClick={() => {
                if (checked) onContinue?.();
              }}
              className={`py-4 px-6 rounded-2xl text-base font-extrabold transition-all ${
                checked
                  ? (outdoorMode
                      ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-lg cursor-pointer active:scale-[0.99]'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950 shadow-lg cursor-pointer active:scale-[0.99]')
                  : (outdoorMode
                      ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                      : 'bg-slate-800 text-slate-500 cursor-not-allowed')
              }`}
            >
              {x('continue')} →
            </button>
          </div>
        </div>

        {legalModal}
      </>
    );
  }

  return (
    <>
      <div
        className={`rounded-2xl border p-3.5 space-y-3 transition-all ${
          highlightError
            ? 'border-rose-500 bg-rose-50/90 ring-2 ring-rose-400/50'
            : outdoorMode
              ? 'bg-amber-50/70 border-amber-300/80 text-slate-900'
              : 'bg-amber-950/25 border-amber-700/50 text-slate-100'
        }`}
      >
        {/* Header + View Details */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <ShieldAlert className={`w-4 h-4 shrink-0 ${outdoorMode ? 'text-amber-700' : 'text-amber-400'}`} />
            <span className={`text-xs font-extrabold uppercase tracking-wide ${outdoorMode ? 'text-amber-900' : 'text-amber-300'}`}>
              {x('prohibitedNoticeTitle')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveModal('details')}
            className={`text-[11px] font-bold underline flex items-center gap-1 cursor-pointer shrink-0 ${
              outdoorMode ? 'text-amber-900 hover:text-amber-700' : 'text-amber-300 hover:text-amber-200'
            }`}
          >
            <Info className="w-3 h-3" />
            <span>{x('prohibitedViewList')}</span>
          </button>
        </div>

        {/* 4 Visual Prohibited Icons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {items.map(({ Icon, label, tone }, idx) => (
            <div
              key={idx}
              className={`rounded-xl border px-2 py-1.5 flex items-center gap-1.5 ${
                outdoorMode ? 'bg-white/90 border-amber-200/70' : 'bg-slate-900/70 border-slate-700/70'
              }`}
            >
              <span className={`w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 ${tone}`}>
                <Icon className="w-3.5 h-3.5" />
              </span>
              <span className={`text-[11px] font-semibold leading-tight ${outdoorMode ? 'text-slate-700' : 'text-slate-200'}`}>
                {label}
              </span>
            </div>
          ))}
        </div>

        {/* Mandatory Consent Checkbox (Mode: consent, used by WalkInBooking) */}
        {mode === 'consent' && (
          <label
            className={`flex items-start gap-2.5 p-2.5 rounded-xl border-2 cursor-pointer transition-all select-none ${
              checked
                ? (outdoorMode ? 'bg-emerald-50 border-emerald-500' : 'bg-emerald-950/50 border-emerald-500')
                : highlightError
                  ? 'bg-white border-rose-500'
                  : (outdoorMode ? 'bg-white border-amber-300 hover:border-amber-500' : 'bg-slate-900 border-slate-700 hover:border-amber-500')
            }`}
          >
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => onChange?.(e.target.checked)}
              className="sr-only"
            />
            <span
              aria-hidden="true"
              className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                checked
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : (outdoorMode ? 'bg-white border-slate-400' : 'bg-slate-800 border-slate-500')
              }`}
            >
              {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </span>
            <span className={`text-xs font-bold leading-snug ${outdoorMode ? 'text-slate-900' : 'text-slate-100'}`}>
              {x('prohibitedConsentLabel')} <span className="text-rose-600">*</span>
            </span>
          </label>
        )}
      </div>

      {legalModal}
    </>
  );
}
