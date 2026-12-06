import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  Minus,
  Package,
  Plus,
  QrCode,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { kioskStateLabel } from '../../utils/kioskStateLabels';
import { kioskText } from '../../utils/kioskMessages';
import type { KioskLanguage } from '../../utils/kioskI18n';
import { getStationById, type StationDetail } from '../../api/stationService';
import { bookingQuote } from '../../utils/bookingQuote';
import apiClient from '../../api/client';
import type { CreateBookingResponse } from '../../api/bookingService';
import ProhibitedItemsNotice from './ProhibitedItemsNotice';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const SIZE_OPTIONS: { code: 'S' | 'M' | 'L'; labelVi: string; labelEn: string; spec: string }[] = [
  { code: 'S', labelVi: 'Nhỏ (S)', labelEn: 'Small (S)', spec: '45 × 45 × 65 cm' },
  { code: 'M', labelVi: 'Vừa (M)', labelEn: 'Medium (M)', spec: '65 × 45 × 65 cm' },
  { code: 'L', labelVi: 'Lớn (L)', labelEn: 'Large (L)', spec: '95 × 55 × 65 cm' },
];

export default function WalkInBooking({
  stationId,
  onReady,
  onCancel,
  onSessionActiveChange,
  lang,
}: {
  lang: KioskLanguage;
  stationId: string;
  onReady: (pin: string) => Promise<void>;
  onCancel: () => void;
  onSessionActiveChange?: (active: boolean) => void;
}) {
  const x = kioskText(lang);
  const [size, setSize] = useState<'S' | 'M' | 'L'>('S');
  const [hours, setHours] = useState(1);
  const [email, setEmail] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [session, setSession] = useState<{
    id: string;
    secret: string;
    expiresAt: string;
    payment: CreateBookingResponse;
  }>();
  const [expired, setExpired] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [ticket, setTicket] = useState<{ accessCode?: string; status: string }>();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [checkingNow, setCheckingNow] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(0);
  const pollingRef = useRef(false);
  const [station, setStation] = useState<StationDetail | null>(null);
  const [readFailed, setReadFailed] = useState(false);

  // Pause Kiosk auto-reset while a QR payment session or confirmed PIN is active
  useEffect(() => {
    onSessionActiveChange?.(Boolean(session && !expired && !cancelled));
    return () => { onSessionActiveChange?.(false); };
  }, [session, expired, cancelled, onSessionActiveChange]);

  useEffect(() => {
    let disposed = false;
    let pending = false;
    const load = async () => {
      if (pending) return;
      pending = true;
      try {
        const start = new Date();
        const detail = await getStationById(
          stationId,
          start.toISOString(),
          new Date(start.getTime() + hours * 3600000).toISOString()
        );
        if (!disposed) {
          setStation(detail);
          setReadFailed(!detail);
        }
      } catch {
        if (!disposed) {
          setStation(null);
          setReadFailed(true);
        }
      } finally {
        pending = false;
      }
    };
    setStation(null);
    void load();
    const timer = window.setInterval(() => void load(), 15000);
    return () => {
      disposed = true;
      clearInterval(timer);
    };
  }, [stationId, hours]);

  const quote = bookingQuote(station?.sizePricing, size, hours);
  const getAvail = (s: 'S' | 'M' | 'L') =>
    station ? (s === 'S' ? station.availableS : s === 'M' ? station.availableM : station.availableL) : 0;
  const available = getAvail(size);

  // Auto-select first available size if current size is full
  useEffect(() => {
    if (!station) return;
    if (getAvail(size) > 0) return;
    const fallback = (['S', 'M', 'L'] as const).find((s) => getAvail(s) > 0);
    if (fallback) setSize(fallback);
  }, [station]);

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_RE.test(trimmedEmail) && !trimmedEmail.toLowerCase().endsWith('@guest.invalid');
  const showEmailError = emailTouched && trimmedEmail.length > 0 && !isEmailValid;

  // Distinguish exact reason why the selected size is unavailable
  const unavailableReason = (() => {
    if (readFailed) return x('networkError');
    if (!station || available > 0) return '';
    const sizeLockers = (station.lockers ?? []).filter(l => l.size === size);
    if (sizeLockers.length === 0) return x('sizeUnavailable');
    const hasOpenDoor = sizeLockers.some(
      l => l.businessStatus === 'AVAILABLE' && l.healthStatus === 'HEALTHY' && l.connectivityStatus === 'ONLINE' && l.doorState === 'OPEN'
    );
    if (hasOpenDoor) return x('doorOpenBlocked').replace('{size}', size);
    const hasOfflineAvailable = sizeLockers.some(
      l => l.businessStatus === 'AVAILABLE' && l.healthStatus === 'HEALTHY' && l.connectivityStatus !== 'ONLINE'
    );
    if (hasOfflineAvailable) return x('deviceOfflineBlocked').replace('{size}', size);
    const hasHealthyAvailable = sizeLockers.some(l => l.businessStatus === 'AVAILABLE' && l.healthStatus === 'HEALTHY');
    if (hasHealthyAvailable) return x('sizeBookedOut').replace('{size}', size);
    const allOccupiedOrReserved = sizeLockers.every(l => l.businessStatus === 'OCCUPIED' || l.businessStatus === 'RESERVED');
    if (allOccupiedOrReserved) return x('sizeBookedOut').replace('{size}', size);
    return x('sizeUnavailable');
  })();

  const checkSessionStatus = async () => {
    if (!session || cancelled || pollingRef.current) return;
    const expiryIso = session.payment?.paymentExpiresAt || session.expiresAt;
    const expiry = Date.parse(/Z|[+-]\d\d:\d\d$/.test(expiryIso) ? expiryIso : `${expiryIso}Z`);
    if (Number.isFinite(expiry) && Date.now() >= expiry) { setExpired(true); return; }
    pollingRef.current = true;
    try {
      const res = await apiClient.post(`/api/kiosk/walk-in/${session.id}/status`, { secret: session.secret });
      setTicket(res.data); setMessage('');
    } catch (error) {
      if ((error as { response?: { status?: number } }).response?.status === 404) { setExpired(true); }
      else setMessage(kioskText(lang)('checking'));
    } finally {
      pollingRef.current = false;
    }
  };

  useEffect(() => {
    if (!session || cancelled || expired) { setHoldSecondsLeft(0); return; }
    const targetIso = session.payment?.paymentExpiresAt || session.expiresAt;
    const targetMs = Date.parse(/Z|[+-]\d\d:\d\d$/.test(targetIso) ? targetIso : `${targetIso}Z`);
    const updateTick = () => {
      if (!Number.isFinite(targetMs)) { setHoldSecondsLeft(0); return; }
      setHoldSecondsLeft(Math.max(0, Math.floor((targetMs - Date.now()) / 1000)));
    };
    updateTick();
    const id = window.setInterval(updateTick, 1000);
    return () => window.clearInterval(id);
  }, [session, cancelled, expired]);

  useEffect(() => {
    if (!session || cancelled || expired) return;
    let disposed = false;
    let stopped = false;
    const poll = async () => {
      if (pollingRef.current || stopped) return;
      const expiryIso = session.payment?.paymentExpiresAt || session.expiresAt;
      const expiry = Date.parse(/Z|[+-]\d\d:\d\d$/.test(expiryIso) ? expiryIso : `${expiryIso}Z`);
      if (Number.isFinite(expiry) && Date.now() >= expiry) {
        stopped = true;
        if (!disposed) setExpired(true);
        return;
      }
      pollingRef.current = true;
      try {
        const res = await apiClient.post(`/api/kiosk/walk-in/${session.id}/status`, { secret: session.secret });
        if (!disposed) {
          setTicket(res.data);
          setMessage('');
        }
      } catch (error) {
        if (!disposed) {
          if ((error as { response?: { status?: number } }).response?.status === 404) {
            stopped = true;
            setExpired(true);
          } else {
            setMessage(kioskText(lang)('checking'));
          }
        }
      } finally {
        pollingRef.current = false;
      }
    };
    void poll();
    const timer = window.setInterval(poll, 5000);
    return () => {
      disposed = true;
      window.clearInterval(timer);
    };
  }, [session, lang, cancelled, expired]);

  const formatHoldTime = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

  const canSubmit = !busy && quote !== null && available > 0 && consentAccepted && isEmailValid;

  return (
    <section className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6 max-w-2xl mx-auto text-slate-900">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-sm shadow-blue-500/30 shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              {x('walkTitle')}
            </h2>
            {station?.name && (
              <p className="text-xs font-medium text-slate-500 mt-0.5">{station.name}</p>
            )}
          </div>
        </div>
        {(!session || expired || cancelled) && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{x('return')}</span>
          </button>
        )}
      </div>

      {message && (
        <div
          role="status"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{message}</span>
        </div>
      )}

      {!session ? (
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setEmailTouched(true);
            if (!canSubmit) return;
            setBusy(true);
            setMessage('');
            try {
              const res = await apiClient.post('/api/kiosk/walk-in', {
                stationId,
                size,
                hours,
                email: trimmedEmail,
              });
              setSession(res.data);
            } catch (error) {
              const data = (error as { response?: { data?: { message?: string; errors?: string[] } } }).response?.data;
              const detail = Array.isArray(data?.errors) && data.errors[0] ? ` (${data.errors[0]})` : '';
              setMessage((data?.message || x('submitError')) + detail);
            } finally {
              setBusy(false);
            }
          }}
        >
          {/* 1. Size Cards */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 block">
              1. {x('size')}
            </label>
            <div className="grid grid-cols-3 gap-3">
              {SIZE_OPTIONS.map((opt) => {
                const availCount = getAvail(opt.code);
                const selected = size === opt.code;
                const priceForSize = bookingQuote(station?.sizePricing, opt.code, 1);
                const isAvail = !readFailed && availCount > 0;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setSize(opt.code)}
                    className={`rounded-2xl border-2 p-3.5 text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50/70 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-blue-300'
                    } ${!isAvail ? 'opacity-65' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1 mb-1.5">
                      <Package
                        className={`w-4 h-4 ${selected ? 'text-blue-600' : 'text-slate-400'}`}
                      />
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isAvail
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}
                      >
                        {isAvail ? `${availCount} trống` : 'Hết'}
                      </span>
                    </div>
                    <div className="font-bold text-sm text-slate-900">
                      {lang === 'VI' ? opt.labelVi : opt.labelEn}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{opt.spec}</div>
                    <div className="text-xs font-extrabold text-blue-600 mt-1.5">
                      {priceForSize !== null ? `${priceForSize.toLocaleString('vi-VN')}đ/h` : '—'}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Duration Selector */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5 block">
              2. {x('hours')} (1–72)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              {[1, 2, 3, 6, 12, 24].map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHours(h)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    hours === h
                      ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/25'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {h}h
                </button>
              ))}
              <div className="ml-auto flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-xl px-2 py-1">
                <button
                  type="button"
                  aria-label="Decrease hours"
                  onClick={() => setHours((h) => Math.max(1, h - 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <input
                  aria-label={x('hours')}
                  type="number"
                  min={1}
                  max={72}
                  value={hours}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    if (!Number.isNaN(v)) setHours(Math.min(72, Math.max(1, v)));
                  }}
                  className="w-12 text-center font-bold text-sm text-slate-900 bg-transparent outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase hours"
                  onClick={() => setHours((h) => Math.min(72, h + 1))}
                  className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* 3. Email Input */}
          <div>
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 block">
              3. {x('email')}
            </label>
            <div
              className={`flex items-center gap-2.5 rounded-2xl border-2 px-3.5 py-2.5 transition-colors bg-white ${
                showEmailError
                  ? 'border-rose-400 bg-rose-50/30'
                  : 'border-slate-200 focus-within:border-blue-600'
              }`}
            >
              <Mail className="w-5 h-5 text-blue-600 shrink-0" />
              <input
                aria-label={x('email')}
                type="email"
                required
                placeholder="example@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setEmailTouched(true)}
                className="w-full bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
              />
            </div>
            {showEmailError ? (
              <p className="text-xs font-semibold text-rose-600 mt-1.5">{x('invalidEmail')}</p>
            ) : (
              <p className="text-xs text-slate-500 mt-1.5">{x('emailHint')}</p>
            )}
          </div>

          {/* Availability warning */}
          {(readFailed || available <= 0) && (
            <div
              role="status"
              className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-800 flex items-center gap-2"
            >
              <Clock className="w-4 h-4 shrink-0 text-amber-600" />
              <span>{unavailableReason}</span>
            </div>
          )}

          {/* Price Summary */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3.5 flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500">{x('quoteLabel')}</div>
              <div className="text-xs text-slate-500 mt-0.5">
                {size} · {hours}h
              </div>
            </div>
            <div className="text-xl font-extrabold text-blue-600">
              {quote === null ? '—' : `${quote.toLocaleString('vi-VN')} VNĐ`}
            </div>
          </div>

          <ProhibitedItemsNotice
            lang={lang}
            mode="consent"
            checked={consentAccepted}
            onChange={setConsentAccepted}
            outdoorMode={true}
          />

          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:text-slate-500 text-white font-bold text-base shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <QrCode className="w-5 h-5" />
            <span>{busy ? '...' : x('create')}</span>
          </button>
        </form>
      ) : cancelled ? (
        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-center space-y-2">
          <p role="status" className="text-base font-bold text-slate-800">
            {x('cancelled')}
          </p>
        </div>
      ) : expired ? (
        <div className="rounded-2xl bg-rose-50 border border-rose-200 p-6 text-center space-y-2">
          <p role="alert" className="text-base font-bold text-rose-700">
            {x('sessionExpired')}
          </p>
        </div>
      ) : ticket?.status === 'CONFIRMED' && !/^\d{8}$/.test(ticket.accessCode || '') ? (
        <p role="alert" className="rounded-xl bg-rose-50 border border-rose-200 p-4 text-sm font-semibold text-rose-700">
          {x('paidMissingPin')}
        </p>
      ) : ticket?.status === 'CONFIRMED' && ticket.accessCode ? (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-emerald-950">{x('paid')}</h3>
            <p className="text-xs text-emerald-800 mt-1">{x('savePin')}</p>
          </div>
          <div className="bg-white border-2 border-dashed border-emerald-400 rounded-2xl py-4 px-6 inline-block">
            <p className="text-3xl sm:text-4xl font-mono font-extrabold tracking-widest text-slate-900">
              {ticket.accessCode.slice(0, 4)} {ticket.accessCode.slice(4)}
            </p>
          </div>
          <p className="text-xs font-medium text-amber-800">{x('walkInPinReminder')}</p>
          <button
            type="button"
            className="w-full py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-base shadow-md cursor-pointer flex items-center justify-center gap-2"
            disabled={busy}
            onClick={async () => {
              if (busy) return;
              setBusy(true);
              try {
                await onReady(ticket.accessCode!);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Sparkles className="w-5 h-5" />
            <span>{x('ready')}</span>
          </button>
        </div>
      ) : ticket && !['PENDING_PAYMENT', 'PENDING_CONFIRM'].includes(ticket.status) ? (
        <p className="text-sm font-semibold text-slate-700 text-center py-4">
          {x('status')}: {kioskStateLabel(lang, ticket.status)}
        </p>
      ) : (
        <div className="rounded-2xl bg-blue-50/60 border border-blue-200 p-6 text-center space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600 border-b border-blue-200/70 pb-3">
            <span>
              {x('order')} <span className="font-mono text-slate-900">{session.payment.bookingCode}</span>
            </span>
            <div className="flex items-center gap-2">
              {holdSecondsLeft > 0 && (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 font-mono text-xs font-bold">
                  {x('paymentCountdown').replace('{time}', formatHoldTime(holdSecondsLeft))}
                </span>
              )}
              <span className="text-base font-extrabold text-blue-700">
                {session.payment.amount.toLocaleString('vi-VN')} VNĐ
              </span>
            </div>
          </div>
          <p className="text-xs font-medium text-slate-600">{x('scanPay')}</p>
          <div className="bg-white p-4 rounded-2xl border border-slate-200 inline-block shadow-xs">
            {session.payment.qrCode ? (
              <QRCodeSVG value={session.payment.qrCode} size={220} level="M" />
            ) : (
              <p className="text-xs text-rose-600 font-semibold">{x('noQr')}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
              <span>
                {x('status')}: {kioskStateLabel(lang, ticket?.status || 'PENDING_PAYMENT')}
              </span>
            </div>
            <button
              type="button"
              disabled={checkingNow || busy}
              onClick={async () => {
                setCheckingNow(true);
                try { await checkSessionStatus(); } finally { setCheckingNow(false); }
              }}
              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
            >
              {checkingNow ? x('sending') : x('checkPaymentNow')}
            </button>
          </div>
        </div>
      )}

      {session && !expired && !cancelled && (!ticket || ticket.status === 'PENDING_PAYMENT') && (
        <button
          type="button"
          disabled={busy}
          className="w-full py-2.5 text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
          onClick={async () => {
            if (busy) return;
            setBusy(true);
            try {
              await apiClient.post(`/api/kiosk/walk-in/${session.id}/cancel`, { secret: session.secret });
              setCancelled(true);
              setMessage('');
            } catch {
              setMessage(x('submitError'));
            } finally {
              setBusy(false);
            }
          }}
        >
          {x('cancelUnpaid')}
        </button>
      )}
    </section>
  );
}
