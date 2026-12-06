import React, { useEffect, useState, useCallback, useRef } from 'react';
import {
  MapPin,
  Navigation,
  ExternalLink,
  Car,
  Footprints,
  AlertTriangle,
  Bell,
  Zap,
  RefreshCw,
  X,
  Clock,
  LocateFixed,
} from 'lucide-react';
import { getStationById } from '../../api/stationService';
import InteractiveStationMap from '../map/InteractiveStationMap';
import { useT } from '../../i18n';
import {
  buildGoogleMapsDirectionsUrl,
  calcDistanceKm,
  estimateTravelTime,
  evaluateSmartExtensionAlert,
  formatDistance,
  sendSmartExpiryBrowserNotification,
  type TravelMode,
} from '../../utils/kioskNavigation';

export interface SmartKioskNavigationCardProps {
  bookingId: string;
  bookingCode?: string;
  stationId?: string;
  stationName: string;
  stationAddress: string;
  stationLat?: number;
  stationLng?: number;
  status: string;
  remainingMinutes: number;
  isOverdue?: boolean;
  canExtend?: boolean;
  size?: string;
  hourlyRate?: number;
  overdueFeePerHour?: number;
  onQuickExtend?: (hours: number, autoPay: boolean) => void;
  onOpenMap?: () => void;
}

const formatCurrency = (val: number) => new Intl.NumberFormat('vi-VN').format(val);

export const SmartKioskNavigationCard: React.FC<SmartKioskNavigationCardProps> = ({
  bookingId,
  stationId,
  stationName,
  stationAddress,
  stationLat: propLat,
  stationLng: propLng,
  status,
  remainingMinutes,
  isOverdue = false,
  canExtend = true,
  size = 'M',
  hourlyRate,
  overdueFeePerHour,
  onQuickExtend,
  onOpenMap,
}) => {
  const t = useT();
  const [stationCoords, setStationCoords] = useState<{ lat: number; lng: number } | null>(
    propLat != null && propLng != null ? { lat: Number(propLat), lng: Number(propLng) } : null
  );
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<'loading' | 'ready' | 'denied' | 'unsupported'>('loading');
  const [travelMode, setTravelMode] = useState<TravelMode>('driving');

  const [showFloatingPush, setShowFloatingPush] = useState<boolean>(false);
  const hasAutoAlertedRef = useRef<string | null>(null);

  // Sync props into stationCoords and fallback to station detail API if coords are missing
  useEffect(() => {
    if (propLat != null && propLng != null && (propLat !== 0 || propLng !== 0)) {
      setStationCoords({ lat: Number(propLat), lng: Number(propLng) });
      return;
    }
    if (!stationId) return;
    let mounted = true;
    getStationById(stationId)
      .then((detail) => {
        if (mounted && detail && detail.latitude != null && detail.longitude != null) {
          setStationCoords({ lat: Number(detail.latitude), lng: Number(detail.longitude) });
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [stationId, propLat, propLng]);

  const requestGps = useCallback(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsStatus('unsupported');
      return;
    }
    setGpsStatus('loading');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });
        setGpsStatus('ready');
      },
      () => {
        setGpsStatus('denied');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  }, []);

  useEffect(() => {
    requestGps();
  }, [requestGps]);

  const liveDistanceKm =
    userLocation && stationCoords
      ? calcDistanceKm(userLocation.lat, userLocation.lng, stationCoords.lat, stationCoords.lng)
      : null;

  const effectiveDistanceKm = liveDistanceKm ?? 0;
  const effectiveRemainingMinutes = remainingMinutes;

  const travelEstimate =
    liveDistanceKm != null ? estimateTravelTime(effectiveDistanceKm) : null;

  // Auto-select sensible default mode on GPS load
  useEffect(() => {
    if (liveDistanceKm != null) {
      setTravelMode(liveDistanceKm <= 0.8 ? 'walking' : 'driving');
    }
  }, [liveDistanceKm]);

  const smartAlert = evaluateSmartExtensionAlert({
    remainingMinutes: effectiveRemainingMinutes,
    distanceKm: effectiveDistanceKm,
    status,
    isOverdue,
    canExtend,
    size,
    hourlyRate,
    overdueFeePerHour,
    isSimulated: false,
  });

  // Trigger Push Notification automatically when real GPS detects risk
  useEffect(() => {
    if (!smartAlert.shouldAlert || liveDistanceKm == null) return;
    const key = `${bookingId}:${smartAlert.severity}`;
    if (hasAutoAlertedRef.current === key) return;
    hasAutoAlertedRef.current = key;

    setShowFloatingPush(true);
    void sendSmartExpiryBrowserNotification(
      bookingId,
      stationName,
      smartAlert.message,
      () => onQuickExtend?.(smartAlert.recommendedHours, true),
      false
    );
  }, [
    smartAlert.shouldAlert,
    smartAlert.severity,
    smartAlert.message,
    smartAlert.recommendedHours,
    liveDistanceKm,
    bookingId,
    stationName,
    onQuickExtend,
  ]);

  // For deep link origin in simulated mode if real GPS isn't available, still pass real userLocation if available
  const mapsDeepLink = buildGoogleMapsDirectionsUrl({
    userLat: userLocation?.lat,
    userLng: userLocation?.lng,
    stationLat: stationCoords?.lat,
    stationLng: stationCoords?.lng,
    stationName,
    stationAddress,
    travelMode,
  });

  return (
    <>
      <div className="bg-white rounded-2xl border border-outline-variant/40 shadow-sm p-5 space-y-4">
        {/* Header: Station Info + GPS Status */}
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
              <MapPin className="w-3.5 h-3.5 shrink-0" />
              <span>{t('Điều hướng đến Kiosk')}</span>
            </div>
            <h3 className="font-bold text-[#0b1c30] text-base leading-snug">{stationName}</h3>
            <p className="text-xs text-[#434655] leading-relaxed">{stationAddress}</p>
          </div>

          <button
            type="button"
            onClick={requestGps}
            title={t('Cập nhật lại tọa độ GPS của bạn')}
            className="shrink-0 px-2.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-surface-container border border-outline-soft text-primary text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <LocateFixed className={`w-3.5 h-3.5 ${gpsStatus === 'loading' ? 'animate-spin' : ''}`} />
            <span>{gpsStatus === 'ready' ? 'GPS Live' : t('Định vị')}</span>
          </button>
        </div>

        {/* Bản đồ: vị trí tủ (kiosk) và vị trí người dùng */}
        {stationCoords && (
          <div className="h-56 rounded-xl overflow-hidden border border-outline-variant/40 relative">
            <InteractiveStationMap
              stations={[
                {
                  id: stationId ?? bookingId,
                  name: stationName,
                  address: stationAddress,
                  latitude: stationCoords.lat,
                  longitude: stationCoords.lng,
                  status: 'ACTIVE',
                  totalS: 0,
                  totalM: 0,
                  totalL: 0,
                  distanceKm: liveDistanceKm ?? undefined,
                },
              ]}
              selectedStation={null}
              userLocation={userLocation}
              center={stationCoords}
              zoom={16}
              fitUserAndStations
              pinLabel={t('Tủ của bạn')}
              onLocateMe={requestGps}
              locating={gpsStatus === 'loading'}
              geoMessage={
                gpsStatus === 'denied'
                  ? t('Chưa lấy được vị trí của bạn. Hãy cho phép quyền vị trí rồi bấm "Định vị tôi".')
                  : gpsStatus === 'unsupported'
                    ? t('Trình duyệt không hỗ trợ định vị GPS.')
                    : null
              }
              onSelectStation={() => {}}
              onViewDetail={() => {}}
              onBookStation={() => {}}
            />
          </div>
        )}

        {/* Distance & ETA Metrics */}
        <div className="rounded-xl bg-surface-container-low border border-outline-soft p-3.5 space-y-3">
          {travelEstimate ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[11px] text-on-surface-variant font-medium block">
                    {t('Khoảng cách từ vị trí bạn')}
                  </span>
                  <span className="text-lg font-extrabold text-on-surface">
                    {t('Cách trạm {distance}', { distance: formatDistance(effectiveDistanceKm) })}
                  </span>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                    smartAlert.shouldAlert
                      ? 'bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40'
                      : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30'
                  }`}
                >
                  {smartAlert.shouldAlert ? t('Nguy cơ trễ giờ') : t('Di chuyển thuận lợi')}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTravelMode('driving')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    travelMode === 'driving'
                      ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-500 text-blue-900 dark:text-blue-200 shadow-2xs'
                      : 'bg-surface-container-lowest border-outline-soft text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Car className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span>{t('Đi xe')}</span>
                  </div>
                  <div className="text-xs font-semibold mt-0.5">
                    ~{t('{m} phút', { m: travelEstimate.drivingMinutes })}
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setTravelMode('walking')}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    travelMode === 'walking'
                      ? 'bg-blue-50 dark:bg-blue-500/15 border-blue-500 text-blue-900 dark:text-blue-200 shadow-2xs'
                      : 'bg-surface-container-lowest border-outline-soft text-on-surface-variant hover:bg-surface-container'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Footprints className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{t('Đi bộ')}</span>
                  </div>
                  <div className="text-xs font-semibold mt-0.5">
                    ~{t('{m} phút', { m: travelEstimate.walkingMinutes })}
                  </div>
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-between gap-3 text-xs text-on-surface-variant">
              <span>
                {gpsStatus === 'loading'
                  ? t('Đang xác định tọa độ GPS của bạn để tính thời gian về trạm...')
                  : t('Bấm "Chỉ đường đến Kiosk" để mở Google Maps tự động định vị & vạch lộ trình.')}
              </span>
              {gpsStatus !== 'loading' && (
                <button
                  type="button"
                  onClick={requestGps}
                  className="shrink-0 text-primary font-bold hover:underline cursor-pointer flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> {t('Thử lại')}
                </button>
              )}
            </div>
          )}

          {/* Deep Link Google Maps CTA */}
          <div className="flex flex-col sm:flex-row gap-2">
            <a
              href={mapsDeepLink}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2.5 px-4 rounded-xl bg-primary-container hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-xs transition-all active:scale-[0.99]"
            >
              <Navigation className="w-4 h-4" />
              <span>
                {t('Chỉ đường đến Kiosk')} ({travelMode === 'walking' ? t('Đi bộ') : t('Đi xe')})
              </span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </a>

            {onOpenMap && (
              <button
                type="button"
                onClick={onOpenMap}
                className="py-2.5 px-3.5 rounded-xl bg-surface-container-lowest hover:bg-surface-container border border-outline-variant text-xs font-semibold text-on-surface transition-colors cursor-pointer whitespace-nowrap"
              >
                {t('Bản đồ trạm')}
              </button>
            )}
          </div>
        </div>

        {/* Smart Distance-Aware Expiry Alert & 1-Tap PayOS Upsell */}
        {smartAlert.shouldAlert && (
          <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-500/40 bg-gradient-to-br from-amber-50 via-orange-50/70 to-white dark:from-amber-950/50 dark:via-orange-950/35 dark:to-slate-900/90 p-4 space-y-3 shadow-xs animate-fade-in-up">
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-xs">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1 flex-1">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-extrabold text-amber-950 dark:text-amber-200">
                    {smartAlert.title}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-200/80 dark:bg-amber-500/20 text-amber-900 dark:text-amber-200 text-[10px] font-bold">
                    <Clock className="w-3 h-3" /> {t('Còn {rem}p · ETA ~{eta}p', { rem: smartAlert.remainingMinutes, eta: smartAlert.etaMinutes })}
                  </span>
                </div>
                <p className="text-xs text-amber-900 dark:text-amber-300 leading-relaxed">{smartAlert.message}</p>
              </div>
            </div>

            {/* Cost Comparison: Extension vs Overdue Fee (UC-T14 vs UC-T19) */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-500/30">
                <span className="text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300 block">
                  {t('Gia hạn +{n} giờ', { n: smartAlert.recommendedHours })}
                </span>
                <span className="text-sm font-extrabold text-emerald-800 dark:text-emerald-200">
                  {formatCurrency(smartAlert.extensionFee)}đ
                </span>
              </div>
              <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-500/30">
                <span className="text-[10px] font-bold uppercase text-rose-700 dark:text-rose-300 block">
                  {t('Phí quá hạn')}
                </span>
                <span className="text-sm font-extrabold text-rose-700 dark:text-rose-300 line-through decoration-rose-500/70">
                  {formatCurrency(smartAlert.effectiveOverdueFee)}đ/h
                </span>
              </div>
            </div>

            {/* 1-Tap PayOS Upsell CTA */}
            <div className="flex flex-col sm:flex-row gap-2">
              {canExtend ? (
                <>
                  <button
                    type="button"
                    onClick={() => onQuickExtend?.(smartAlert.recommendedHours, true)}
                    className="flex-1 py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-700 hover:to-orange-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer"
                  >
                    <Zap className="w-4 h-4" />
                    <span>
                      {t('Gia hạn +{n} giờ ngay (PayOS)', { n: smartAlert.recommendedHours })}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuickExtend?.(smartAlert.recommendedHours, false)}
                    className="py-2.5 px-3 rounded-xl bg-surface-container-lowest hover:bg-amber-100/60 dark:hover:bg-amber-500/20 border border-amber-300 dark:border-amber-500/40 text-amber-900 dark:text-amber-200 text-xs font-bold transition-colors cursor-pointer"
                  >
                    {t('Chọn giờ khác')}
                  </button>
                </>
              ) : (
                <div className="w-full p-2.5 rounded-xl bg-surface-container-lowest border border-amber-200 dark:border-amber-500/30 text-[11px] text-amber-900 dark:text-amber-200 font-medium">
                  {t('Tính năng thanh toán gia hạn PayOS khả dụng khi đơn đang ở trạng thái ĐANG GỬI ĐỒ (STORED).')}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Floating In-App Push Notification Toast with 1-Tap PayOS Action */}
      {showFloatingPush && smartAlert.shouldAlert && (
        <div
          role="alert"
          className="fixed top-20 right-4 sm:right-6 z-50 w-[calc(100vw-2rem)] max-w-sm bg-[#0b1c30] text-white rounded-2xl shadow-2xl border border-amber-400/50 p-4 space-y-3 animate-fade-in-up"
        >
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5 animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  SmartLocker Push Alert
                </span>
                <button
                  type="button"
                  onClick={() => setShowFloatingPush(false)}
                  aria-label={t('Đóng thông báo')}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-slate-100 mt-1 leading-relaxed">
                {smartAlert.message}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canExtend && (
              <button
                type="button"
                onClick={() => {
                  setShowFloatingPush(false);
                  onQuickExtend?.(smartAlert.recommendedHours, true);
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#0b1c30] text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {t('Thanh toán gia hạn PayOS (+{hours}h · {fee}đ)', { hours: smartAlert.recommendedHours, fee: formatCurrency(smartAlert.extensionFee) })}
                </span>
              </button>
            )}
            <a
              href={mapsDeepLink}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{t('Chỉ đường')}</span>
            </a>
          </div>
        </div>
      )}
    </>
  );
};

export default SmartKioskNavigationCard;
