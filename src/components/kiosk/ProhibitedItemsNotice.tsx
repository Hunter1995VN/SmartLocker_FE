import { useState } from 'react';
import { Flame, ShieldAlert, Ban, Droplets, Check, Info, X } from 'lucide-react';
import type { KioskLanguage } from '../../utils/kioskI18n';
import { kioskText } from '../../utils/kioskMessages';

interface ProhibitedItemsNoticeProps {
  lang: KioskLanguage;
  mode: 'consent' | 'reminder';
  checked?: boolean;
  onChange?: (next: boolean) => void;
  outdoorMode?: boolean;
  highlightError?: boolean;
}

export default function ProhibitedItemsNotice({
  lang,
  mode,
  checked = false,
  onChange,
  outdoorMode = true,
  highlightError = false,
}: ProhibitedItemsNoticeProps) {
  const x = kioskText(lang);
  const [showDetails, setShowDetails] = useState(false);

  const items = [
    { Icon: Flame, label: x('prohibitedFire'), tone: 'text-orange-600 bg-orange-500/10 border-orange-500/30' },
    { Icon: ShieldAlert, label: x('prohibitedWeapon'), tone: 'text-rose-600 bg-rose-500/10 border-rose-500/30' },
    { Icon: Ban, label: x('prohibitedIllegal'), tone: 'text-red-600 bg-red-500/10 border-red-500/30' },
    { Icon: Droplets, label: x('prohibitedPerishable'), tone: 'text-amber-700 bg-amber-500/10 border-amber-500/30' },
  ];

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
            onClick={() => setShowDetails(true)}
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

        {/* Mandatory Consent Checkbox (Mode: consent) */}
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

      {/* Prohibited Items Details Modal */}
      {showDetails && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowDetails(false);
          }}
        >
          <div className={`w-full max-w-md rounded-2xl border p-6 space-y-4 shadow-2xl ${
            outdoorMode ? 'bg-white border-slate-200 text-slate-900' : 'bg-[#141b27] border-slate-700 text-white'
          }`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-amber-500" />
                <h3 className="text-base font-extrabold">{x('prohibitedNoticeTitle')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDetails(false)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                  outdoorMode ? 'hover:bg-slate-100 text-slate-500' : 'hover:bg-slate-800 text-slate-400'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {items.map(({ Icon, label, tone }, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-xl border flex items-center gap-3 ${
                    outdoorMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-900 border-slate-800'
                  }`}
                >
                  <span className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${tone}`}>
                    <Icon className="w-4 h-4" />
                  </span>
                  <span className="text-xs font-bold">{label}</span>
                </div>
              ))}
            </div>

            <p className={`text-xs leading-relaxed ${outdoorMode ? 'text-slate-600' : 'text-slate-300'}`}>
              {x('prohibitedModalDesc')}
            </p>

            <button
              type="button"
              onClick={() => setShowDetails(false)}
              className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </>
  );
}
