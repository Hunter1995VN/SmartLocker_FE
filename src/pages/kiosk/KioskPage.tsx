import { useState, useEffect, useRef } from 'react';
import KioskQrScanner from '../../components/kiosk/KioskQrScanner';
import { readTicketQrHint } from '../../utils/kioskTicketQr';
import { kioskApi } from '../../api/kioskService';
import type { KioskStationStatus } from '../../api/kioskService';
import { kioskSignalR } from '../../services/kioskSignalR';
import WalkInBooking from '../../components/kiosk/WalkInBooking';
import SensorPhotoConfirmation from '../../components/kiosk/SensorPhotoConfirmation';
import KioskLockerStatus from '../../components/kiosk/KioskLockerStatus';
import ProhibitedItemsNotice from '../../components/kiosk/ProhibitedItemsNotice';
import KioskTempOpenPanel from '../../components/kiosk/KioskTempOpenPanel';
import { TempOpenIcon3D } from '../../components/kiosk/TempOpenIcon3D';
import { tempOpenText } from '../../utils/kioskTempOpenMessages';
import { DOOR_ALERT_STAFF_AFTER_SEC, doorAlertState, doorAlertText, formatCountdown } from '../../utils/kioskDoorAlert';
import { sounds } from '../../utils/soundEffects';
import { CONTACT } from '../../utils/contact';
import { QRCodeSVG } from 'qrcode.react';
import type { CreateBookingResponse } from '../../api/bookingService';
import { kioskText, kioskLocales } from '../../utils/kioskMessages';
import { speakKiosk, stopKioskSpeech } from '../../utils/kioskSpeech';
import {
  SmartLockerLogo3D,
  CheckInIcon3D,
  CheckOutIcon3D,
  SunlightDayIcon,
  NightMoonIcon
} from '../../components/kiosk/KioskIcons';
import {
  SUPPORTED_LANGUAGES,
  I18N_DICTIONARY,
  type KioskLanguage
} from '../../utils/kioskI18n';

type KioskStep = 'WELCOME' | 'IDLE' | 'SAFETY_CONSENT' | 'AUTH' | 'LOCKER_ACTIVE' | 'OVERDUE' | 'SUCCESS' | 'REVIEW_PENDING' | 'WALK_IN' | 'TEMP_OPEN_ACTIVE';
// TEMP_OPEN: mở tạm giữa chừng (lấy / bỏ thêm đồ, đơn vẫn tiếp tục)
type OperationMode = 'CHECK_IN' | 'CHECK_OUT' | 'TEMP_OPEN';

// Màu cho 3 ô chức năng ở màn hình chính kiosk
const MODE_TONES = {
  sky: {
    card: ['bg-white border-slate-200 hover:border-sky-500 shadow-md hover:shadow-xl focus-visible:ring-sky-400/60', 'bg-[#141b27] border-slate-800 hover:border-sky-500 focus-visible:ring-sky-400/40'],
    bar: 'bg-sky-500/70', iconBg: 'bg-sky-500/10', hoverText: 'group-hover:text-sky-600',
  },
  emerald: {
    card: ['bg-white border-slate-200 hover:border-emerald-500 shadow-md hover:shadow-xl focus-visible:ring-emerald-400/60', 'bg-[#141b27] border-slate-800 hover:border-emerald-500 focus-visible:ring-emerald-400/40'],
    bar: 'bg-emerald-500/70', iconBg: 'bg-emerald-500/10', hoverText: 'group-hover:text-emerald-600',
  },
  amber: {
    card: ['bg-white border-slate-200 hover:border-amber-500 shadow-md hover:shadow-xl focus-visible:ring-amber-400/60', 'bg-[#141b27] border-slate-800 hover:border-amber-500 focus-visible:ring-amber-400/40'],
    bar: 'bg-amber-500/70', iconBg: 'bg-amber-500/10', hoverText: 'group-hover:text-amber-600',
  },
} as const;
type AuthMethod = 'QR' | 'ACCESS_CODE';

export default function KioskPage() {
  // Step flow: Starts with WELCOME (Language Select)
  const [step, setStep] = useState<KioskStep>('WELCOME');
  const [opMode, setOpMode] = useState<OperationMode>('CHECK_IN');
  const [authMethod, setAuthMethod] = useState<AuthMethod>('QR');
  const [accessCode, setAccessCode] = useState<string>('');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  // UC-T23: true khi thiết bị chưa có giọng đọc cho ngôn ngữ đang chọn
  const [voiceUnavailable, setVoiceUnavailable] = useState<boolean>(false);
  const [walkInPin, setWalkInPin] = useState('');
  const [lang, setLang] = useState<KioskLanguage>('VI');
  const x = kioskText(lang);
  const tx = tempOpenText(lang);
  const [tempOpen, setTempOpen] = useState<{ usedCount: number; maxCount: number; endAt: string }>();
  const [unclosedAlertLocker, setUnclosedAlertLocker] = useState<{ lockerId: string; lockerCode: string } | null>(null);

  // Outdoor Sunlight Anti-Glare Mode (default true for outdoor tablet kiosk)
  const [outdoorMode, setOutdoorMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('kiosk_outdoor_mode');
    return saved !== null ? saved === 'true' : true;
  });

  // Station status
  const [stationId, setStationId] = useState<string>(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const qStation = urlParams.get('stationId');
    if (qStation) return qStation;
    const saved = localStorage.getItem('kiosk_station_id');
    return saved || '';
  });
  const [stationStatus, setStationStatus] = useState<KioskStationStatus | null>(null);
  const [allStations, setAllStations] = useState<Array<{ id: string; name: string; address: string }>>([]);

  // Active locker interaction
  const [activeBookingCode, setActiveBookingCode] = useState<string>('');
  const [activeBookingId, setActiveBookingId] = useState<string>('');
  const [activeLockerId, setActiveLockerId] = useState<string>('');
  const [activeLockerCode, setActiveLockerCode] = useState<string>('');
  const [activeLockerSize, setActiveLockerSize] = useState<string>('');
  const [activeDoorState, setActiveDoorState] = useState<string>('UNKNOWN');
  const [overdueFee, setOverdueFee] = useState<number>(0);
  const [overduePayment, setOverduePayment] = useState<CreateBookingResponse>();

  const sessionTokenRef = useRef<string | undefined>(undefined);
  const credentialRef = useRef<{ credentialType: 'QR' | 'ACCESS_CODE'; payload: string }>({ credentialType: 'QR', payload: '' });
  const observedOpenRef = useRef(false);
  const accessGrantedRef = useRef(false);
  const submittingRef = useRef(false);
  const operationStartedRef = useRef(0);
  const doorOpenedAtRef = useRef(0);
  const activeLockerIdRef = useRef<string>('');
  const activeLockerCodeRef = useRef<string>('');
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const unclosedAlertRef = useRef<{ lockerId: string; lockerCode: string } | null>(unclosedAlertLocker);
  const openSinceByLockerRef = useRef<Map<string, number>>(new Map());
  useEffect(() => {
    activeLockerIdRef.current = activeLockerId;
    activeLockerCodeRef.current = activeLockerCode;
  }, [activeLockerId, activeLockerCode]);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);
  useEffect(() => {
    unclosedAlertRef.current = unclosedAlertLocker;
  }, [unclosedAlertLocker]);

  // Status & error
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  // UC-T13: Offline Retreival State (HMAC-SHA256 Token)
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(false);

  // UC-C27: Sensor anomaly modal
  const [showSensorModal, setShowSensorModal] = useState<boolean>(false);
  const [showHelpModal, setShowHelpModal] = useState<boolean>(false);
  const [doorTimerSeconds, setDoorTimerSeconds] = useState<number>(0);

  // Prohibited items consent for CHECK_IN
  const [depositConsentAccepted, setDepositConsentAccepted] = useState<boolean>(false);

  // Success auto-return countdown timer
  const [successCountdown, setSuccessCountdown] = useState<number>(6);

  // Inactivity auto-reset timer (75s) for public kiosk safety
  const INACTIVITY_TIMEOUT_SEC = 75;
  const lastActivityRef = useRef<number>(Date.now());
  const [inactivitySecondsLeft, setInactivitySecondsLeft] = useState<number>(INACTIVITY_TIMEOUT_SEC);
  const [walkInSessionActive, setWalkInSessionActive] = useState<boolean>(false);

  // Real-time clock
  const [currentTime, setCurrentTime] = useState<string>('');

  const t = I18N_DICTIONARY[lang] || I18N_DICTIONARY.VI;

  // UC-T23: đọc hướng dẫn của bước hiện tại bằng ngôn ngữ đang chọn (cùng nút bật/tắt âm thanh).
  // Chrome nạp danh sách giọng muộn nên nghe thêm "voiceschanged"; chỉ đọc một lần cho mỗi bước.
  useEffect(() => {
    if (!soundEnabled || step === 'WELCOME') {
      stopKioskSpeech();
      setVoiceUnavailable(false);
      return;
    }
    const dictionary = I18N_DICTIONARY[lang] || I18N_DICTIONARY.VI;
    const message = step === 'IDLE' ? dictionary.welcomeSubtitle
      : step === 'AUTH' ? `${dictionary.scanQr}. ${dictionary.enterPin}`
      : step === 'LOCKER_ACTIVE' ? (activeDoorState === 'OPEN' ? dictionary.doorCloseInstruction : kioskText(lang)('waitingDoor'))
      : step === 'SUCCESS' ? (opMode === 'CHECK_IN' ? dictionary.successDepositDesc : dictionary.successRetrieveDesc)
      : step === 'OVERDUE' ? dictionary.overdueSubtitle : '';
    if (!message) { stopKioskSpeech(); setVoiceUnavailable(false); return; }
    let spoken = false;
    const speak = () => {
      if (spoken) return;
      spoken = speakKiosk(message, lang);
      setVoiceUnavailable(!spoken);
    };
    speak();
    const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
    synth?.addEventListener('voiceschanged', speak);
    return () => {
      synth?.removeEventListener('voiceschanged', speak);
      stopKioskSpeech();
    };
  }, [step, lang, soundEnabled, activeDoorState, opMode]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString(kioskLocales[lang], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, [lang]);

  // Fetch stations on mount
  useEffect(() => {
    kioskApi.getStations().then((res: any) => {
      let list: Array<{ id: string; name: string; address: string }> = [];
      if (Array.isArray(res?.data)) {
        list = res.data;
      } else if (res?.data && 'items' in res.data && Array.isArray(res.data.items)) {
        list = res.data.items;
      } else if (Array.isArray(res)) {
        list = res;
      }
      if (list.length > 0) {
        setAllStations(list);
        if (!stationId || !list.some(s => s.id === stationId)) {

          const selected = list[0].id;
          setStationId(selected);
          localStorage.setItem('kiosk_station_id', selected);
        }
      }
    }).catch((err) => {
      console.warn('Cannot load station data:', err);
      setAllStations([]);
      setStationStatus(null);
      setErrorMessage(kioskText(lang)('networkError'));
    });
  }, []);

  // Fetch station status & connect SignalR when stationId changes
  useEffect(() => {
    if (!stationId) return;

    let cancelled = false;
    setStationStatus(null);
    const refreshStatus = async () => {
      try {
        const res = await kioskApi.getStationStatus(stationId);
        if (!cancelled) setStationStatus(res.success ? res.data : null);
      } catch { if (!cancelled) setStationStatus(null); }
    };
    void refreshStatus();
    const statusTimer = setInterval(refreshStatus, 5000);

    // Connect SignalR
    kioskSignalR.connect(
      stationId,
      (event) => {
        if (event.stationId === stationId) void refreshStatus();
        const curUnclosed = unclosedAlertRef.current;
        if (curUnclosed && event.stationId === stationId && event.lockerId === curUnclosed.lockerId && event.doorState === 'CLOSED') {
          setUnclosedAlertLocker(null);
        }
        const curId = activeLockerIdRef.current || activeLockerId;
        const occurredAt = Date.parse(event.occurredAt);
        // Allow up to 60s clock skew between ESP32 NTP and kiosk browser clock.
        if (!accessGrantedRef.current || !operationStartedRef.current || !Number.isFinite(occurredAt)
          || occurredAt < operationStartedRef.current - 60_000 || event.stationId !== stationId) return;
        if (curId && event.lockerId === curId) {
          setActiveDoorState(event.doorState);
          if (event.doorState === 'OPEN') observedOpenRef.current = true;
          if (event.doorState === 'CLOSED' && observedOpenRef.current) {
            // Only the authenticated operation-status result confirms booking completion.
          } else {
            if (soundEnabledRef.current) sounds.playDoorOpenChime();
          }
        }
      },
      () => { /* Command acknowledgement is not proof that the door opened. */ },
      () => { void kioskApi.getStationStatus(stationId).then(res => { if (res.success) setStationStatus(res.data); }).catch(() => setStationStatus(null)); }
    );

    return () => {
      cancelled = true;
      clearInterval(statusTimer);
      kioskSignalR.disconnect();
    };
  }, [stationId]);

  // Door timer for active locker
  useEffect(() => {
    let interval: any = null;
    if (step === 'LOCKER_ACTIVE') {
      interval = setInterval(() => {
        setDoorTimerSeconds(Math.max(0, Math.floor((Date.now() - operationStartedRef.current) / 1000)));
      }, 1000);
    } else {
      setDoorTimerSeconds(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [step, activeDoorState]);

  // Ghi lại thời điểm cửa bắt đầu mở để nhắc khách đóng cửa (báo nhân viên sau 5 phút ở backend).
  useEffect(() => {
    if (activeDoorState === 'OPEN') {
      if (!doorOpenedAtRef.current) doorOpenedAtRef.current = Date.now();
    } else {
      doorOpenedAtRef.current = 0;
    }
  }, [activeDoorState]);

  const doorOpenSeconds = step === 'LOCKER_ACTIVE' && doorOpenedAtRef.current
    ? Math.floor((Date.now() - doorOpenedAtRef.current) / 1000) : 0;
  const doorAlert = doorAlertState(opMode, step === 'LOCKER_ACTIVE' ? activeDoorState : 'UNKNOWN', doorOpenSeconds);
  const dx = doorAlertText(lang);

  // Tiếng tít tít báo động khi cửa mở quá lâu.
  useEffect(() => {
    if (step === 'LOCKER_ACTIVE' && soundEnabled && doorAlert.level !== 'none' && doorAlert.beep) sounds.playDoorAlarm();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doorTimerSeconds]);

  // Theo dõi mọi ngăn tủ tại trạm: nếu mở quá 30s (kể cả khi BE đã tự hoàn tất đơn hoặc khách rời màn hình),
  // tiếp tục bật cảnh báo + còi kêu cho đến khi nhân viên hoặc khách hàng đóng cửa hẳn.
  useEffect(() => {
    const lockers = stationStatus?.lockers ?? [];
    const now = Date.now();
    const openTracker = openSinceByLockerRef.current;
    const activeIds = new Set<string>();
    let overdueLocker: { lockerId: string; lockerCode: string } | null = null;

    for (const locker of lockers) {
      activeIds.add(locker.lockerId);
      const ignoredForMaintenance = locker.businessStatus === 'MAINTENANCE' || locker.businessStatus === 'DISABLED';
      if (locker.doorState === 'OPEN' && !ignoredForMaintenance) {
        if (!openTracker.has(locker.lockerId)) openTracker.set(locker.lockerId, now);
        const openMs = now - (openTracker.get(locker.lockerId) ?? now);
        if (!overdueLocker && (locker.businessStatus === 'BLOCKED' || openMs >= DOOR_ALERT_STAFF_AFTER_SEC * 1000)) {
          overdueLocker = { lockerId: locker.lockerId, lockerCode: locker.lockerCode };
        }
      } else {
        openTracker.delete(locker.lockerId);
      }
    }
    for (const trackedId of Array.from(openTracker.keys())) {
      if (!activeIds.has(trackedId)) openTracker.delete(trackedId);
    }

    if (unclosedAlertLocker) {
      const matched = lockers.find(l => l.lockerId === unclosedAlertLocker.lockerId);
      if (matched && matched.doorState === 'CLOSED') {
        setUnclosedAlertLocker(overdueLocker);
      }
    } else if (overdueLocker) {
      setUnclosedAlertLocker(overdueLocker);
    }
  }, [stationStatus, unclosedAlertLocker]);

  useEffect(() => {
    if (!unclosedAlertLocker || step === 'LOCKER_ACTIVE' || step === 'TEMP_OPEN_ACTIVE' || !soundEnabled) return;
    sounds.playDoorAlarm();
    const timer = window.setInterval(() => sounds.playDoorAlarm(), 1000);
    return () => window.clearInterval(timer);
  }, [unclosedAlertLocker, step, soundEnabled]);

  // Countdown timer when on SUCCESS screen -> resets to WELCOME (Language Selection)
  useEffect(() => {
    let timer: any = null;
    if (step === 'SUCCESS') {
      setSuccessCountdown(6);
      timer = setInterval(() => {
        setSuccessCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            handleReturnToWelcome();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [step]);

  // Handle Keypad
  const handleKeypadPress = (val: string) => {
    if (soundEnabled) sounds.playKeypadTap();
    if (val === 'CLEAR') {
      setAccessCode('');
    } else if (val === 'BACK') {
      setAccessCode((prev) => prev.slice(0, -1));
    } else {
      if (accessCode.length < 8) {
        setAccessCode((prev) => prev + val);
      }
    }
  };

  // Toggle Outdoor Sunlight Mode
  const handleToggleOutdoorMode = () => {
    if (soundEnabled) sounds.playKeypadTap();
    const next = !outdoorMode;
    setOutdoorMode(next);
    localStorage.setItem('kiosk_outdoor_mode', String(next));
  };

  // Handle Language Selection from Welcome Screen
  const handleSelectLanguage = (selected: KioskLanguage) => {
    if (soundEnabled) sounds.playUnlockSuccess();
    setLang(selected);
    setStep('IDLE');
  };

  // Inactivity auto-reset for public kiosk screens (paused while a Walk-in QR/PIN session is live)
  useEffect(() => {
    const resetSteps: KioskStep[] = ['IDLE', 'SAFETY_CONSENT', 'AUTH', 'OVERDUE', 'WALK_IN'];
    if (!resetSteps.includes(step) || (step === 'WALK_IN' && walkInSessionActive)) {
      setInactivitySecondsLeft(INACTIVITY_TIMEOUT_SEC);
      return;
    }

    lastActivityRef.current = Date.now();
    setInactivitySecondsLeft(INACTIVITY_TIMEOUT_SEC);

    const markActive = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('pointerdown', markActive);
    window.addEventListener('keydown', markActive);

    const timer = window.setInterval(() => {
      const elapsedSec = Math.floor((Date.now() - lastActivityRef.current) / 1000);
      const remaining = Math.max(0, INACTIVITY_TIMEOUT_SEC - elapsedSec);
      setInactivitySecondsLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(timer);
        handleReturnToWelcome();
      }
    }, 1000);

    return () => {
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('keydown', markActive);
      window.clearInterval(timer);
    };
  }, [step, walkInSessionActive]);

  // Return to Welcome (Language Select) after completing transaction
  const handleReturnToWelcome = () => {
    if (activeDoorState === 'OPEN' && activeLockerIdRef.current) {
      setUnclosedAlertLocker({
        lockerId: activeLockerIdRef.current,
        lockerCode: activeLockerCodeRef.current || activeLockerCode,
      });
    }
    accessGrantedRef.current = false;
    setOverduePayment(undefined);
    sessionTokenRef.current = undefined;
    credentialRef.current = { credentialType: 'QR', payload: '' };
    operationStartedRef.current = 0;
    observedOpenRef.current = false;
    activeLockerIdRef.current = '';
    activeLockerCodeRef.current = '';
    setWalkInPin('');
    setWalkInSessionActive(false);
    setDepositConsentAccepted(false);
    setLang('VI');
    setStep('WELCOME');
    setAccessCode('');
    setErrorMessage('');
    setShowSensorModal(false);
    setShowHelpModal(false);
    setOverdueFee(0);
    setActiveDoorState('UNKNOWN');
    setActiveLockerSize('');
    setActiveBookingCode('');
    setActiveBookingId('');
    setActiveLockerId('');
    setActiveLockerCode('');
    setTempOpen(undefined);
  };

  // Process QR or PIN
  const handleProcessCredential = async (
    type: 'QR' | 'ACCESS_CODE',
    rawValue: string,
    consentConfirmedFromWalkIn = false
  ) => {
    if (submittingRef.current) return;
    if (opMode === 'CHECK_IN' && !depositConsentAccepted && !consentConfirmedFromWalkIn) {
      setErrorMessage(x('prohibitedConsentRequired'));
      if (soundEnabled) sounds.playWarningAlert();
      return;
    }
    submittingRef.current = true;
    accessGrantedRef.current = false;
    if (credentialRef.current.credentialType !== type || credentialRef.current.payload !== rawValue) {
      sessionTokenRef.current = undefined;
      setOverduePayment(undefined);
    }
    observedOpenRef.current = false;
    operationStartedRef.current = Date.now();
    credentialRef.current = { credentialType: type, payload: rawValue };
    const targetStationId = stationId;
    // The discovery list loads independently. It is not an authorization source;
    // the kiosk API verifies the exact station, booking and live device mapping.
    if (!targetStationId) {
      submittingRef.current = false;
      setErrorMessage(x('networkError'));
      return;
    }
    // Explain the most common rejections precisely; the API remains the only authority.
    const qrHint = type === 'QR' ? readTicketQrHint(rawValue) : null;
    if (qrHint?.stationId && qrHint.stationId !== targetStationId.toLowerCase()) {
      submittingRef.current = false;
      const stationName = allStations.find(s => s.id.toLowerCase() === qrHint.stationId)?.name || x('otherStation');
      setErrorMessage(x('qrWrongStation').replace('{station}', stationName));
      if (soundEnabled) sounds.playWarningAlert();
      return;
    }
    const rejection = (serverMessage?: string) =>
      qrHint?.expiresAt !== undefined && qrHint.expiresAt <= Date.now() ? x('qrExpired')
        : (serverMessage || x('authError'));

    setLoading(true);
    setErrorMessage('');

    try {
      if (opMode === 'CHECK_IN') {
        const res = await kioskApi.checkIn({
          stationId: targetStationId,
          credentialType: type,
          payload: rawValue,
          prohibitedItemsAccepted: depositConsentAccepted || consentConfirmedFromWalkIn,
        });

        if (res.success && res.data) {
          accessGrantedRef.current = true;
          if (soundEnabled) sounds.playUnlockSuccess();
          sessionTokenRef.current = res.data.sessionToken;
          setActiveBookingId(res.data.bookingId);
          setActiveBookingCode(res.data.bookingCode);
          setActiveLockerId(res.data.lockerId);
          setActiveLockerCode(res.data.lockerCode);
          setActiveLockerSize(res.data.lockerSize);
          setActiveDoorState(res.data.doorState || 'UNKNOWN');
          setStep('LOCKER_ACTIVE');
        } else {
          setErrorMessage(rejection(res.message));
          if (soundEnabled) sounds.playWarningAlert();
        }
      } else if (opMode === 'TEMP_OPEN') {
        const res = await kioskApi.tempOpen({ stationId: targetStationId, credentialType: type, payload: rawValue });
        if (res.success && res.data) {
          accessGrantedRef.current = true;
          if (soundEnabled) sounds.playUnlockSuccess();
          sessionTokenRef.current = res.data.sessionToken;
          setActiveBookingId(res.data.bookingId);
          setActiveBookingCode(res.data.bookingCode);
          setActiveLockerId(res.data.lockerId);
          setActiveLockerCode(res.data.lockerCode);
          setActiveLockerSize(res.data.lockerSize);
          setActiveDoorState(res.data.doorState || 'UNKNOWN');
          setTempOpen({ usedCount: res.data.usedCount, maxCount: res.data.maxCount, endAt: res.data.endAt });
          setStep('TEMP_OPEN_ACTIVE');
        } else {
          setErrorMessage(rejection(res.message));
          if (soundEnabled) sounds.playWarningAlert();
        }
      } else {
        const checkoutRequest = {
          sessionToken: sessionTokenRef.current,
          stationId: targetStationId,
          credentialType: type,
          payload: rawValue,
        };
        const res = type === 'QR' && rawValue.includes('.')
          ? await kioskApi.offlineCheckOut(checkoutRequest)
          : await kioskApi.checkOut(checkoutRequest);

        if (res.success && res.data) {
          if (res.data.isOverdue) {
            setOverduePayment(undefined);
            sessionTokenRef.current = res.data.sessionToken;
            setActiveBookingId(res.data.bookingId);
            setOverdueFee(res.data.overdueFee || 0);
            setActiveBookingCode(res.data.bookingCode || '');
            setStep('OVERDUE');
            if (soundEnabled) sounds.playWarningAlert();
          } else {
            accessGrantedRef.current = true;
            if (soundEnabled) sounds.playUnlockSuccess();
            sessionTokenRef.current = res.data.sessionToken;
            setActiveBookingId(res.data.bookingId || '');
            setActiveBookingCode(res.data.bookingCode || '');
            setActiveLockerId(res.data.lockerId || '');
            setActiveLockerCode(res.data.lockerCode || '');
            setActiveLockerSize(res.data.lockerSize || '');
            setActiveDoorState(res.data.doorState || 'UNKNOWN');
            setStep('LOCKER_ACTIVE');
          }
        } else {
          setErrorMessage(rejection(res.message));
          if (soundEnabled) sounds.playWarningAlert();
        }
      }
    } catch (err: any) {
      if (err.code === 'ERR_NETWORK' || !err.response) {
        setErrorMessage(x('networkError'));
      } else {
        setErrorMessage(rejection(err.response?.data?.message));
      }
      if (soundEnabled) sounds.playWarningAlert();
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!['LOCKER_ACTIVE', 'REVIEW_PENDING'].includes(step) || !activeBookingId || !sessionTokenRef.current) return;
    let disposed = false;
    let pending = false;
    const poll = async () => {
      if (pending) return; pending = true;
      try {
        const result = await kioskApi.operationStatus({ stationId, bookingId: activeBookingId, sessionToken: sessionTokenRef.current! });
        if (disposed || !result.success || result.data.operation !== opMode) return;
        setActiveDoorState(result.data.doorState);
        if (result.data.doorState === 'OPEN') observedOpenRef.current = true;
        if (result.data.complete) {
          accessGrantedRef.current = false;
          if (result.data.doorState === 'OPEN' && activeLockerIdRef.current) {
            setUnclosedAlertLocker({
              lockerId: activeLockerIdRef.current,
              lockerCode: activeLockerCodeRef.current || activeLockerCode,
            });
          }
          setStep('SUCCESS');
        }
        else if (result.data.manualReviewPending) setStep('REVIEW_PENDING');
      } catch { /* Keep the operation pending; connection loss cannot complete it. */ }
      finally { pending = false; }
    };
    void poll(); const timer = window.setInterval(poll, 2000);
    return () => { disposed = true; window.clearInterval(timer); };
  }, [step, activeBookingId, stationId, opMode]);

  useEffect(() => {
    if (step !== 'OVERDUE' || !overduePayment?.orderCode) return;
    let disposed = false;
    let pending = false;
    const poll = async () => {
      if (pending) return; pending = true;
      try {
        const result = await kioskApi.syncPayment(overduePayment.orderCode!);
        if (!disposed && result.success && result.data.status === 'PAID' && result.data.isSuccess)
          await handleProcessCredential(credentialRef.current.credentialType, credentialRef.current.payload);
      } catch { /* A redirect or a failed sync is not proof of payment. */ }
      finally { pending = false; }
    };
    void poll(); const timer = window.setInterval(poll, 5000);
    return () => { disposed = true; window.clearInterval(timer); };
  }, [step, overduePayment]);



  return (
    <div className={`h-screen max-h-screen font-sans flex flex-col justify-between selection:bg-slate-300 select-none overflow-hidden transition-colors duration-200 ${
      outdoorMode
        ? 'bg-[#f4f6f9] text-slate-900'
        : 'bg-[#0e131d] text-slate-100'
    }`}>

      {/* =========================================================================
          1. CLEAN INDUSTRIAL TRANSIT HEADER
         ========================================================================= */}
      <header className={`h-16 px-5 border-b flex items-center justify-between shadow-sm z-20 transition-colors ${
        outdoorMode
          ? 'bg-white border-slate-200 text-slate-900'
          : 'bg-[#141b27] border-slate-800 text-slate-100'
      }`}>

        {/* Left: Station Identity */}
        <div className="flex items-center gap-3 min-w-0">
          <SmartLockerLogo3D className="w-8 h-8 shrink-0" />

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <select
                value={stationId}
                onChange={(e) => {
                  const newId = e.target.value;
                  setStationId(newId);
                  localStorage.setItem('kiosk_station_id', newId);
                }}
                className={`text-sm font-extrabold tracking-tight uppercase bg-transparent border-0 outline-none cursor-pointer max-w-[220px] md:max-w-[320px] truncate ${
                  outdoorMode ? 'text-slate-900' : 'text-slate-100'
                }`}
                title={x('selectStation')} disabled={!['WELCOME','IDLE'].includes(step)}
              >
                {allStations.map((st) => (
                  <option key={st.id} value={st.id} className="text-slate-900 bg-white">
                    {st.name}
                  </option>
                ))}
              </select>
              <span className={`w-2 h-2 rounded-full shrink-0 ${stationStatus?.connectivityStatus === 'ONLINE' ? 'bg-emerald-500' : 'bg-amber-500'}`} title={stationStatus?.connectivityStatus || 'UNKNOWN'}></span>
            </div>

            <div className={`text-xs truncate ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>
              {stationStatus?.stationAddress || allStations.find(s => s.id === stationId)?.address || x('stationUnavailable')}
            </div>
          </div>
        </div>

        {/* Center: Digital Clock */}
        <div className={`hidden md:flex items-center gap-2 px-3.5 py-1.5 rounded-lg border font-mono text-xs font-bold shrink-0 ${
          outdoorMode ? 'bg-slate-50 border-slate-200 text-slate-700' : 'bg-slate-900 border-slate-800 text-slate-300'
        }`}>
          <span>{currentTime || '00:00:00'}</span>
        </div>

        {/* Right: Controls & Language Pill (Touch-friendly min height 40px) */}
        <div className="flex items-center gap-2 shrink-0">

          <label className="text-xs"><span className="sr-only">{x('language')}</span>
            <select aria-label={x('language')} data-testid="kiosk-language" className={`h-10 max-w-[140px] rounded-xl border bg-transparent px-2.5 font-semibold cursor-pointer ${outdoorMode ? 'border-slate-300 text-slate-800' : 'border-slate-700 text-slate-200'}`} value={lang} onChange={e=>setLang(e.target.value as KioskLanguage)}>
              {SUPPORTED_LANGUAGES.map(item=><option key={item.code} value={item.code} className="bg-white text-slate-900">{item.flag} {item.nativeName}</option>)}
            </select>
          </label>

          {/* UC-T13: Nút Chế độ Ngoại tuyến (Offline Mode) */}
          <button
            type="button"
            onClick={() => {
              setIsOfflineMode(prev => !prev);
              setErrorMessage('');
            }}
            className={`h-10 flex items-center gap-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              isOfflineMode
                ? (outdoorMode ? 'bg-amber-100 text-amber-900 border-amber-400 shadow-sm animate-pulse' : 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm animate-pulse')
                : outdoorMode
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-300 text-slate-700'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title={x('offlineToggle')}
          >
            <span className={`w-2 h-2 rounded-full ${isOfflineMode ? 'bg-amber-500' : 'bg-emerald-500'}`} />
            <span>{isOfflineMode ? x('offlineMode') : x('onlineMode')}</span>
          </button>

          {/* Sunlight Contrast Mode Toggle */}
          <button
            onClick={handleToggleOutdoorMode}
            className={`h-10 flex items-center gap-1.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
              outdoorMode
                ? 'bg-amber-100/70 hover:bg-amber-100 border-amber-300 text-amber-900'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title={outdoorMode?x('glare'):x('night')}
          >
            {outdoorMode ? (
              <>
                <SunlightDayIcon className="w-4 h-4 text-amber-600" />
                <span className="hidden sm:inline">{x('glare')}</span>
              </>
            ) : (
              <>
                <NightMoonIcon className="w-4 h-4 text-sky-400" />
                <span className="hidden sm:inline">{x('night')}</span>
              </>
            )}
          </button>

          {/* Sound Toggle */}
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`h-10 w-10 grid place-items-center rounded-xl border text-sm font-mono font-bold cursor-pointer ${
              outdoorMode
                ? 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
            }`}
            title={x('sound')}
          >
            {soundEnabled ? '🔊' : '🔇'}
          </button>

          {/* Attendant Help */}
          <button
            onClick={() => setShowHelpModal(true)}
            className={`h-10 px-3.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
              outdoorMode
                ? 'bg-sky-50 hover:bg-sky-100 border-sky-200 text-sky-800'
                : 'bg-sky-950/40 hover:bg-sky-900/60 border-sky-800 text-sky-300'
            }`}
          >
            {x('help')}
          </button>

        </div>
      </header>

      {/* =========================================================================
          2. MAIN VIEWPORT WORKSPACE (STRICTLY FITS 100VH WITHOUT SCROLLBAR)
         ========================================================================= */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center p-3 md:p-5 max-w-6xl mx-auto w-full z-10 overflow-hidden">
                {step === 'WALK_IN' && <div className="w-full max-h-full overflow-y-auto"><WalkInBooking lang={lang} stationId={stationId} onCancel={handleReturnToWelcome} onSessionActiveChange={setWalkInSessionActive} onReady={async pin => { setWalkInPin(pin); setWalkInSessionActive(false); setDepositConsentAccepted(true); await handleProcessCredential('ACCESS_CODE', pin, true); }}/></div>}
        {walkInPin && step === 'LOCKER_ACTIVE' && <section className="rounded-xl bg-blue-50 p-3 text-center text-slate-900"><p>{x('savePin')}</p><strong className="text-2xl font-mono">{walkInPin.slice(0,4)} {walkInPin.slice(4)}</strong></section>}


        {/* Unclosed Locker Persistent Alert Banner */}
        {unclosedAlertLocker && step !== 'LOCKER_ACTIVE' && step !== 'TEMP_OPEN_ACTIVE' && (
          <div role="alert" className="w-full max-w-2xl mb-3 p-4 rounded-2xl border-2 border-red-500 bg-red-600 text-white flex items-center gap-3 shadow-lg animate-pulse">
            <span aria-hidden="true" className="text-2xl leading-none">⚠</span>
            <div className="text-left">
              <p className="font-extrabold text-base">{dx('doorAlertUnclosedLocker', { code: unclosedAlertLocker.lockerCode })}</p>
              <p className="text-xs font-semibold text-red-100">{dx('doorAlertStaffNotified')}</p>
            </div>
          </div>
        )}

        {/* Error Alert Banner */}
        {voiceUnavailable && <p role="status" className="text-xs mb-2 opacity-80">{x('voiceUnavailable')}</p>}
        {errorMessage && (
          <div key={errorMessage} role="alert" className="kiosk-shake w-full max-w-xl mb-3 p-3 pl-4 rounded-2xl bg-rose-700 text-white flex items-center justify-between gap-3 text-sm font-semibold shadow-lg">
            <span className="flex items-center gap-2"><span aria-hidden="true" className="grid place-items-center w-6 h-6 shrink-0 rounded-full bg-white/20 font-extrabold">!</span>{errorMessage}</span>
            <button onClick={() => setErrorMessage('')} className="px-3 py-1.5 bg-rose-900/70 hover:bg-rose-900 rounded-lg text-xs font-bold">OK</button>
          </div>
        )}

        {/* =========================================================================
            STATE 0: WELCOME & LANGUAGE SELECTION (BẮT BUỘC CHỌN NGÔN NGỮ ĐẦU TIÊN)
           ========================================================================= */}
        {step === 'WELCOME' && (
          <div className="kiosk-enter w-full max-w-3xl my-auto text-center space-y-8">
            <div className="space-y-3">
              <h1 className={`text-4xl md:text-6xl font-extrabold tracking-tight ${outdoorMode ? 'text-slate-900' : 'text-white'}`}>
                {t.welcomeTitle}
              </h1>
              <p className={`text-base md:text-lg ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`} aria-hidden="true">
                Welcome&ensp;환영합니다&ensp;欢迎&ensp;ようこそ
              </p>
            </div>

            <nav aria-label={x('chooseLanguage')} className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
              {SUPPORTED_LANGUAGES.map((item, index) => (
                <button
                  key={item.code}
                  lang={item.code.toLowerCase()}
                  onClick={() => handleSelectLanguage(item.code)}
                  style={{ animationDelay: `${120 + index * 50}ms` }}
                  className={`kiosk-enter group h-24 md:h-28 rounded-2xl border-2 transition-all duration-200 flex items-center justify-center text-center cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sky-400/60 ${
                    outdoorMode
                      ? 'bg-white hover:bg-sky-50 border-slate-200 hover:border-sky-500 shadow-sm hover:shadow-md'
                      : 'bg-slate-900/80 hover:bg-slate-800 border-slate-800 hover:border-sky-400'
                  }`}
                >
                  <span className={`text-xl md:text-2xl font-extrabold group-hover:scale-105 transition-transform ${outdoorMode ? 'text-slate-900' : 'text-white'}`}>
                    {item.nativeName}
                  </span>
                </button>
              ))}
            </nav>
          </div>
        )}

        {step === 'IDLE' && (
          <div className="kiosk-enter w-full h-full max-h-[600px] grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch my-auto">
            <div className="lg:col-span-7 flex flex-col gap-3 min-h-0">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleReturnToWelcome}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    outdoorMode
                      ? 'bg-white hover:bg-slate-100 border-slate-200 text-slate-700'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                  }`}
                >
                  <span>←</span>
                  <span>{x('backToLanguage')}</span>
                </button>
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4 min-h-0">
                {([
                  { mode: 'CHECK_IN', title: t.depositTitle, Icon: CheckInIcon3D, tone: 'sky' },
                  { mode: 'CHECK_OUT', title: t.retrieveTitle, Icon: CheckOutIcon3D, tone: 'emerald' },
                  { mode: 'TEMP_OPEN', title: tx('tempOpenTitle'), Icon: TempOpenIcon3D, tone: 'amber' },
                ] as const).map(({ mode, title, Icon, tone }, index) => (
                  <button
                    key={mode}
                    onClick={() => {
                      if (soundEnabled) sounds.playKeypadTap();
                      setOpMode(mode);
                      setErrorMessage('');
                      setDepositConsentAccepted(false);
                      setAuthMethod('QR');
                      setStep(mode === 'CHECK_IN' ? 'SAFETY_CONSENT' : 'AUTH');
                    }}
                    style={{ animationDelay: `${index * 80}ms` }}
                    className={`kiosk-enter group relative overflow-hidden p-6 rounded-[28px] border-2 transition-all duration-200 flex flex-col items-start justify-center gap-6 text-left cursor-pointer active:scale-[0.98] hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-4 ${
                      MODE_TONES[tone].card[outdoorMode ? 0 : 1]
                    }`}
                  >
                    {/* Door seam: a thin handle bar that slides on hover, like pulling a locker door */}
                    <span aria-hidden="true" className={`absolute right-6 top-1/2 -translate-y-1/2 h-16 w-1.5 rounded-full transition-transform duration-300 group-hover:translate-x-1 ${MODE_TONES[tone].bar}`} />
                    <span className={`p-3 rounded-2xl transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 ${MODE_TONES[tone].iconBg}`}>
                      <Icon className="w-14 h-14 md:w-16 md:h-16" />
                    </span>
                    <span className="space-y-1.5 pr-8">
                      <span className={`block text-3xl 2xl:text-4xl font-extrabold leading-tight tracking-tight transition-colors ${outdoorMode ? 'text-slate-950' : 'text-white'} ${MODE_TONES[tone].hoverText}`}>
                        {title}
                      </span>
                      <span className={`block text-sm ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>{x('authHint')}</span>
                    </span>
                  </button>
                ))}
              </div>

              {/* Walk-in Booking Entry Point */}
              <button
                type="button"
                onClick={() => {
                  if (soundEnabled) sounds.playKeypadTap();
                  setOpMode('CHECK_IN');
                  setErrorMessage('');
                  setStep('WALK_IN');
                }}
                className={`w-full px-5 py-3.5 rounded-2xl border-2 flex items-center justify-between gap-4 text-left transition-all cursor-pointer active:scale-[0.99] ${
                  outdoorMode
                    ? 'bg-sky-50/90 hover:bg-sky-100 border-sky-200 hover:border-sky-400 text-slate-900'
                    : 'bg-sky-950/30 hover:bg-sky-950/50 border-sky-800/70 hover:border-sky-500 text-white'
                }`}
              >
                <div className="min-w-0">
                  <div className={`text-base font-extrabold ${outdoorMode ? 'text-sky-900' : 'text-sky-300'}`}>
                    + {x('book')}
                  </div>
                  <div className={`text-xs truncate ${outdoorMode ? 'text-slate-600' : 'text-slate-400'}`}>
                    {x('walkInDesc')}
                  </div>
                </div>
                <span className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-extrabold ${
                  outdoorMode ? 'bg-sky-600 text-white' : 'bg-sky-500 text-slate-950'
                }`}>
                  →
                </span>
              </button>
            </div>

            <div className={`kiosk-enter lg:col-span-5 border rounded-2xl relative flex flex-col overflow-y-auto min-h-0 h-full ${
              outdoorMode
                ? 'bg-white border-slate-200 shadow-sm text-slate-900'
                : 'bg-[#141b27] border-slate-800 shadow-lg text-slate-100'
            }`} style={{ animationDelay: '160ms' }}>
              <KioskLockerStatus status={stationStatus} lang={lang} activeLockerId={activeLockerId} />
            </div>
          </div>
        )}

        {/* =========================================================================
            STATE 1.5: SAFETY NOTICE & TERMS CONSENT (STEP 1 FOR CHECK_IN)
           ========================================================================= */}
        {step === 'SAFETY_CONSENT' && (
          <ProhibitedItemsNotice
            lang={lang}
            mode="step"
            checked={depositConsentAccepted}
            onChange={(val) => {
              setDepositConsentAccepted(val);
              if (val) setErrorMessage('');
            }}
            onBack={() => {
              if (soundEnabled) sounds.playKeypadTap();
              setErrorMessage('');
              setStep('IDLE');
            }}
            onContinue={() => {
              if (soundEnabled) sounds.playKeypadTap();
              setErrorMessage('');
              setAuthMethod('QR');
              setStep('AUTH');
            }}
            outdoorMode={outdoorMode}
          />
        )}

        {/* =========================================================================
            STATE 2: AUTHENTICATION (SCANNER & VAULT KEYPAD - STEP 2)
           ========================================================================= */}
        {step === 'AUTH' && (
          <div className={`kiosk-enter w-full max-w-lg border rounded-[28px] p-5 shadow-xl relative my-auto max-h-full overflow-y-auto ${
            outdoorMode
              ? 'bg-white border-slate-200 text-slate-900'
              : 'bg-[#141b27] border-slate-800 text-slate-100'
          }`}>
            <div className="flex items-center gap-3 mb-5">
              <button
                disabled={loading}
                onClick={() => setStep('IDLE')}
                aria-label={t.cancel}
                className={`w-11 h-11 grid place-items-center rounded-full text-lg font-bold transition-colors disabled:opacity-40 cursor-pointer ${
                  outdoorMode ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-900 hover:bg-slate-800 text-slate-300'
                }`}
              >
                ←
              </button>
              <h2 className={`text-xl font-extrabold tracking-tight ${
                opMode === 'CHECK_IN'
                  ? (outdoorMode ? 'text-sky-700' : 'text-sky-400')
                  : (outdoorMode ? 'text-emerald-700' : 'text-emerald-400')
              }`}>
                {opMode === 'CHECK_IN' ? t.depositTitle : opMode === 'TEMP_OPEN' ? tx('tempOpenTitle') : t.retrieveTitle}
              </h2>
            </div>

            {/* QR / PIN switch with a sliding indicator */}
            <div role="tablist" className={`relative grid grid-cols-2 mb-5 p-1 rounded-2xl ${outdoorMode ? 'bg-slate-100' : 'bg-slate-900'}`}>
              <span aria-hidden="true" className={`absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-xl shadow-sm transition-transform duration-300 ease-out ${
                outdoorMode ? 'bg-white' : 'bg-slate-700'
              } ${authMethod === 'ACCESS_CODE' ? 'translate-x-full' : ''}`} />
              {([['QR', t.scanQr], ['ACCESS_CODE', t.enterPin]] as const).map(([method, label]) => (
                <button
                  key={method}
                  role="tab"
                  aria-selected={authMethod === method}
                  onClick={() => {
                    if (submittingRef.current) return;
                    if (soundEnabled) sounds.playKeypadTap();
                    setErrorMessage('');
                    setAuthMethod(method);
                  }}
                  className={`relative z-10 py-2.5 rounded-xl font-bold text-sm transition-colors ${
                    authMethod === method ? (outdoorMode ? 'text-sky-700' : 'text-white') : (outdoorMode ? 'text-slate-500' : 'text-slate-400')
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {authMethod === 'QR' && (
              <div key="qr" className="kiosk-enter flex flex-col items-center gap-3">
                <KioskQrScanner lang={lang} busy={loading} onDecoded={async value => { if (soundEnabled) sounds.playScanChime(); await handleProcessCredential('QR', value); }} />

                {/* Manual entry is for USB scanners and staff; kept out of the way */}
                <details className="w-full group">
                  <summary className="cursor-pointer list-none text-center text-xs font-semibold text-slate-500 hover:text-sky-600 select-none">
                    {x('manualEntry')}
                  </summary>
                  <input
                    type="text"
                    placeholder={t.qrPlaceholder}
                    aria-label={t.qrPlaceholder}
                    disabled={loading}
                    autoComplete="off"
                    spellCheck={false}
                    className={`mt-2 w-full rounded-xl px-4 py-2 text-xs font-mono focus:outline-none border ${
                      outdoorMode
                        ? 'bg-slate-50 border-slate-300 text-slate-900 focus:ring-2 focus:ring-sky-500'
                        : 'bg-slate-900 border-slate-800 text-slate-200 focus:ring-2 focus:ring-sky-500'
                    }`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        const target = e.target as HTMLInputElement;
                        if (target.value.trim()) {
                          const value = target.value.trim();
                          target.value = '';
                          void handleProcessCredential('QR', value);
                        }
                      }
                    }}
                  />
                </details>
              </div>
            )}

            {authMethod === 'ACCESS_CODE' && (
              <div
                key="pin"
                className="kiosk-enter space-y-4"
                onPaste={(e) => {
                  const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 8);
                  if (pasted) {
                    e.preventDefault();
                    setAccessCode(pasted);
                    setErrorMessage('');
                  }
                }}
              >
                <div className="flex items-center justify-center gap-1.5 font-mono" aria-live="polite" aria-label={`${accessCode.length}/8`}>
                  {Array.from({ length: 8 }).map((_, idx) => {
                    const char = accessCode[idx];
                    return (
                      <div
                        key={`${idx}-${char ?? ''}`}
                        className={`w-9 h-11 rounded-xl flex items-center justify-center font-extrabold text-xl ${idx === 4 ? 'ml-2' : ''} ${
                          char
                            ? `kiosk-pop ${outdoorMode ? 'bg-sky-600 text-white' : 'bg-sky-500 text-slate-950'}`
                            : (outdoorMode ? 'bg-slate-100 text-slate-300' : 'bg-slate-900 text-slate-700')
                        }`}
                      >
                        {char || '·'}
                      </div>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'CLEAR', '0', 'BACK'].map((key) => (
                    <button
                      key={key}
                      onClick={() => handleKeypadPress(key)}
                      aria-label={key === 'CLEAR' ? 'Clear' : key === 'BACK' ? 'Backspace' : key}
                      className={`h-14 rounded-2xl font-bold text-xl transition-all duration-100 active:scale-90 ${
                        key === 'CLEAR' || key === 'BACK'
                          ? (outdoorMode ? 'bg-slate-100 text-slate-500 text-base' : 'bg-slate-900 text-slate-500 text-base')
                          : (outdoorMode ? 'bg-white border border-slate-200 text-slate-900 shadow-sm hover:bg-sky-50' : 'bg-slate-800 text-white hover:bg-slate-700')
                      }`}
                    >
                      {key === 'CLEAR' ? 'C' : key === 'BACK' ? '⌫' : key}
                    </button>
                  ))}
                </div>

                <button
                  disabled={accessCode.length !== 8 || loading}
                  onClick={() => handleProcessCredential('ACCESS_CODE', accessCode)}
                  className={`w-full py-4 rounded-2xl font-bold text-base transition-all ${
                    accessCode.length === 8 && !loading
                      ? (outdoorMode ? 'bg-sky-600 hover:bg-sky-500 text-white shadow-md' : 'bg-sky-500 hover:bg-sky-400 text-slate-950')
                      : (outdoorMode ? 'bg-slate-200 text-slate-500 cursor-not-allowed' : 'bg-slate-800 text-slate-500 cursor-not-allowed')
                  }`}
                >
                  {loading ? t.unlocking : t.confirmUnlock}
                </button>
              </div>
            )}
          </div>
        )}

        {step === 'TEMP_OPEN_ACTIVE' && tempOpen && sessionTokenRef.current && (
          <KioskTempOpenPanel
            lang={lang}
            outdoorMode={outdoorMode}
            stationId={stationId}
            bookingId={activeBookingId}
            bookingCode={activeBookingCode}
            sessionToken={sessionTokenRef.current}
            lockerCode={activeLockerCode}
            usedCount={tempOpen.usedCount}
            maxCount={tempOpen.maxCount}
            endAt={tempOpen.endAt}
            initialDoorState={activeDoorState}
            soundEnabled={soundEnabled}
            onDone={handleReturnToWelcome}
            onHelp={() => setShowHelpModal(true)}
          />
        )}

        {step === 'LOCKER_ACTIVE' && (
          <div className={`kiosk-enter w-full max-w-4xl border rounded-[28px] p-6 shadow-xl grid grid-cols-1 md:grid-cols-2 gap-6 items-center my-auto max-h-full overflow-y-auto ${
            outdoorMode
              ? 'bg-white border-slate-200 text-slate-900'
              : 'bg-[#141b27] border-slate-800 text-slate-100'
          }`}>
            {/* Left: Door animation + Live Compartment Rack Map */}
            <div className="space-y-3">
              <div role="status" aria-label={x('status')} className={`relative rounded-3xl p-6 min-h-[240px] flex items-center justify-center overflow-hidden ${
                outdoorMode ? 'bg-slate-100' : 'bg-slate-900'
              }`}>
                <div className={`relative w-44 h-52 rounded-2xl border-4 ${outdoorMode ? 'border-slate-300 bg-slate-800' : 'border-slate-700 bg-black'}`}>
                  <div className="absolute inset-0 grid place-items-center">
                    <span aria-hidden="true" className="w-24 h-24 rounded-full bg-sky-300/25 blur-2xl" />
                  </div>
                  <div className={`absolute inset-0 rounded-xl ${activeDoorState === 'OPEN' ? 'kiosk-door' : 'kiosk-door-closed'} ${
                    opMode === 'CHECK_IN' ? 'bg-sky-600' : 'bg-emerald-600'
                  } shadow-2xl flex items-center justify-end pr-3`}>
                    <span className="h-14 w-1.5 rounded-full bg-white/70" />
                    <span className="absolute top-4 left-4 text-lg font-extrabold font-mono text-white/90">{activeLockerCode || '—'}</span>
                  </div>
                </div>
                <span className={`absolute top-4 right-4 px-3 py-1 rounded-full text-xs font-bold ${
                  activeDoorState === 'OPEN' ? 'bg-emerald-100 text-emerald-800' : activeDoorState === 'CLOSED' ? 'bg-slate-200 text-slate-700' : 'bg-amber-100 text-amber-800'
                }`}>
                  {activeDoorState}
                </span>
              </div>

              {stationStatus && stationStatus.lockers.length > 0 && (
                <div className={`rounded-2xl border max-h-44 overflow-y-auto ${
                  outdoorMode ? 'bg-slate-50 border-slate-200' : 'bg-slate-900/70 border-slate-800'
                }`}>
                  <KioskLockerStatus status={stationStatus} lang={lang} activeLockerId={activeLockerId} />
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <span className={`text-sm ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>{x('yourLocker')}</span>
                <div className="flex items-baseline gap-3">
                  <span className={`text-6xl font-extrabold font-mono ${
                    opMode === 'CHECK_IN'
                      ? (outdoorMode ? 'text-sky-600' : 'text-sky-400')
                      : (outdoorMode ? 'text-emerald-600' : 'text-emerald-400')
                  }`}>
                    {activeLockerCode || '—'}
                  </span>
                  <span className={`text-sm font-bold ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>{x('sizeLabel')} {activeLockerSize || '—'}</span>
                </div>
                <span className={`text-xs font-mono ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>{activeBookingCode}</span>
              </div>

              <p className="text-lg font-bold leading-snug">
                {activeDoorState === 'OPEN' ? t.doorCloseInstruction : x('waitingDoor')}
              </p>

              {doorAlert.level !== 'none' && (
                <div role="alert" className={`rounded-2xl border-2 p-4 space-y-1 animate-pulse ${
                  outdoorMode ? 'bg-red-50 border-red-400 text-red-800' : 'bg-red-950/60 border-red-500 text-red-100'
                }`}>
                  <p className="text-xl font-extrabold">{dx('doorAlertTitle')}</p>
                  <p className="text-sm font-semibold leading-snug">
                    {doorAlert.level === 'alarm'
                      ? dx('doorAlertCountdown', { time: formatCountdown(doorAlert.secondsToStaff) })
                      : dx('doorAlertStaffNotified')}
                  </p>
                </div>
              )}

              {opMode === 'CHECK_IN' && (
                <ProhibitedItemsNotice
                  lang={lang}
                  mode="reminder"
                  outdoorMode={outdoorMode}
                />
              )}

              <div className="flex items-center justify-between text-sm">
                <span className={`font-mono tabular-nums ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>{doorTimerSeconds}s</span>
                {doorTimerSeconds >= 30 && opMode === 'CHECK_OUT' && (
                  <button onClick={() => setShowSensorModal(true)} className={`underline font-bold cursor-pointer ${outdoorMode ? 'text-amber-700' : 'text-amber-400'}`}>
                    {t.sensorAlertButton}
                  </button>
                )}
              </div>

              <button
                onClick={() => setShowHelpModal(true)}
                className={`w-full py-3 rounded-2xl text-sm font-bold transition-colors cursor-pointer ${
                  outdoorMode ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 text-white'
                }`}
              >
                {x('staff')}
              </button>
            </div>
          </div>
        )}

        {step === 'OVERDUE' && (
          <div className={`kiosk-enter w-full max-w-md border rounded-[28px] p-7 text-center space-y-5 my-auto shadow-xl ${
            outdoorMode ? 'bg-white border-amber-300 text-slate-900' : 'bg-[#141b27] border-amber-500/50 text-white'
          }`}>
            <div>
              <h2 className={`text-lg font-extrabold ${outdoorMode ? 'text-amber-700' : 'text-amber-400'}`}>{t.overdueTitle}</h2>
              <p className="kiosk-pop mt-2 text-5xl font-extrabold font-mono tabular-nums">
                {overdueFee.toLocaleString(kioskLocales[lang])}<span className="text-2xl ml-1">đ</span>
              </p>
            </div>
            <p className={`text-sm ${outdoorMode ? 'text-slate-600' : 'text-slate-300'}`}>{t.overdueSubtitle}</p>
            {overduePayment ? <div className="kiosk-enter space-y-3 flex flex-col items-center">
              <div className="p-3 bg-white rounded-2xl border border-slate-200"><QRCodeSVG value={overduePayment.qrCode || overduePayment.paymentUrl} size={210} /></div>
              <p className="text-sm">{overduePayment.qrCode ? x('scanPay') : x('paymentPageQr')}</p>
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
                outdoorMode ? 'bg-amber-50 text-amber-800 border border-amber-200' : 'bg-amber-950/50 text-amber-300 border border-amber-700/50'
              }`}>
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                <span>{x('checkingPayment')}</span>
              </div>
            </div> : <button disabled={loading} className="w-full rounded-2xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-4 disabled:opacity-60 cursor-pointer" onClick={async () => {
              if (loading || !activeBookingId) return; setLoading(true); setErrorMessage('');
              try {
                const result = await kioskApi.payOverdue({ stationId, bookingId: activeBookingId, ...credentialRef.current, sessionToken: sessionTokenRef.current });
                if (result.success && result.data.paymentUrl) { setOverduePayment(result.data); setOverdueFee(result.data.amount); }
                else setErrorMessage(lang === 'VI' ? (result.message || x('submitError')) : x('submitError'));
              } catch (error) {
                setErrorMessage(lang === 'VI' ? ((error as { response?: { data?: { message?: string } } }).response?.data?.message || x('submitError')) : x('submitError'));
              } finally { setLoading(false); }
            }}>{loading ? x('sending') : x('payFee')}</button>}
            <button
              onClick={handleReturnToWelcome}
              className={`w-full py-3 rounded-2xl text-sm font-bold cursor-pointer ${
                outdoorMode
                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  : 'bg-slate-800 hover:bg-slate-700 text-white'
              }`}
            >
              {t.close}
            </button>
          </div>
        )}

        {step === 'REVIEW_PENDING' && (
          <section className={`kiosk-enter w-full max-w-md rounded-[28px] p-8 text-center space-y-4 my-auto shadow-xl ${outdoorMode ? 'bg-white text-slate-900' : 'bg-[#141b27] text-white'}`}>
            <div className="mx-auto w-14 h-14 rounded-full border-4 border-amber-200 border-t-amber-500 animate-spin motion-reduce:animate-none" aria-hidden="true" />
            <h2 className="text-2xl font-extrabold">{x('pending')}</h2>
            <p className={`text-sm ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>{x('pendingHint')}</p>
            <button type="button" onClick={handleReturnToWelcome} className={`w-full py-3 rounded-2xl text-sm font-bold cursor-pointer ${outdoorMode ? 'bg-slate-100 hover:bg-slate-200 text-slate-800' : 'bg-slate-800 hover:bg-slate-700 text-white'}`}>{x('home')}</button>
          </section>
        )}

        {step === 'SUCCESS' && (
          <div className={`kiosk-enter w-full max-w-md rounded-[28px] p-8 text-center space-y-6 my-auto shadow-xl overflow-hidden relative ${
            outdoorMode ? 'bg-white text-slate-900' : 'bg-[#141b27] text-white'
          }`}>
            <svg viewBox="0 0 64 64" className="kiosk-pop mx-auto w-24 h-24" aria-hidden="true">
              <circle cx="32" cy="32" r="30" className="fill-emerald-500" />
              <path d="M19 33 l9 9 l17 -19" fill="none" stroke="white" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" className="kiosk-tick" />
            </svg>

            <div>
              <h2 className="text-3xl font-extrabold">{t.successTitle}</h2>
              <p className={`text-sm mt-2 ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>
                {opMode === 'CHECK_IN' ? t.successDepositDesc : t.successRetrieveDesc}
              </p>
            </div>

            <button
              onClick={handleReturnToWelcome}
              className={`w-full py-4 rounded-2xl font-bold text-base transition-all cursor-pointer ${
                outdoorMode ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
              }`}
            >
              {t.finishButton} <span className="font-mono tabular-nums opacity-80">({successCountdown})</span>
            </button>

            {/* Auto-return countdown as a draining bar */}
            <span aria-hidden="true" className="kiosk-drain absolute left-0 bottom-0 h-1.5 w-full bg-emerald-500" />
          </div>
        )}

      </main>

      {/* =========================================================================
          3. SENSOR & ATTENDANT MODALS
         ========================================================================= */}
      {showSensorModal && opMode === 'CHECK_OUT' && sessionTokenRef.current && <SensorPhotoConfirmation
        lang={lang} stationId={stationId} bookingId={activeBookingId} lockerId={activeLockerId} sessionToken={sessionTokenRef.current}
        onClose={() => setShowSensorModal(false)} onSubmitted={() => { setShowSensorModal(false); setStep('REVIEW_PENDING'); }}/>}

      {/* Attendant Help Modal */}
      {showHelpModal && (() => {
        const stationPhone = stationStatus?.contactPhone?.trim();
        const displayHotline = stationPhone || CONTACT.hotlineLabel;
        const stationAddress = stationStatus?.stationAddress || allStations.find(s => s.id === stationId)?.address;
        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={x('help')}
            onClick={() => setShowHelpModal(false)}
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`rounded-2xl border p-6 max-w-md w-full text-left space-y-4 shadow-2xl ${
                outdoorMode
                  ? 'bg-white border-slate-200 text-slate-900'
                  : 'bg-[#141b27] border-slate-700 text-white'
              }`}
            >
              <div className="flex items-center justify-between border-b pb-3 border-slate-200/20">
                <div>
                  <span className={`text-xs font-extrabold uppercase tracking-wider ${outdoorMode ? 'text-sky-700' : 'text-sky-400'}`}>
                    {x('support')}
                  </span>
                  <h3 className="text-lg font-extrabold mt-0.5">{x('help')}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHelpModal(false)}
                  aria-label={t.close}
                  className={`w-9 h-9 rounded-xl font-bold flex items-center justify-center transition-colors cursor-pointer ${
                    outdoorMode ? 'bg-slate-100 hover:bg-slate-200 text-slate-700' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                  }`}
                >
                  ✕
                </button>
              </div>

              {/* Hotline Highlight Card */}
              <div className={`p-4 rounded-xl border space-y-1.5 ${
                outdoorMode
                  ? 'bg-sky-50 border-sky-200 text-slate-900'
                  : 'bg-sky-950/50 border-sky-700/60 text-white'
              }`}>
                <div className={`text-xs font-bold uppercase tracking-wider ${outdoorMode ? 'text-sky-700' : 'text-sky-300'}`}>
                  {stationPhone ? x('stationHotline') : x('supportCenter')}
                </div>
                <div className={`text-2xl font-extrabold font-mono tracking-wider ${outdoorMode ? 'text-sky-700' : 'text-sky-300'}`}>
                  {displayHotline}
                </div>
                <div className={`text-xs flex flex-wrap gap-x-4 gap-y-1 pt-1 ${outdoorMode ? 'text-slate-600' : 'text-slate-300'}`}>
                  <span>{x('supportHoursLabel')}: <strong>{x('supportHoursValue')}</strong></span>
                  {CONTACT.email && <span>{x('supportEmailLabel')}: <strong className="font-mono">{CONTACT.email}</strong></span>}
                </div>
              </div>

              {/* Station & Active Session Context */}
              <div className={`p-3.5 rounded-xl border text-xs space-y-2 ${
                outdoorMode
                  ? 'bg-slate-50 border-slate-200 text-slate-700'
                  : 'bg-slate-900/90 border-slate-800 text-slate-200'
              }`}>
                <div className="flex justify-between gap-3">
                  <span className={outdoorMode ? 'text-slate-500' : 'text-slate-400'}>{t.stationLabel}:</span>
                  <strong className="text-right">{stationStatus?.stationName || allStations.find(s => s.id === stationId)?.name || x('stationUnavailable')}</strong>
                </div>
                {stationAddress && (
                  <div className="flex justify-between gap-3">
                    <span className={`shrink-0 ${outdoorMode ? 'text-slate-500' : 'text-slate-400'}`}>{x('stationAddressLabel')}:</span>
                    <span className="text-right font-medium">{stationAddress}</span>
                  </div>
                )}
                {activeBookingCode && (
                  <div className="flex justify-between gap-3 pt-1.5 border-t border-slate-300/20">
                    <span className={outdoorMode ? 'text-slate-500' : 'text-slate-400'}>{x('activeBookingLabel')}:</span>
                    <strong className={`font-mono ${outdoorMode ? 'text-sky-700' : 'text-sky-300'}`}>{activeBookingCode}</strong>
                  </div>
                )}
                {activeLockerCode && (
                  <div className="flex justify-between gap-3">
                    <span className={outdoorMode ? 'text-slate-500' : 'text-slate-400'}>{x('activeLockerLabel')}:</span>
                    <strong className={`font-mono ${outdoorMode ? 'text-emerald-700' : 'text-emerald-300'}`}>{activeLockerCode}</strong>
                  </div>
                )}
              </div>

              {/* Quick Troubleshooting Tips */}
              <div className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                outdoorMode
                  ? 'bg-amber-50/80 border-amber-200 text-amber-950'
                  : 'bg-amber-950/30 border-amber-700/40 text-amber-100'
              }`}>
                <p className="font-bold">{x('supportCasesTitle')}</p>
                <ul className="list-disc pl-4 space-y-1 opacity-90">
                  <li>{x('supportCase1')}</li>
                  <li>{x('supportCase2')}</li>
                  <li>{x('supportCase3')}</li>
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="w-full py-3 bg-sky-600 hover:bg-sky-500 rounded-xl text-sm font-bold text-white transition-colors cursor-pointer"
              >
                {t.close}
              </button>
            </div>
          </div>
        );
      })()}

      {/* =========================================================================
          4. CLEAN INDUSTRIAL TRANSIT FOOTER
         ========================================================================= */}
      <footer className={`h-9 px-5 border-t flex items-center justify-between text-xs transition-colors ${
        outdoorMode
          ? 'bg-white border-slate-200 text-slate-600'
          : 'bg-[#101622] border-slate-800/80 text-slate-400'
      }`}>
        <span>SmartLocker</span>
        {(['IDLE', 'SAFETY_CONSENT', 'AUTH', 'OVERDUE'].includes(step) || (step === 'WALK_IN' && !walkInSessionActive)) && inactivitySecondsLeft <= 20 && (
          <span className="font-mono font-bold text-amber-600">
            {x('autoResetIn').replace('{s}', String(inactivitySecondsLeft))}
          </span>
        )}
        <button
          type="button"
          onClick={() => setShowHelpModal(true)}
          className="font-semibold hover:text-sky-600 transition-colors cursor-pointer"
        >
          {`${x('hotline')}: ${stationStatus?.contactPhone?.trim() || CONTACT.hotlineLabel}`}
        </button>
      </footer>

    </div>
  );
}
