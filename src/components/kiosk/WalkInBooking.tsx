import { kioskStateLabel } from '../../utils/kioskStateLabels';
import { kioskText } from '../../utils/kioskMessages';
import type { KioskLanguage } from '../../utils/kioskI18n';
import { useEffect, useRef, useState } from 'react';
import { getStationById, type StationDetail } from '../../api/stationService';
import { bookingQuote } from '../../utils/bookingQuote';
import { QRCodeSVG } from 'qrcode.react';
import apiClient from '../../api/client';
import type { CreateBookingResponse } from '../../api/bookingService';
import ProhibitedItemsNotice from './ProhibitedItemsNotice';

export default function WalkInBooking({ stationId, onReady, onCancel, onSessionActiveChange, lang }: {
  lang: KioskLanguage; stationId: string; onReady: (pin: string) => Promise<void>; onCancel: () => void; onSessionActiveChange?: (active: boolean) => void;
}) {
  const x = kioskText(lang);
  const [size, setSize] = useState('S'); const [hours, setHours] = useState(1); const [phone, setPhone] = useState('');
  const [session, setSession] = useState<{ id: string; secret: string; expiresAt: string; payment: CreateBookingResponse }>();
  const [expired, setExpired] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [ticket, setTicket] = useState<{ accessCode?: string; status: string }>();
  const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const [checkingNow, setCheckingNow] = useState(false);
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [holdSecondsLeft, setHoldSecondsLeft] = useState<number>(0);
  const pollingRef = useRef(false);
  const [station,setStation]=useState<StationDetail | null>(null);
  const [readFailed,setReadFailed]=useState(false);

  // Tạm dừng reset tự động ở Kiosk khi khách đang giữ phiên thanh toán QR hoặc đang xem PIN đã thanh toán
  useEffect(() => {
    onSessionActiveChange?.(Boolean(session && !expired && !cancelled));
    return () => { onSessionActiveChange?.(false); };
  }, [session, expired, cancelled, onSessionActiveChange]);

  useEffect(()=>{
    let disposed=false; let pending=false;
    const load=async()=>{if(pending)return;pending=true;try{
      const start=new Date();const detail=await getStationById(stationId,start.toISOString(),new Date(start.getTime()+hours*3600000).toISOString());
      if(!disposed){setStation(detail);setReadFailed(!detail);}
    }catch{if(!disposed){setStation(null);setReadFailed(true);}}finally{pending=false;}};
    setStation(null); void load();const timer=window.setInterval(()=>void load(),15000);
    return ()=>{disposed=true;clearInterval(timer);};
  },[stationId,hours]);
  const quote=bookingQuote(station?.sizePricing,size,hours);
  const available=station ? (size==='S'?station.availableS:size==='M'?station.availableM:station.availableL) : 0;

  // Phân biệt rõ nguyên nhân khi ngăn cỡ đã chọn chưa thể đặt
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
      if (Number.isFinite(expiry) && Date.now() >= expiry) { stopped = true; if (!disposed) setExpired(true); return; }
      pollingRef.current = true;
      try {
        const res = await apiClient.post(`/api/kiosk/walk-in/${session.id}/status`, { secret: session.secret });
        if (!disposed) {
          setTicket(res.data); setMessage('');
        }
      } catch (error) {
        if (!disposed) {
          if ((error as { response?: { status?: number } }).response?.status === 404) { stopped = true; setExpired(true); }
          else setMessage(kioskText(lang)('checking'));
        }
      }
      finally { pollingRef.current = false; }
    };
    void poll(); const timer = window.setInterval(poll, 5000);
    return () => { disposed = true; window.clearInterval(timer); };
  }, [session, lang, cancelled, expired]);
  const formatHoldTime = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  return <section className="bg-white rounded-2xl p-8 space-y-5 max-w-2xl mx-auto">
    <h2 className="text-2xl font-bold">{x('walkTitle')}</h2>
    {message && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-amber-900">{message}</p>}
    {!session ? <form className="space-y-4" onSubmit={async e => {
      e.preventDefault(); if (busy || quote===null || available<=0 || !consentAccepted) return; setBusy(true); setMessage('');
      try { setSession((await apiClient.post('/api/kiosk/walk-in', { stationId, size, hours, phone })).data); }
      catch (error) {
        const data = (error as { response?: { data?: { message?: string; errors?: string[] } } }).response?.data;
        const detail = Array.isArray(data?.errors) && data.errors[0] ? ` (${data.errors[0]})` : '';
        setMessage((data?.message || x('submitError')) + detail);
      }
      finally { setBusy(false); }
    }}>
      <label className="block">{x('size')} <select value={size} onChange={e => setSize(e.target.value)} className="border p-3">{['S','M','L'].map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="block">{x('hours')} <input className="border p-3" type="number" min={1} max={72} value={hours} onChange={e => setHours(Number(e.target.value))} /></label>
      <label className="block">{x('phone')}<input className="border p-3 block w-full" required minLength={8} maxLength={20} value={phone} onChange={e => setPhone(e.target.value)} /></label>
      <p>{x('quoteLabel')}: {quote===null?'—':quote.toLocaleString('vi-VN')+' VND'}</p>
      {(readFailed || available<=0) && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm font-semibold text-amber-900">{unavailableReason}</p>}
      <ProhibitedItemsNotice lang={lang} mode="consent" checked={consentAccepted} onChange={setConsentAccepted} outdoorMode={true} />
      <button className="bg-blue-700 text-white p-4 rounded-xl disabled:opacity-50 cursor-pointer" disabled={busy || quote===null || available<=0 || !consentAccepted}>{x('create')}</button>
    </form> : cancelled ? <p role="status">{x('cancelled')}</p>
    : expired ? <p role="alert">{x('sessionExpired')}</p>
    : ticket?.status === 'CONFIRMED' && !/^\d{8}$/.test(ticket.accessCode || '') ? <p role="alert">{x('paidMissingPin')}</p>
    : ticket?.status === 'CONFIRMED' && ticket.accessCode ? <div className="space-y-4">
      <h3 className="font-bold text-emerald-700 text-lg">{x('paid')}</h3><p>{x('savePin')}</p>
      <p className="text-4xl font-mono font-extrabold tracking-widest rounded-xl bg-blue-50 border border-blue-200 p-4 text-center text-slate-900">{ticket.accessCode.slice(0,4)} {ticket.accessCode.slice(4)}</p>
      <p className="text-sm font-medium text-amber-800">{x('walkInPinReminder')}</p>
      <button className="w-full bg-blue-700 hover:bg-blue-600 text-white font-bold p-4 rounded-xl cursor-pointer" disabled={busy} onClick={async () => {if(busy)return;setBusy(true);try{await onReady(ticket.accessCode!);}finally{setBusy(false);}}}>{x('ready')}</button>
    </div> : ticket && !['PENDING_PAYMENT','PENDING_CONFIRM'].includes(ticket.status) ? <p>{x('status')}: {kioskStateLabel(lang,ticket.status)}</p>
    : <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold">{x('order')} {session.payment.bookingCode} · {session.payment.amount.toLocaleString('vi-VN')} VND</p>
        {holdSecondsLeft > 0 && (
          <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-900 font-mono text-xs font-bold">
            {x('paymentCountdown').replace('{time}', formatHoldTime(holdSecondsLeft))}
          </span>
        )}
      </div>
      <p>{x('scanPay')}</p>
      {session.payment.qrCode ? <QRCodeSVG value={session.payment.qrCode} size={240} /> : <p>{x('noQr')}</p>}
      <p>{x('status')}: {kioskStateLabel(lang,ticket?.status || 'PENDING_PAYMENT')}</p>
      <button
        type="button"
        disabled={checkingNow || busy}
        onClick={async () => {
          setCheckingNow(true);
          try { await checkSessionStatus(); } finally { setCheckingNow(false); }
        }}
        className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold disabled:opacity-50 cursor-pointer"
      >
        {checkingNow ? x('sending') : x('checkPaymentNow')}
      </button>
    </div>}
    {session && !expired && !cancelled && (!ticket || ticket.status === 'PENDING_PAYMENT') && <button disabled={busy} className="block text-red-700 underline" onClick={async () => {
      if (busy) return; setBusy(true);
      try { await apiClient.post(`/api/kiosk/walk-in/${session.id}/cancel`, { secret: session.secret }); setCancelled(true); setMessage(''); }
      catch { setMessage(x('submitError')); }
      finally { setBusy(false); }
    }}>{x('cancelUnpaid')}</button>}
    {(!session || expired || cancelled) && <button className="underline" onClick={onCancel}>{x('return')}</button>}
  </section>;
}
