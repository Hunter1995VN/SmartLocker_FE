import { openSupport } from '../utils/contact';
import CustomerFooter from '../components/layout/CustomerFooter';
import React, { useState, useEffect, useMemo } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Plus,
  AlertTriangle,
  AlertCircle,
  MapPin,
  Phone,
  QrCode,
  PlusCircle,
  Navigation,
  XCircle,
  Search,
  SlidersHorizontal,
  LockOpen,
  Ban,
  CheckCircle,
  WifiOff,
  ExternalLink,
  Zap,
  X,
  Star,
  PackageSearch
} from 'lucide-react';
import { ExtendBookingModal } from '../components/booking/ExtendBookingModal';
import { CancelBookingModal } from '../components/booking/CancelBookingModal';
import { OfflineTicketModal } from '../components/booking/OfflineTicketModal';
import { OverdueQrPaymentModal } from '../components/booking/OverdueQrPaymentModal';
import StationReviewPanel from '../components/booking/StationReviewPanel';
import { ReceiptVatModal } from '../components/booking/ReceiptVatModal';
import { getMyBookings, cancelBooking, payOverdueFee, getOfflineTicket, type BookingListItemDto, type CreateBookingResponse, type OfflineTicketDto } from '../api/bookingService';
import { offlineTicketStore } from '../utils/offlineTicketStore';
import {
  buildGoogleMapsDirectionsUrl,
  calcDistanceKm,
  estimateTravelTime,
  evaluateSmartExtensionAlert,
  formatDistance,
  sendSmartExpiryBrowserNotification,
} from '../utils/kioskNavigation';
import CustomerHeader from '../components/layout/CustomerHeader';
import { parseServerTime } from '../utils/serverTime';
import { useT } from '../i18n';

interface MyBookingsPageProps {
  onNavigate: (page: string, props?: any) => void;
}

const MyBookingsPage: React.FC<MyBookingsPageProps> = ({ onNavigate }) => {
    const t = useT();
  const [activeTab, setActiveTab] = useState<'active' | 'history'>('active');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showHistoryFilter, setShowHistoryFilter] = useState<boolean>(false);
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'ALL' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED'>('ALL');
  const [historySizeFilter, setHistorySizeFilter] = useState<'ALL' | 'S' | 'M' | 'L'>('ALL');
  const [historySort, setHistorySort] = useState<'newest' | 'oldest'>('newest');
  const [historyPage, setHistoryPage] = useState<number>(1);
  const [activePage, setActivePage] = useState<number>(1);
  const HISTORY_PAGE_SIZE = 5;
  const ACTIVE_PAGE_SIZE = 5;

  // API State
  const [activeBookings, setActiveBookings] = useState<BookingListItemDto[]>([]);
  const [historyBookings, setHistoryBookings] = useState<BookingListItemDto[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<BookingListItemDto | null>(null);

  // Modals state
  const [showOverdueModal, setShowOverdueModal] = useState<boolean>(false);
  const [isPayingOverdue, setIsPayingOverdue] = useState<boolean>(false);
  const [overdueQrPayment, setOverdueQrPayment] = useState<CreateBookingResponse | null>(null);
  const [showOverdueQrModal, setShowOverdueQrModal] = useState<boolean>(false);
  const [showExtendModal, setShowExtendModal] = useState<boolean>(false);
  const [quickExtendHours, setQuickExtendHours] = useState<number>(3);
  const [autoStartExtendPayment, setAutoStartExtendPayment] = useState<boolean>(false);
  const [showCancelModal, setShowCancelModal] = useState<boolean>(false);
  const [reviewBooking, setReviewBooking] = useState<BookingListItemDto | null>(null);
  const [receiptBooking, setReceiptBooking] = useState<BookingListItemDto | null>(null);
  const [cancelledDetailBooking, setCancelledDetailBooking] = useState<BookingListItemDto | null>(null);
  const [userGps, setUserGps] = useState<{ lat: number; lng: number } | null>(null);

  // Offline Ticket Modal state
  const [isOfflineModalOpen, setIsOfflineModalOpen] = useState<boolean>(false);
  const [offlineTicket, setOfflineTicket] = useState<OfflineTicketDto | null>(null);
  const [isLoadingOfflineTicket, setIsLoadingOfflineTicket] = useState<boolean>(false);

  const handleOpenOfflineModal = async (bookingId: string) => {
    setIsOfflineModalOpen(true);
    const cached = offlineTicketStore.getTicket(bookingId);
    if (cached) {
      setOfflineTicket(cached);
    } else {
      setOfflineTicket(null);
    }

    setIsLoadingOfflineTicket(true);
    try {
      const res = await getOfflineTicket(bookingId);
      if (res.success && res.data) {
        setOfflineTicket(res.data);
      }
    } catch (err) {
      console.warn('Lỗi tải vé ngoại tuyến:', err);
    } finally {
      setIsLoadingOfflineTicket(false);
    }
  };

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val);
  };

  const getEffectiveOverdueInfo = (b: BookingListItemDto) => {
    const grace = b.gracePeriodMinutes ?? 15;
    const defaultRate = b.size === 'L' ? 30000 : b.size === 'M' ? 22500 : 15000;
    const rate =
      b.overdueFeePerHour && b.overdueFeePerHour > 0
        ? b.overdueFeePerHour
        : b.hourlyRate && b.hourlyRate > 0
          ? Math.round(b.hourlyRate * 1.5)
          : defaultRate;

    const endMs = parseServerTime(b.endAt);
    const overdueMinutes = Number.isFinite(endMs)
      ? Math.max(0, (Date.now() - endMs) / 60000 - grace)
      : 0;
    const fallbackHours = overdueMinutes > 0 ? Math.ceil(overdueMinutes / 60) : 0;
    const hours = b.overdueHours && b.overdueHours > 0 ? b.overdueHours : fallbackHours;

    const fee =
      b.currentOverdueFee != null && b.currentOverdueFee > 0
        ? b.currentOverdueFee
        : b.isOverdue
          ? hours * rate
          : 0;

    return { grace, rate, hours, fee };
  };

  const fetchBookings = async () => {
    try {
      const res = await getMyBookings(undefined, 1, 50);
      if (res.success && res.data?.items) {
        const items = res.data.items;
        setActiveBookings(items.filter(i => ['CONFIRMED', 'STORED', 'PENDING_PAYMENT'].includes(i.status)));
        setHistoryBookings(items.filter(i => ['COMPLETED', 'COMPLETED_MANUAL', 'CANCELLED', 'NO_SHOW', 'EXPIRED'].includes(i.status)));
      }
    } catch (error) {
      console.error('Failed to fetch bookings', error);
      showToast(t('Lỗi khi tải danh sách đơn hàng'));
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserGps({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => {},
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 }
    );
  }, []);

  const openQuickExtend = (booking: BookingListItemDto, hours = 3, autoPay = false) => {
    setSelectedBooking(booking);
    setQuickExtendHours(hours);
    setAutoStartExtendPayment(autoPay);
    setShowExtendModal(true);
  };

  // Evaluate smart distance-aware extension alerts & push browser notifications
  const smartAlerts = activeBookings
    .filter((b) => b.status === 'STORED' && !b.isOverdue && userGps && b.stationLatitude != null && b.stationLongitude != null)
    .map((b) => {
      const distKm = calcDistanceKm(userGps!.lat, userGps!.lng, b.stationLatitude!, b.stationLongitude!);
      const remainingMinutes = Math.max(0, Math.round((parseServerTime(b.endAt) - Date.now()) / 60000));
      const alert = evaluateSmartExtensionAlert({
        remainingMinutes,
        distanceKm: distKm,
        status: b.status,
        isOverdue: b.isOverdue,
        canExtend: b.canExtend ?? true,
        size: b.size,
        hourlyRate: b.hourlyRate,
        overdueFeePerHour: b.overdueFeePerHour,
      });
      return { booking: b, alert };
    })
    .filter((x) => x.alert.shouldAlert);

  useEffect(() => {
    smartAlerts.forEach(({ booking, alert }) => {
      void sendSmartExpiryBrowserNotification(
        booking.id,
        booking.stationName,
        alert.message,
        () => openQuickExtend(booking, alert.recommendedHours, true),
        false
      );
    });
  }, [activeBookings.length, userGps?.lat, userGps?.lng]);

  const activeHistoryFilterCount =
    (historyStatusFilter !== 'ALL' ? 1 : 0) +
    (historySizeFilter !== 'ALL' ? 1 : 0) +
    (historySort !== 'newest' ? 1 : 0);

  const isWithinLostItemWindow = (item: BookingListItemDto) => {
    if (!['COMPLETED', 'COMPLETED_MANUAL'].includes(item.status)) return false;
    const raw = item.checkedOutAt || item.endAt;
    if (!raw) return false;
    const checkoutMs = parseServerTime(raw);
    return Number.isFinite(checkoutMs) && Date.now() >= checkoutMs && Date.now() - checkoutMs <= 7 * 86400000;
  };

  const resetHistoryFilters = () => {
    setSearchQuery('');
    setHistoryStatusFilter('ALL');
    setHistorySizeFilter('ALL');
    setHistorySort('newest');
  };

  // Filter & sort history
  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = historyBookings.filter((item) => {
      if (q) {
        const hay = `${item.stationName} ${item.bookingCode} ${item.lockerCode ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (historyStatusFilter === 'COMPLETED') {
        if (!['COMPLETED', 'COMPLETED_MANUAL'].includes(item.status)) return false;
      } else if (historyStatusFilter === 'CANCELLED') {
        if (item.status !== 'CANCELLED') return false;
      } else if (historyStatusFilter === 'EXPIRED') {
        if (!['EXPIRED', 'NO_SHOW'].includes(item.status)) return false;
      }
      if (historySizeFilter !== 'ALL' && item.size !== historySizeFilter) return false;
      return true;
    });

    return [...list].sort((a, b) => {
      const ta = new Date(parseServerTime(a.startAt)).getTime();
      const tb = new Date(parseServerTime(b.startAt)).getTime();
      return historySort === 'newest' ? tb - ta : ta - tb;
    });
  }, [historyBookings, searchQuery, historyStatusFilter, historySizeFilter, historySort]);

  useEffect(() => {
    setHistoryPage(1);
  }, [searchQuery, historyStatusFilter, historySizeFilter, historySort]);

  const totalHistoryPages = Math.max(1, Math.ceil(filteredHistory.length / HISTORY_PAGE_SIZE));
  const safeHistoryPage = Math.min(historyPage, totalHistoryPages);
  const paginatedHistory = useMemo(() => {
    const start = (safeHistoryPage - 1) * HISTORY_PAGE_SIZE;
    return filteredHistory.slice(start, start + HISTORY_PAGE_SIZE);
  }, [filteredHistory, safeHistoryPage]);

  const totalActivePages = Math.max(1, Math.ceil(activeBookings.length / ACTIVE_PAGE_SIZE));
  const safeActivePage = Math.min(activePage, totalActivePages);
  const paginatedActive = useMemo(() => {
    const start = (safeActivePage - 1) * ACTIVE_PAGE_SIZE;
    return activeBookings.slice(start, start + ACTIVE_PAGE_SIZE);
  }, [activeBookings, safeActivePage]);

  const renderPaginationBar = (
    currentPage: number,
    totalPages: number,
    totalItems: number,
    pageSize: number,
    onPageChange: (page: number) => void,
    ariaLabel: string
  ) => {
    if (totalPages <= 1) return null;
    return (
      <nav aria-label={ariaLabel} className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-secondary font-medium">
          {t('Hiển thị {from}–{to} / {total} đơn', {
            from: (currentPage - 1) * pageSize + 1,
            to: Math.min(currentPage * pageSize, totalItems),
            total: totalItems,
          })}
        </p>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={currentPage <= 1}
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>{t('Trang trước')}</span>
          </button>
          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
            <button
              key={pageNum}
              type="button"
              onClick={() => onPageChange(pageNum)}
              aria-current={pageNum === currentPage ? 'page' : undefined}
              className={`h-8 min-w-[32px] px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                pageNum === currentPage
                  ? 'bg-primary-container text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {pageNum}
            </button>
          ))}
          <button
            type="button"
            disabled={currentPage >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{t('Trang sau')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </nav>
    );
  };

  return (
    <div className="bg-surface-bright text-on-surface font-body-md antialiased min-h-screen flex flex-col selection:bg-primary-container selection:text-white pb-12">
      {/* UNIFIED CUSTOMER HEADER */}
      <CustomerHeader
        currentPage="my-bookings"
        onNavigate={onNavigate}
      />

      {/* MAIN CANVAS */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 md:px-8 py-6 space-y-6">
        {/* Breadcrumb & Header Section */}
        <div className="space-y-4">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs font-semibold text-secondary">
            <button onClick={() => onNavigate('home')} className="link-target hover:text-primary transition-colors cursor-pointer">{t('Trang chủ')}</button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-on-surface font-semibold">{t('Đơn đặt chỗ của tôi')}</span>
          </nav>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight">{t('Tủ và đơn đặt chỗ của tôi')}</h1>
              <p className="text-sm text-secondary mt-1">{t('Quản lý các phiên gửi đồ đang diễn ra và xem biên lai đã qua')}</p>
            </div>
            {/* Action Button */}
            <div className="flex items-center gap-3">
              <button
                onClick={() => onNavigate('find-station')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-container text-white text-sm font-bold rounded-xl shadow-sm hover:bg-on-primary-fixed-variant transition-all active:scale-[0.98] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t('Đặt tủ mới')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* NOTICES & ALERTS SECTION */}
        <div className="space-y-3">
          {/* Smart Distance & ETA Alert + 1-Tap PayOS Upsell */}
          {smartAlerts.map(({ booking: b, alert }) => (
            <div key={`smart-eta-${b.id}`} className="p-4 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/50 dark:to-orange-950/35 border-2 border-amber-300 dark:border-amber-500/40 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-xs animate-fade-in-up">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs text-amber-950 dark:text-amber-200 font-extrabold">
                    {alert.title} · {t('Đơn #{code}', { code: b.bookingCode })}
                  </p>
                  <p className="text-xs text-amber-900 dark:text-amber-300 leading-relaxed">{alert.message}</p>
                  <p className="text-[11px] text-amber-800 dark:text-amber-300/90 font-semibold">
                    {t('Gia hạn +{hours}h chỉ {fee}đ · Tránh phí quá hạn {overdueFee}đ/h', {
                      hours: alert.recommendedHours,
                      fee: formatCurrency(alert.extensionFee),
                      overdueFee: formatCurrency(alert.effectiveOverdueFee),
                    })}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                <button
                  onClick={() => openQuickExtend(b, alert.recommendedHours, true)}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold rounded-xl transition-colors shadow-xs cursor-pointer active:scale-95 inline-flex items-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>{t('Gia hạn +{hours}h ngay (PayOS)', { hours: alert.recommendedHours })}</span>
                </button>
                <a
                  href={buildGoogleMapsDirectionsUrl({
                    userLat: userGps?.lat,
                    userLng: userGps?.lng,
                    stationLat: b.stationLatitude,
                    stationLng: b.stationLongitude,
                    stationName: b.stationName,
                    stationAddress: b.stationAddress,
                    travelMode: 'driving',
                  })}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-white hover:bg-amber-100/70 border border-amber-300 text-amber-950 text-xs font-bold rounded-xl transition-colors inline-flex items-center gap-1"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{t('Chỉ đường')}</span>
                </a>
              </div>
            </div>
          ))}

          {activeBookings.filter(b => b.status === 'STORED' && !b.isOverdue).map((b) => {
             const info = getEffectiveOverdueInfo(b);
             return (
             <div key={`notice-${b.id}`} className="p-4 rounded-xl bg-amber-50/90 border border-amber-200/80 flex items-start gap-3.5 shadow-xs">
               <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
               <div className="flex-1">
                 <p className="text-sm text-amber-900 font-bold">{t('Ngăn tủ {code} đang hoạt động', { code: b.lockerCode ?? '' })}</p>
                 <p className="text-sm text-amber-800 mt-0.5">{t('Có thể áp dụng thời gian ân hạn miễn phí. Xem chi tiết trong vé mở tủ.')}</p>
               </div>
               <button
                 onClick={() =>
                   alert(
                     t(
                       'Chính sách lưu trữ: Miễn phí {grace} phút ân hạn sau giờ kết thúc. Sau thời gian ân hạn, phí quá hạn là {rate} VND/giờ (làm tròn lên theo giờ).',
                       { grace: info.grace, rate: formatCurrency(info.rate) }
                     )
                   )
                 }
                 className="text-xs text-amber-900 underline hover:text-amber-950 self-center hidden sm:block cursor-pointer"
               >
                 {t('Xem chính sách')}
               </button>
             </div>
             );
          })}

          {/* Overdue Fee Notice (UC-T09) */}
          {activeBookings.filter(b => b.isOverdue).map((b) => {
            const overdueInfo = getEffectiveOverdueInfo(b);
            return (
            <div key={`overdue-${b.id}`} className="p-4 rounded-xl bg-red-50 border border-red-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs animate-fade-in-up">
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-900 font-bold">
                    {t('Đơn')} {b.bookingCode} {t('đã quá hạn')}
                  </p>
                  <p className="text-sm text-secondary">
                    {t('Tủ')} {b.lockerCode} ({b.stationName}{t('). Phí phát sinh thêm:')} <span className="font-semibold text-slate-900">{formatCurrency(overdueInfo.fee)} VND</span>
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setSelectedBooking(b);
                  setShowOverdueModal(true);
                }}
                className="self-end sm:self-auto px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-colors duration-150 shrink-0 shadow-xs cursor-pointer active:scale-95"
              >
                {t('Thanh toán phí quá hạn ngay')}
              </button>
            </div>
            );
          })}
        </div>

        {/* NAVIGATION TABS */}
        <div className="border-b border-outline-variant/30 flex gap-6">
          <button
            onClick={() => setActiveTab('active')}
            className={`pb-3 px-1 text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'active'
                ? 'text-primary-container border-b-2 border-primary-container'
                : 'text-secondary hover:text-slate-900'
            }`}
          >
            <span>{t('Đang hoạt động')}</span>
            <span className="px-2 py-0.5 rounded-full bg-primary-fixed text-primary text-xs font-bold">
              {activeBookings.length}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 px-1 text-sm font-bold flex items-center gap-2 cursor-pointer transition-colors ${
              activeTab === 'history'
                ? 'text-primary-container border-b-2 border-primary-container'
                : 'text-secondary hover:text-slate-900'
            }`}
          >
            <span>{t('Lịch sử')}</span>
            <span className="px-2 py-0.5 rounded-full bg-surface-container text-secondary text-xs">
              {historyBookings.length}
            </span>
          </button>
        </div>

        {/* TAB 1: CURRENTLY ACTIVE LOCKERS */}
        {activeTab === 'active' && activeBookings.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-slate-900">{t('Tủ đang sử dụng')}</h2>
                <span className="text-xs text-slate-500 uppercase tracking-wider">{t('· Cập nhật thời gian thực')}</span>
              </div>
              <span className="text-xs text-secondary font-medium">Auto-updated</span>
            </div>

            {/* Loop through Active Locker Cards */}
            {paginatedActive.map((booking) => {
              const start = parseServerTime(booking.startAt);
              const end = parseServerTime(booking.endAt);
              const now = Date.now();
              const total = end - start;
              const elapsed = now - start;
              const progress = Math.min(100, Math.max(0, (elapsed / total) * 100));

              return (
 <div key={booking.id} className="bg-white border-2 border-primary-container/70 rounded-2xl p-5 md:p-6 shadow-sm relative overflow-hidden">
                  <div className="absolute top-0 left-0 right-0 h-1 bg-primary-container"></div>
                  {/* Card Header Meta */}
                  <div className="flex flex-col md:flex-row md:items-center justify-between pb-5 border-b border-outline-variant/30 gap-3">
                    <div className="flex items-center flex-wrap gap-3">
                      {/* Status Badge */}
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs uppercase font-bold border ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : booking.status === 'STORED'
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                      }`}>
                        <span className={`w-2 h-2 rounded-full animate-pulse ${
                          booking.status === 'CONFIRMED' ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}></span>
                        {booking.status === 'CONFIRMED' ? t('ĐANG GIỮ CHỖ (30M HOLD)') : booking.status === 'STORED' ? t('ĐANG GỬI ĐỒ') : booking.status.replace('_', ' ')}
                      </span>
                      <div className="h-4 w-px bg-slate-200 hidden sm:block"></div>
                      {/* Compartment Details */}
                      <h3 className="text-lg text-slate-900 font-bold">
                        {booking.lockerCode ? t('Ngăn tủ {code}', { code: booking.lockerCode }) : t('Tự động gán tại Kiosk (Cỡ {size})', { size: booking.size })}
                      </h3>
                      <span className="text-xs text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-md font-semibold">
                        {booking.size === 'S' ? t('Cỡ nhỏ (S)') : booking.size === 'M' ? t('Cỡ vừa (M)') : t('Cỡ lớn (L)')}
                      </span>
                    </div>
                    {/* Booking ID */}
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-secondary font-medium">{t('Mã đặt chỗ:')}</span>
                      <span className="font-mono text-sm tracking-wider font-bold text-slate-900 bg-surface-container-low px-2.5 py-1 rounded-lg border border-outline-variant/40">
                        {booking.bookingCode}
                      </span>
                    </div>
                  </div>

                  {/* Card Grid Body: 3 Columns */}
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 py-6 border-b border-outline-variant/30">
                    {/* Column 1: Station Info (5 cols) */}
                    <div className="md:col-span-5 space-y-3">
                      <p className="text-xs uppercase tracking-wider text-secondary font-bold">{t('Trạm nhận & lấy đồ')}</p>
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-primary-container flex items-center justify-center shrink-0 mt-0.5 border border-blue-100">
                          <MapPin className="w-5 h-5" />
                        </div>
                        <div className="space-y-1">
                          <h4 className="text-sm text-slate-900 font-bold">{booking.stationName}</h4>
                          <p className="text-sm text-secondary">{booking.stationAddress || 'Main Hub Location'}</p>
                          {userGps && booking.stationLatitude != null && booking.stationLongitude != null && (() => {
                            const distKm = calcDistanceKm(userGps.lat, userGps.lng, booking.stationLatitude!, booking.stationLongitude!);
                            const eta = estimateTravelTime(distKm);
                            return (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-100 text-[11px] font-semibold text-blue-800 mt-1">
                                <Navigation className="w-3 h-3 text-blue-600 shrink-0" />
                                <span>
                                  {t('Cách bạn {dist} · 🛵 ~{drive}p / 🚶 ~{walk}p', {
                                    dist: formatDistance(distKm),
                                    drive: eta.drivingMinutes,
                                    walk: eta.walkingMinutes,
                                  })}
                                </span>
                              </div>
                            );
                          })()}
                          <div className="pt-1.5 flex items-center gap-3 text-xs text-primary-container font-semibold">
                            <a className="hover:underline flex items-center gap-1 min-h-11" href="#support" onClick={(e) => { e.preventDefault(); openSupport(); }}>
                              <Phone className="w-3.5 h-3.5" />
                              Hotline: 1900 1234
                            </a>
                            <span>·</span>
                            <span className="text-slate-500 font-normal">24/7 Guarded</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Column 2: Storage Timeline & Remaining Countdown (4 cols) */}
                    <div className="md:col-span-4 space-y-3 md:border-l md:border-r border-outline-variant/30 md:px-5">
                      <div className="flex items-center justify-between">
                        <p className="text-xs uppercase tracking-wider text-secondary font-bold">
                          {booking.status === 'CONFIRMED' ? t('Giữ chỗ trước khi gửi') : t('Thời gian lưu trữ')}
                        </p>
                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${
                          booking.status === 'CONFIRMED'
                            ? 'text-amber-800 bg-amber-100'
                            : booking.isOverdue 
                              ? 'text-rose-700 bg-rose-50' 
                              : 'text-primary-container bg-blue-50'
                        }`}>
                          {booking.status === 'CONFIRMED' ? t('GIỮ CHỖ 30 PHÚT') : (booking.isOverdue ? t('QUÁ HẠN') : t('ĐANG DÙNG'))}
                        </span>
                      </div>
                      <div>
                        {booking.status === 'CONFIRMED' ? (
                          <p className="text-sm text-amber-900 font-medium leading-relaxed bg-amber-50/80 p-2 rounded-lg border border-amber-200">
                            {t('Đang giữ chỗ tủ. Thời gian thuê')} <strong>{booking.durationHours || 1}h</strong> {t('chỉ bắt đầu tính khi bạn quét QR mở tủ tại trạm.')}
                          </p>
                        ) : (
                          <>
                            <p className="text-sm text-slate-900 font-semibold">
                              {new Date(parseServerTime(booking.checkedInAt || booking.startAt)).toLocaleString('vi-VN')} – {new Date(parseServerTime(booking.endAt)).toLocaleString('vi-VN')}
                            </p>
                            <p className="text-sm text-secondary">{t('{n} giờ gửi đồ', { n: booking.durationHours ?? 1 })}</p>
                          </>
                        )}
                      </div>
                      {/* Visual Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all duration-500 ${
                            booking.status === 'CONFIRMED'
                              ? 'bg-amber-500'
                              : booking.isOverdue 
                                ? 'bg-rose-500' 
                                : 'bg-primary-container'
                          }`} style={{ width: `${progress}%` }}></div>
                        </div>
                        <div className="flex justify-between text-xs text-slate-500">
                          <span>{booking.status === 'CONFIRMED' ? t('Bắt đầu: Đã xác nhận') : t('Bắt đầu: {time}', { time: new Date(parseServerTime(booking.checkedInAt || booking.startAt)).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) })}</span>
                          <span className={booking.status === 'CONFIRMED' ? 'text-amber-700 font-semibold' : 'text-blue-700 font-semibold'}>
                            {booking.status === 'CONFIRMED' ? t('Giữ chỗ 30 phút') : t('Hết hạn: {time}', { time: new Date(parseServerTime(booking.endAt)).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) })}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Column 3: Payment & Mini Key Preview (3 cols) */}
                    <div className="md:col-span-3 space-y-3 flex flex-col justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-wider text-secondary font-bold">{t('Thanh toán & vé mở tủ')}</p>
                        <p className="text-lg text-slate-900 font-bold mt-1">{formatCurrency(booking.baseAmount)} VND</p>
                        <p className="text-sm text-emerald-700 flex items-center gap-1 mt-0.5 font-medium">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                          Prepaid
                        </p>
                      </div>
                      {/* Mini QR Preview snippet */}
                      <div className="flex items-center gap-3 p-2 rounded-xl bg-surface-container-low border border-outline-variant/30">
                        <div className="w-10 h-10 bg-white p-1 rounded-lg border border-slate-200 flex items-center justify-center shrink-0">
                          <QrCode className="w-6 h-6 text-slate-900" />
                        </div>
                        <div className="overflow-hidden">
                          <p className="text-sm text-slate-900 font-bold truncate">{t('Quét nhanh tại kiosk')}</p>
                          <p className="text-sm text-secondary truncate font-mono">
                            PIN: {booking.status === 'PENDING_PAYMENT' ? t('Chờ thanh toán') : (booking.accessCode ? (booking.accessCode.replace(/\s+/g, '').length === 8 ? `${booking.accessCode.replace(/\s+/g, '').slice(0, 4)} ${booking.accessCode.replace(/\s+/g, '').slice(4)}` : booking.accessCode) : t('Chưa cấp'))}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Action Row */}
                  <div className="pt-5 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      {/* Primary CTA: View Digital Key */}
                      <button
                        onClick={() => onNavigate('booking-detail', { bookingId: booking.id })}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-container text-white text-sm font-bold rounded-xl shadow-sm hover:bg-on-primary-fixed-variant transition-colors cursor-pointer active:scale-95"
                      >
                        <QrCode className="w-4 h-4" />
                        <span>{t('Xem vé mở tủ (mã QR)')}</span>
                      </button>
                      {/* Offline Ticket Modal Trigger */}
                      <button
                        onClick={() => handleOpenOfflineModal(booking.id)}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-blue-50 hover:bg-blue-100/80 border border-blue-200 text-blue-900 text-sm font-semibold rounded-xl transition-all cursor-pointer active:scale-95"
                        title={t('Mở vé ngoại tuyến (kể cả khi mất sóng 4G/Wifi)')}
                      >
                        <WifiOff className="w-4 h-4 text-blue-700" />
                        <span>{t('Vé Offline')}</span>
                      </button>
                      {/* Outline Action: Extend Time */}
                      <button
                        onClick={() => openQuickExtend(booking, 3, false)}
                        disabled={!booking.canExtend}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 text-sm font-semibold rounded-xl transition-colors ${booking.canExtend ? 'text-slate-700 hover:bg-slate-50 cursor-pointer active:scale-95' : 'text-slate-500 opacity-50 cursor-not-allowed'}`}
                      >
                        <PlusCircle className={`w-4 h-4 ${booking.canExtend ? 'text-slate-500' : 'text-slate-300'}`} />
                        <span>{t('Gia hạn')}</span>
                      </button>
                      {/* Deep Link Google Maps Directions */}
                      <a
                        href={buildGoogleMapsDirectionsUrl({
                          userLat: userGps?.lat,
                          userLng: userGps?.lng,
                          stationLat: booking.stationLatitude,
                          stationLng: booking.stationLongitude,
                          stationName: booking.stationName,
                          stationAddress: booking.stationAddress,
                          travelMode: 'driving',
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold rounded-xl transition-colors cursor-pointer active:scale-95"
                      >
                        <Navigation className="w-4 h-4 text-primary" />
                        <span>{t('Chỉ đường đến Kiosk')}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                      </a>
                    </div>
                    {/* Danger Action: Cancel Booking */}
                    <div>
                      <button
                        onClick={() => {
                          setSelectedBooking(booking);
                          setShowCancelModal(true);
                        }}
                        className="link-target text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>{t('Hủy đặt chỗ')}</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
            {renderPaginationBar(
              safeActivePage,
              totalActivePages,
              activeBookings.length,
              ACTIVE_PAGE_SIZE,
              setActivePage,
              t('Phân trang đơn đang hoạt động')
            )}
          </section>
        )}

        {/* Empty state when active cancelled */}
        {activeTab === 'active' && activeBookings.length === 0 && (
          <div className="text-center py-12 bg-white rounded-2xl border border-outline-variant/30 p-8 space-y-3">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-500">
              <CheckCircle className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">{t('Chưa có tủ đang sử dụng')}</h3>
            <p className="text-sm text-secondary max-w-sm mx-auto">{t('Bạn chưa có phiên gửi đồ nào đang diễn ra.')}</p>
            <button
              onClick={() => onNavigate('find-station')}
              className="mt-2 px-5 py-2.5 bg-primary-container text-white text-xs font-bold rounded-xl shadow-xs hover:bg-on-primary-fixed-variant cursor-pointer"
            >
              {t('Tìm trạm & Đặt tủ ngay')}
            </button>
          </div>
        )}

        {/* TAB 2: PAST HISTORY */}
        {activeTab === 'history' && (
          <section className="space-y-4 pt-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{t('Lịch sử đặt chỗ gần đây')}</h2>
                <p className="text-sm text-secondary">{t('Các lần gửi đồ đã xác nhận, đã hoàn tất và hóa đơn điện tử')}</p>
              </div>
              {/* Search & Filter Controls */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-9 pl-9 pr-8 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-primary-container focus:border-primary-container bg-white w-full sm:w-72"
                    placeholder={t('Tìm theo trạm hoặc mã đơn...')}
                    type="text"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label={t('Xóa tìm kiếm')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setShowHistoryFilter((prev) => !prev)}
                  aria-expanded={showHistoryFilter}
                  className={`h-9 px-3 border rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
                    showHistoryFilter || activeHistoryFilterCount > 0
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{t('Bộ lọc')}</span>
                  {activeHistoryFilterCount > 0 && (
                    <span className="px-1.5 py-0.2 rounded-full bg-blue-600 text-white text-[10px] font-bold">
                      {activeHistoryFilterCount}
                    </span>
                  )}
                </button>
              </div>
            </div>

            {showHistoryFilter && (
              <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4">
                  {/* Status Filter */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-500 mr-1">{t('Trạng thái')}:</span>
                    {(
                      [
                        { id: 'ALL', label: t('Tất cả') },
                        { id: 'COMPLETED', label: t('Hoàn tất') },
                        { id: 'CANCELLED', label: t('Đã hủy') },
                        { id: 'EXPIRED', label: t('Hết hạn') },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setHistoryStatusFilter(opt.id)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          historyStatusFilter === opt.id
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Size Filter */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-500 mr-1">{t('Cỡ tủ')}:</span>
                    {(['ALL', 'S', 'M', 'L'] as const).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setHistorySizeFilter(sz)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          historySizeFilter === sz
                            ? 'bg-blue-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {sz === 'ALL' ? t('Tất cả') : sz}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between lg:justify-end gap-2.5">
                  <select
                    aria-label={t('Sắp xếp')}
                    value={historySort}
                    onChange={(e) => setHistorySort(e.target.value as 'newest' | 'oldest')}
                    className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="newest">{t('Mới nhất')}</option>
                    <option value="oldest">{t('Cũ nhất')}</option>
                  </select>
                  {(activeHistoryFilterCount > 0 || searchQuery.trim().length > 0) && (
                    <button
                      type="button"
                      onClick={resetHistoryFilters}
                      className="h-8 px-2.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                    >
                      {t('Xóa bộ lọc')}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Past Bookings List */}
            {filteredHistory.length === 0 ? (
              <div className="bg-white border border-outline-variant/30 rounded-2xl p-10 text-center space-y-2">
                <p className="text-sm font-bold text-slate-800">{t('Không tìm thấy đơn đặt chỗ phù hợp')}</p>
                <p className="text-xs text-secondary">{t('Thử thay đổi từ khóa hoặc bộ lọc trạng thái để xem lại lịch sử.')}</p>
                {(activeHistoryFilterCount > 0 || searchQuery.trim().length > 0) && (
                  <button
                    type="button"
                    onClick={resetHistoryFilters}
                    className="mt-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {t('Xóa bộ lọc')}
                  </button>
                )}
              </div>
            ) : (
            <>
            <div className="space-y-3">
              {paginatedHistory.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-outline-variant/30 rounded-2xl p-5 hover:border-slate-300 transition-all shadow-xs"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        ['COMPLETED', 'COMPLETED_MANUAL'].includes(item.status)
                          ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}>
                        {['COMPLETED', 'COMPLETED_MANUAL'].includes(item.status) ? <LockOpen className="w-5 h-5" /> : <Ban className="w-5 h-5" />}
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            ['COMPLETED', 'COMPLETED_MANUAL'].includes(item.status)
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-700'
                          }`}>
                            {item.status}
                          </span>
                          <button
                            type="button"
                            onClick={() => onNavigate('booking-detail', { bookingId: item.id })}
                            className="font-mono text-xs text-slate-900 font-bold hover:text-blue-600 hover:underline cursor-pointer"
                          >
                            {item.bookingCode}
                          </button>
                          <span className="text-xs text-slate-500">·</span>
                          <span className="text-xs text-secondary">{new Date(parseServerTime(item.startAt)).toLocaleDateString('vi-VN')}</span>
                        </div>
                        <h4 className="text-sm text-slate-900 font-bold">{item.stationName}</h4>
                        <p className="text-sm text-secondary">
                          Locker: {item.size === 'S' ? 'Small' : item.size === 'M' ? 'Medium' : 'Large'} ({item.lockerCode}) · Duration: {item.durationHours} Hours
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between lg:justify-end gap-6 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                      <div className="text-left lg:text-right">
                        <p className="text-xs text-secondary uppercase font-semibold">{t('Số tiền')}</p>
                        <p className={`text-sm font-bold ${item.status === 'CANCELLED' ? 'text-slate-500 line-through' : 'text-slate-900'}`}>
                          {formatCurrency(item.baseAmount)} VND
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {['COMPLETED', 'COMPLETED_MANUAL'].includes(item.status) && (
                          <>
                            <button
                              type="button"
                              onClick={() => onNavigate('booking-detail', { bookingId: item.id })}
                              className="px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                            >
                              {t('Chi tiết')}
                            </button>
                            {isWithinLostItemWindow(item) && (
                              <button
                                type="button"
                                onClick={() => onNavigate('booking-detail', { bookingId: item.id })}
                                className="px-3 py-2 bg-orange-50 border border-orange-200 text-orange-800 hover:bg-orange-100 text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                              >
                                <PackageSearch className="w-3.5 h-3.5 text-orange-600" />
                                <span>{t('Gửi báo quên đồ')}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setReviewBooking(item)}
                              className="px-3 py-2 bg-amber-50 border border-amber-200 text-amber-800 hover:bg-amber-100 text-xs font-semibold rounded-xl transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-400" />
                              <span>{t('Xem / Đánh giá')}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setReceiptBooking(item)}
                              className="px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                            >
                              {t('Xem biên lai / VAT')}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (item.stationId) {
                                  onNavigate('station-booking', {
                                    stationId: item.stationId,
                                    bookingData: {
                                      stationId: item.stationId,
                                      size: item.size,
                                    },
                                  });
                                } else {
                                  onNavigate('find-station');
                                }
                              }}
                              className="px-3.5 py-2 bg-surface-container-low text-primary-container hover:bg-blue-100 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                            >
                              {t('Đặt lại')}
                            </button>
                          </>
                        )}
                        {item.status === 'CANCELLED' && (
                          <>
                            <button
                              type="button"
                              onClick={() => onNavigate('booking-detail', { bookingId: item.id })}
                              className="px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                            >
                              {t('Chi tiết')}
                            </button>
                            <button
                              onClick={() => setCancelledDetailBooking(item)}
                              className="px-3.5 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                            >
                              {t('Chi tiết hủy đơn')}
                            </button>
                          </>
                        )}
                        {!['COMPLETED', 'COMPLETED_MANUAL', 'CANCELLED'].includes(item.status) && (
                          <button
                            type="button"
                            onClick={() => onNavigate('booking-detail', { bookingId: item.id })}
                            className="px-3 py-2 bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                          >
                            {t('Chi tiết')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {renderPaginationBar(
              safeHistoryPage,
              totalHistoryPages,
              filteredHistory.length,
              HISTORY_PAGE_SIZE,
              setHistoryPage,
              t('Phân trang lịch sử đặt chỗ')
            )}
            </>
            )}
          </section>
        )}
      </main>

      {/* OVERDUE PAYMENT MODAL (UC-T09) */}
      {showOverdueModal && selectedBooking && (() => {
        const selectedOverdue = getEffectiveOverdueInfo(selectedBooking);
        return (
        <div className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl border border-outline-variant/30 shadow-2xl p-6 space-y-5 animate-fade-in-up">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-rose-600" />
                <h3 className="text-base font-bold text-on-surface">{t('Thanh toán phí phạt quá hạn')}</h3>
              </div>
              <button onClick={() => !isPayingOverdue && setShowOverdueModal(false)} className="text-secondary hover:text-on-surface cursor-pointer">✕</button>
            </div>

            <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 space-y-1 text-xs">
              <p className="font-bold text-rose-900">{t('Đơn hàng')} {selectedBooking.bookingCode} {t('quá hạn')}</p>
              <p className="text-rose-700">{t('Trạm')} {selectedBooking.stationName} {t('· Ô tủ')} {selectedBooking.lockerCode}</p>
              <p className="text-rose-600">
                {t('Theo quy định: Sau {grace} phút ân hạn miễn phí, phí quá hạn là {rate} VND/giờ (làm tròn lên theo giờ).', {
                  grace: selectedOverdue.grace,
                  rate: formatCurrency(selectedOverdue.rate),
                })}
              </p>
            </div>

            <div className="bg-surface-container-low p-4 rounded-xl space-y-2 text-xs">
              {selectedOverdue.hours > 0 && (
                <div className="flex justify-between items-center text-slate-600 pb-2 border-b border-outline-variant/30">
                  <span>{t('Thời gian quá hạn tính phí:')}</span>
                  <span className="font-semibold text-slate-800">
                    {selectedOverdue.hours} {t('giờ')} × {formatCurrency(selectedOverdue.rate)} VND
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="font-semibold text-slate-700">{t('Tổng phí cần nộp:')}</span>
                <span className="font-mono text-xl font-extrabold text-rose-600">{formatCurrency(selectedOverdue.fee)} VND</span>
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                disabled={isPayingOverdue}
                onClick={() => setShowOverdueModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-outline-variant text-xs font-semibold text-secondary hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                {t('Để sau')}
              </button>
              <button
                disabled={isPayingOverdue}
                onClick={async () => {
                  setIsPayingOverdue(true);
                  try {
                    const res = await payOverdueFee(selectedBooking.id);
                    if (res.success && res.data) {
                      setShowOverdueModal(false);
                      setOverdueQrPayment(res.data);
                      setShowOverdueQrModal(true);
                    } else {
                      showToast(res.message || t('Có lỗi xảy ra khi tạo thanh toán phí phạt.'));
                      setShowOverdueModal(false);
                      void fetchBookings();
                    }
                  } catch (e: any) {
                    const errMsg = e?.response?.data?.message || t('Có lỗi xảy ra khi tạo thanh toán phí phạt.');
                    showToast(errMsg);
                    setShowOverdueModal(false);
                    void fetchBookings();
                  } finally {
                    setIsPayingOverdue(false);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
              >
                {isPayingOverdue ? t('Đang xử lý...') : t('Xác nhận thanh toán')}
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* IN-APP OVERDUE VIETQR MODAL */}
      {selectedBooking && (
        <OverdueQrPaymentModal
          isOpen={showOverdueQrModal}
          onClose={() => setShowOverdueQrModal(false)}
          paymentData={overdueQrPayment}
          bookingId={selectedBooking.id}
          bookingCode={selectedBooking.bookingCode}
          stationName={selectedBooking.stationName}
          lockerCode={selectedBooking.lockerCode}
          onPaid={async () => {
            showToast(t('Thanh toán phụ phí quá hạn thành công!'));
            await fetchBookings();
          }}
          onViewTicket={(id) => onNavigate('booking-detail', { bookingId: id })}
        />
      )}

      {/* OFFLINE TICKET PASS MODAL */}
      <OfflineTicketModal
        isOpen={isOfflineModalOpen}
        onClose={() => setIsOfflineModalOpen(false)}
        ticket={offlineTicket}
        isLoading={isLoadingOfflineTicket}
      />

      {/* EXTEND BOOKING MODAL (UC-T07 / UC-T14) */}
      {selectedBooking && (
        <ExtendBookingModal
          isOpen={showExtendModal}
          onClose={() => {
            setShowExtendModal(false);
            setAutoStartExtendPayment(false);
          }}
          bookingId={selectedBooking.id}
          bookingCode={selectedBooking.bookingCode}
          lockerCode={selectedBooking.lockerCode || `Size ${selectedBooking.size}`}
          size={selectedBooking.size}
          stationName={selectedBooking.stationName}
          startAt={selectedBooking.startAt}
          currentEndAt={selectedBooking.endAt}
          currentEndTime={new Date(parseServerTime(selectedBooking.endAt)).toLocaleString('vi-VN')}
          hourlyRate={selectedBooking.hourlyRate}
          maxHours={selectedBooking.maxHours}
          overdueFee={getEffectiveOverdueInfo(selectedBooking).fee}
          initialHours={quickExtendHours}
          autoCreatePayment={autoStartExtendPayment}
          onExtended={async () => {
            showToast('Gia hạn thời gian lưu trữ thành công!');
            await fetchBookings();
          }}
        />
      )}

      {/* CANCEL BOOKING MODAL (UC-T08) */}
      {selectedBooking && (
        <CancelBookingModal
          isOpen={showCancelModal}
          onClose={() => setShowCancelModal(false)}
          bookingId={selectedBooking.id}
          onSuccess={async (reason, _refundAmount, refundDestination) => {
            const res = await cancelBooking(selectedBooking.id, { reason, refundDestination });
            if (res.success) {
              showToast(t('Đã hủy đơn {code} thành công.', { code: selectedBooking.bookingCode }));
              setShowCancelModal(false);
              fetchBookings();
            } else {
              throw new Error(res.message || t('Lỗi khi hủy đơn hàng.'));
            }
          }}
          bookingCode={selectedBooking.bookingCode}
          lockerCode={selectedBooking.lockerCode}
          stationName={selectedBooking.stationName}
          paidAmount={selectedBooking.baseAmount}
        />
      )}

      {/* CANCELLATION DETAILS MODAL */}
      {cancelledDetailBooking && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl border border-outline-variant/30 shadow-2xl p-6 space-y-5 animate-fade-in-up">
            <div className="flex items-center justify-between border-b border-outline-variant/30 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 border border-rose-100">
                  <Ban className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-on-surface">{t('Hủy & hoàn tiền')}</h3>
                  <p className="text-sm text-secondary font-mono">#{cancelledDetailBooking.bookingCode}</p>
                </div>
              </div>
              <button 
                onClick={() => setCancelledDetailBooking(null)} 
                className="w-8 h-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-secondary hover:text-slate-900 transition-colors cursor-pointer text-sm font-bold"
              >
                ✕
              </button>
            </div>

            {/* Calculation according to BR-T06 */}
            {(() => {
              const start = parseServerTime(cancelledDetailBooking.startAt);
              const created = parseServerTime(cancelledDetailBooking.createdAt);
              const hoursBeforeStart = (start - created) / 3600000;
              
              let refundRate = 0;
              let policyLabel = 'Non-refundable (Immediate Storage)';
              if (hoursBeforeStart > 2) {
                refundRate = 1.0;
                policyLabel = '100% Full Refund (> 2 hours notice)';
              } else if (hoursBeforeStart > 0) {
                refundRate = 0.5;
                policyLabel = '50% Partial Refund (< 2 hours notice)';
              }

              const refundAmount = cancelledDetailBooking.baseAmount * refundRate;
              const isRefunded = refundAmount > 0;

              return (
                <>
                  {/* Cancellation Status Details */}
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-secondary font-medium">{t('Trạng thái')}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${isRefunded ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-800'}`}>
                        {isRefunded ? t('ĐÃ HỦY & HOÀN TIỀN') : t('ĐÃ HỦY (KHÔNG HOÀN TIỀN)')}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary font-medium">{t('Trạm')}</span>
                      <span className="font-semibold text-slate-900 text-right max-w-[200px] truncate">{cancelledDetailBooking.stationName}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-secondary font-medium">{t('Hình thức đặt')}</span>
                      <span className="font-semibold text-slate-900">
                        {hoursBeforeStart <= 0.1 ? t('Gửi ngay') : t('Đặt lịch trước')}
                      </span>
                    </div>
                  </div>

                  {/* Refund Breakdown */}
                  <div className="bg-surface-container-low p-4 rounded-xl space-y-2 text-xs border border-blue-100">
                    <div className="flex justify-between items-center text-slate-600">
                      <span>{t('Số tiền đã thanh toán:')}</span>
                      <span className="font-semibold text-slate-900">{formatCurrency(cancelledDetailBooking.baseAmount)} VND</span>
                    </div>
                    <div className="flex justify-between items-center text-secondary">
                      <span>{t('Chính sách hủy:')}</span>
                      <span className="font-bold text-slate-900">{policyLabel}</span>
                    </div>
                    <div className="pt-2 border-t border-blue-200/60 flex justify-between items-center">
                      <span className="font-bold text-slate-800">{t('Tổng đã hoàn:')}</span>
                      <span className={`font-mono text-lg font-extrabold ${isRefunded ? 'text-emerald-700' : 'text-slate-500'}`}>
                        {formatCurrency(refundAmount)} VND
                      </span>
                    </div>
                  </div>

                  {/* Refund Method Note */}
                  <div className={`text-xs p-3 rounded-xl flex items-start gap-2.5 border ${isRefunded ? 'bg-emerald-50 border-emerald-200 text-on-surface-variant' : 'bg-amber-50 border-amber-200 text-amber-900'}`}>
                    {isRefunded ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span className="leading-relaxed">
                          {t('Tiền hoàn đã được chuyển về tài khoản ngân hàng của bạn qua PayOS. Thường hiển thị sau 1–5 phút.')}
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                        <span className="leading-relaxed">
                          Immediate storage reservations or cancellations requested after the scheduled start time are non-refundable according to our service terms.
                        </span>
                      </>
                    )}
                  </div>
                </>
              );
            })()}

            <div className="pt-2">
              <button
                onClick={() => setCancelledDetailBooking(null)}
                className="w-full py-2.5 rounded-xl bg-primary-container hover:bg-on-primary-fixed-variant text-white text-xs font-bold transition-all shadow-xs cursor-pointer active:scale-95"
              >
                {t('Đóng biên lai')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-on-surface text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 z-50 flex items-center gap-2 animate-fade-in-up">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* RECEIPT / VAT MODAL */}
      {receiptBooking && (
        <ReceiptVatModal
          booking={receiptBooking}
          onClose={() => setReceiptBooking(null)}
        />
      )}

      {/* REVIEW MODAL (View or Submit Review from History) */}
      {reviewBooking && (
        <div
          className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReviewBooking(null)}
        >
          <div
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-outline-variant/30 p-4 sm:p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-mono font-bold text-slate-600">
                #{reviewBooking.bookingCode} · {reviewBooking.stationName}
              </p>
              <button
                type="button"
                onClick={() => setReviewBooking(null)}
                aria-label={t('Đóng')}
                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <StationReviewPanel
              bookingId={reviewBooking.id}
              status={reviewBooking.status}
              stationName={reviewBooking.stationName}
            />
          </div>
        </div>
      )}

      <CustomerFooter onNavigate={onNavigate} />
    </div>
  );
};

export default MyBookingsPage;
