import { openLegal, openSupport } from '../utils/contact';
import React, { useState, useEffect } from 'react';
import {
  Check,
  DoorOpen,
  MapPin,
  Luggage,
  Clock,
  Verified,
  Info,
  User,
  MessageSquare,
  Mail,
  Copy,
  CheckCircle,
  Lock,
  ExternalLink,
  RefreshCw,
  CreditCard,
  QrCode,
  ArrowRight
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getBookingById, syncPayment } from '../api/bookingService';
import CustomerHeader from '../components/layout/CustomerHeader';
import { useT } from '../i18n';

interface BookingPaymentPageProps {
  onNavigate: (page: string, props?: any) => void;
  bookingData?: {
    stationId?: string;
    stationName?: string;
    stationAddress?: string;
    size?: 'S' | 'M' | 'L';
    duration?: number;
    bookingMode?: 'NOW' | 'SCHEDULE';
    dropOffDate?: string;
    dropOffTime?: string;
    storageDate?: string;
    originalAmount?: number;
    discountAmount?: number;
    voucherCode?: string;
    amount?: number;
    paymentUrl?: string;
    bookingId?: string;
    bookingCode?: string;
    orderCode?: number;
    paymentExpiresAt?: string;
    qrCode?: string;
    accountNumber?: string;
    accountName?: string;
    bin?: string;
  };
}

const BookingPaymentPage: React.FC<BookingPaymentPageProps> = ({ onNavigate, bookingData }) => {
    const t = useT();
  // Lấy thông tin user đăng nhập nếu có
  const savedUser = JSON.parse(localStorage.getItem('smartlocker_user') || '{}');
  const [liveBooking, setLiveBooking] = useState<any>(null);

  const searchParamsInit = new URLSearchParams(window.location.search);
  const effectiveBookingId = bookingData?.bookingId || searchParamsInit.get('bookingId') || undefined;

  const stationName = bookingData?.stationName || liveBooking?.stationName || 'SmartLocker Station';
  const stationAddress = bookingData?.stationAddress || liveBooking?.stationAddress || '';
  const size = bookingData?.size || liveBooking?.size || 'M';
  const duration = bookingData?.duration || liveBooking?.durationHours || 3;
  const amount = bookingData?.amount || liveBooking?.baseAmount || 45000;
  const discountAmount = bookingData?.discountAmount || 0;
  const originalAmount = bookingData?.originalAmount || (discountAmount > 0 ? amount + discountAmount : amount);
  const voucherCode = bookingData?.voucherCode;
  const storageDate = bookingData?.storageDate || t('Hôm nay');
  const dropOffTime = bookingData?.dropOffTime || '14:00';

  // Điều hướng quay lại Bước 1 mà giữ nguyên toàn bộ lựa chọn cũ
  const handleBackToStep1 = () => {
    onNavigate('station-booking', {
      stationId: bookingData?.stationId,
      bookingData: {
        ...bookingData,
        stationId: bookingData?.stationId,
        size: bookingData?.size || size,
        duration: bookingData?.duration || duration,
        bookingMode: bookingData?.bookingMode || (bookingData?.storageDate === 'Right Now' || bookingData?.storageDate === t('Ngay bây giờ') ? 'NOW' : 'SCHEDULE'),
        dropOffDate: bookingData?.dropOffDate,
        dropOffTime: bookingData?.dropOffTime || dropOffTime,
      }
    });
  };

  const travelerName = savedUser.fullName || t('Nguyễn Văn A');
  const travelerPhone = savedUser.phone || '0901 234 567';
  const travelerEmail = savedUser.email || 'nguyenvana@gmail.com';

  const orderCode = bookingData?.bookingCode || 'BK' + Math.floor(10000000 + Math.random() * 90000000).toString().substring(0, 8);

  const qrCodeData = bookingData?.qrCode;
  const accountNumber = bookingData?.accountNumber;
  const accountName = bookingData?.accountName;
  const bin = bookingData?.bin;

  const getBankName = (b?: string) => {
    switch (b) {
      case '970422': return t('MB Bank (Ngân hàng Quân Đội)');
      case '970436': return 'Vietcombank';
      case '970407': return 'Techcombank';
      case '970415': return 'VietinBank';
      case '970418': return 'BIDV';
      case '970416': return 'ACB';
      case '970423': return 'TPBank';
      case '970432': return 'VPBank';
      default: return t('Ngân hàng đối tác PayOS');
    }
  };

  // VietQR URL mẫu tùy biến SmartLocker (có logo ở tâm, Napas, MoMo, VNPAY)
  const vietQrImgUrl = (bin && accountNumber)
    ? `https://img.vietqr.io/image/${bin}-${accountNumber}-e4hph02.png?amount=${amount}&addInfo=${encodeURIComponent('Dat tu ' + orderCode)}&accountName=${encodeURIComponent(accountName || '')}`
    : null;

  const maskAccountNumber = (acc?: string) => {
    if (!acc) return t('Xem trên mã QR');
    if (acc.length <= 6) return acc;
    return `${acc.substring(0, 4)} •••• ${acc.substring(acc.length - 4)}`;
  };

  const [useFallbackQr, setUseFallbackQr] = useState(false);

  // Đếm ngược thời gian giữ chỗ
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  useEffect(() => {
    const calculateTimeLeft = () => {
      if (!bookingData?.paymentExpiresAt) return 600;
      const diff = new Date(bookingData.paymentExpiresAt).getTime() - new Date().getTime();
      return Math.max(0, Math.floor(diff / 1000));
    };

    setSecondsLeft(calculateTimeLeft());

    const timer = setInterval(() => {
      setSecondsLeft(calculateTimeLeft());
    }, 1000);
    return () => clearInterval(timer);
  }, [bookingData?.paymentExpiresAt]);

  const formatTimer = (totalSec: number) => {
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val);
  };

  // Toast thông báo
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(t('Đã sao chép {label}: {text}', { label, text }));
  };

  // Trạng thái modal thành công
  const [showSuccessModal, setShowSuccessModal] = useState<boolean>(false);
  const [agreedTerms, setAgreedTerms] = useState<boolean>(true);
  const [successData, setSuccessData] = useState<{ lockerCode?: string | null; accessCode?: string } | null>(null);

  // Trạng thái kiểm tra thủ công
  const [isCheckingStatus, setIsCheckingStatus] = useState<boolean>(false);

  // Polling tự động kiểm tra trạng thái thanh toán mỗi 1.5 giây
  useEffect(() => {
    if (!effectiveBookingId) return;

    const checkOnce = async () => {
      try {
        const res = await getBookingById(effectiveBookingId);
        if (res.success && res.data) {
          setLiveBooking(res.data);
          if (res.data.status === 'CONFIRMED' || res.data.status === 'STORED' || res.data.status === 'CHECKED_IN') {
            setSuccessData({
              lockerCode: res.data.lockerCode || null,
              accessCode: res.data.accessCode || res.data.passcode || ''
            });
            onNavigate('booking-detail', { bookingId: effectiveBookingId });
            return true;
          } else if (res.data.status !== 'PENDING_PAYMENT') {
            return true;
          }
        }
      } catch (error) {
        console.error('Polling payment error:', error);
      }
      return false;
    };

    checkOnce();
    const interval = setInterval(async () => {
      const done = await checkOnce();
      if (done) clearInterval(interval);
    }, 1500);

    return () => clearInterval(interval);
  }, [effectiveBookingId]);

  // Lấy orderCode dạng số từ bookingData hoặc URL param nếu có
  const searchParams = new URLSearchParams(window.location.search);
  const urlOrderCode = searchParams.get('orderCode');
  const payosNumericOrderCode = bookingData?.orderCode || (urlOrderCode ? Number(urlOrderCode) : undefined);

  // Hàm kiểm tra thanh toán ngay khi người dùng bấm nút
  const handleCheckPaymentNow = async () => {
    if (!bookingData?.bookingId) {
      showToast(t('Không có mã đơn để kiểm tra.'));
      return;
    }
    setIsCheckingStatus(true);
    try {
      // 1. Nếu có orderCode số, chủ động gọi syncPayment đối soát với PayOS
      if (payosNumericOrderCode) {
        try {
          await syncPayment(payosNumericOrderCode);
        } catch (syncErr) {
          console.warn('Sync payment warning:', syncErr);
        }
      }

      // 2. Lấy thông tin đơn hàng (Backend cũng tự động đối soát với PayOS nếu đang PENDING)
      const res = await getBookingById(bookingData.bookingId);
      if (res.success && res.data) {
        if (res.data.status === 'CONFIRMED' || res.data.status === 'STORED' || res.data.status === 'CHECKED_IN') {
          setSuccessData({
            lockerCode: res.data.lockerCode || null,
            accessCode: res.data.accessCode || res.data.passcode || ''
          });
          onNavigate('booking-detail', { bookingId: effectiveBookingId });
        } else if (res.data.status === 'NO_SHOW') {
          showToast(t('Đơn đã bị huỷ do quá hạn đến nhận tủ (No Show). Vui lòng kiểm tra Lịch sử đơn.'));
        } else if (res.data.status === 'CANCELLED') {
          showToast(t('Đơn đặt tủ đã bị huỷ.'));
        } else if (res.data.status === 'EXPIRED') {
          showToast(t('Đơn đặt tủ đã hết hạn sử dụng.'));
        } else {
          showToast(t('Chưa nhận được giao dịch hoặc đang xử lý. Vui lòng thử lại sau vài giây.'));
        }
      } else {
        showToast(t('Chưa ghi nhận thanh toán. Vui lòng thử lại sau vài giây.'));
      }
    } catch (error) {
      showToast(t('Lỗi khi kiểm tra. Vui lòng thử lại sau.'));
    } finally {
      setIsCheckingStatus(false);
    }
  };

  // Tự động kiểm tra ngay khi mở trang nếu phát hiện redirect từ PayOS thành công
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const status = params.get('status');
    if (code === '00' || status === 'PAID') {
      handleCheckPaymentNow();
    }
  }, [bookingData?.bookingId]);

  const handleOpenPayOS = () => {
    if (bookingData?.paymentUrl) {
      window.open(bookingData.paymentUrl, '_blank');
    } else {
      showToast(t('Chưa có liên kết thanh toán PayOS.'));
    }
  };

  // Giá trị chuỗi mã QR để render
  const effectiveQrCode = qrCodeData || bookingData?.paymentUrl || `https://pay.payos.vn/web/${orderCode}`;

  return (
    <div className="bg-slate-50 text-slate-900 min-h-screen flex flex-col justify-between selection:bg-blue-100 selection:text-blue-900 pb-12">
      {/* UNIFIED CUSTOMER HEADER */}
      <CustomerHeader
        currentPage="booking-payment"
        onNavigate={onNavigate}
      />

      {/* MAIN CONTENT */}
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 w-full">
        {/* STEP PROGRESS BAR */}
        <nav aria-label={t('Tiến trình đặt tủ')} className="mb-6 md:mb-8 bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
          <div className="grid grid-cols-3 gap-2 sm:gap-4 items-center">
            {/* Bước 1 */}
            <button
              onClick={handleBackToStep1}
              className="flex items-center gap-2 sm:gap-3 text-left group cursor-pointer"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0 group-hover:bg-emerald-100 transition-colors">
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs uppercase font-bold text-slate-500 tracking-wider">{t('Bước 1')}</span>
                <span className="text-sm font-semibold text-slate-700 truncate group-hover:text-blue-600 transition-colors">
                  {t('Chọn trạm & Tủ')}
                </span>
              </div>
            </button>

            {/* Bước 2 (Hiện tại) */}
            <div className="flex items-center gap-2 sm:gap-3 border-x border-slate-200 px-2 sm:px-4">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-sm shadow-blue-500/30">
                2
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs uppercase font-bold text-blue-600 tracking-wider">{t('Bước 2 (Đang thực hiện)')}</span>
                <span className="text-sm font-bold text-blue-600 truncate">{t('Thanh toán PayOS')}</span>
              </div>
            </div>

            {/* Bước 3 */}
            <div className="flex items-center gap-2 sm:gap-3 justify-end sm:justify-start opacity-70">
              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 border border-slate-200 flex items-center justify-center font-bold text-xs shrink-0">
                3
              </div>
              <div className="hidden sm:flex flex-col min-w-0">
                <span className="text-xs uppercase font-bold text-slate-500 tracking-wider">{t('Bước 3')}</span>
                <span className="text-sm font-medium text-slate-500 truncate">{t('Nhận mã mở tủ')}</span>
              </div>
            </div>
          </div>
        </nav>

        {/* CỘT ĐÔI CÂN XỨNG: BÊN TRÁI THÔNG TIN ĐƠN, BÊN PHẢI MÃ VIETQR PAYOS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* CỘT TRÁI (5 CỘT): CHI TIẾT ĐƠN HÀNG */}
          <section className="lg:col-span-5 space-y-5">
            {/* Card 1: Tóm tắt đơn đặt */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                    <DoorOpen className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">{t('Thông tin đặt tủ')}</h2>
                    <span className="text-xs text-slate-500">{t('Mã đơn:')} <strong className="font-mono text-slate-800">{orderCode}</strong></span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleBackToStep1}
                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded-lg border border-blue-200 transition-colors cursor-pointer"
                  >
                    {t('Thay đổi')}
                  </button>
                  <span className="bg-amber-50 text-amber-700 text-xs font-bold uppercase tracking-wide px-2.5 py-1 rounded-md border border-amber-200">
                    {t('Chờ thanh toán')}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {/* Trạm lưu trữ */}
                <div className="flex items-start gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                  <MapPin className="text-blue-600 w-5 h-5 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{stationName}</h3>
                    <p className="text-sm text-slate-500 mt-1 leading-relaxed">{stationAddress}</p>
                  </div>
                </div>

                {/* Ngăn tủ đã chọn */}
                <div className="border border-slate-200 rounded-xl p-3.5 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100 shrink-0">
                      <Luggage className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {size === 'S' ? t('Ngăn Nhỏ (S)') : size === 'M' ? t('Ngăn Vừa (M)') : t('Ngăn Lớn (L)')}
                        </span>
                        <span className="bg-emerald-50 text-emerald-700 text-xs font-bold uppercase px-2 py-0.5 rounded border border-emerald-200">
                          {size === 'S' ? t('Balo / Túi xách') : size === 'M' ? t('Vali xách tay') : t('Vali ký gửi')}
                        </span>
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">
                        {size === 'S'
                          ? t('Kích thước: 45 x 45 x 65 cm')
                          : size === 'M'
                          ? t('Kích thước: 65 x 45 x 65 cm')
                          : t('Kích thước: 95 x 55 x 65 cm')}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xs font-semibold text-slate-500 block">{t('Số ô tủ')}</span>
                    <span className="text-xs text-blue-600 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-100">
                      {t('Cấp tự động')}
                    </span>
                  </div>
                </div>

                {/* Thời gian lưu trữ */}
                <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200/80">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">{t('Thời lượng')}</span>
                    <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5 mt-1">
                      <Clock className="w-3.5 h-3.5 text-blue-600" />
                      {duration} {t('Giờ')}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">{t('Khung giờ sử dụng')}</span>
                    <span className="text-xs font-bold text-slate-900 mt-1 block">
                      {storageDate}, {dropOffTime}
                    </span>
                  </div>
                </div>

                {/* Chi tiết thanh toán */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span>{t('Phí thuê tủ (')}{duration} {t('giờ)')}</span>
                    <span className="font-mono font-medium text-slate-900">
                      {formatCurrency(originalAmount)} ₫
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between items-center text-xs text-emerald-700 font-semibold">
                      <span className="flex items-center gap-1.5">
                        {t('Voucher giảm giá')}
                        {voucherCode && (
                          <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-1.5 py-0.5 rounded font-mono text-xs font-bold">
                            {voucherCode}
                          </span>
                        )}
                      </span>
                      <span className="font-mono font-bold text-emerald-600">
                        -{formatCurrency(discountAmount)} ₫
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span className="flex items-center gap-1.5">
                      {t('Bảo hiểm an toàn hành lý')}
                      <Verified className="w-3.5 h-3.5 text-emerald-600" />
                    </span>
                    <span className="text-emerald-600 font-medium">{t('Đã bao gồm (0 ₫)')}</span>
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-600">
                    <span>{t('Mã khóa điện tử & Thông báo Email')}</span>
                    <span className="text-emerald-600 font-medium">{t('Miễn phí')}</span>
                  </div>

                  {/* Tổng tiền */}
                  <div className="pt-3 border-t border-slate-200 flex justify-between items-baseline">
                    <div>
                      <span className="text-sm font-bold text-slate-900">{t('Tổng thanh toán')}</span>
                      <span className="block text-xs text-slate-500">{t('Đã bao gồm thuế GTGT (VAT)')}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono text-2xl font-extrabold text-blue-600 tracking-tight">
                        {formatCurrency(amount)}
                      </span>
                      <span className="text-sm font-bold text-slate-700 ml-1">₫</span>
                    </div>
                  </div>
                </div>

                {/* Ghi chú nhận ô tủ */}
                <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-3 flex items-start gap-2.5">
                  <Info className="text-blue-600 w-4 h-4 mt-0.5 shrink-0" />
                  <p className="text-sm text-blue-900 leading-relaxed">
                    {t('Sau khi thanh toán thành công, hệ thống sẽ')} <strong>{t('giữ chỗ tủ cho bạn trong 30 phút')}</strong> {t('để bạn di chuyển đến trạm. Thời gian thuê')} <strong>{duration} {t('giờ')}</strong> {t('chỉ bắt đầu tính từ lúc bạn mở tủ tại trạm.')}
                  </p>
                </div>
              </div>
            </div>

            {/* Card 2: Thông tin liên hệ khách hàng */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-2">
                  <User className="text-blue-600 w-4 h-4" />
                  <h3 className="text-sm font-bold text-slate-900">{t('Thông tin người sử dụng')}</h3>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 sm:col-span-2">
                  <span className="text-slate-500 block text-xs">{t('Họ và tên người sử dụng')}</span>
                  <span className="font-bold text-slate-800 mt-0.5 block truncate">{travelerName}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 block text-xs flex items-center gap-1">
                    <MessageSquare className="w-3 h-3 text-emerald-600" />
                    {t('Số điện thoại nhận mã')}
                  </span>
                  <span className="font-mono font-bold text-slate-800 mt-0.5 block">{travelerPhone}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                  <span className="text-slate-500 block text-xs flex items-center gap-1">
                    <Mail className="w-3 h-3 text-blue-600" />
                    {t('Email nhận biên lai')}
                  </span>
                  <span className="font-medium text-slate-800 mt-0.5 block truncate">{travelerEmail}</span>
                </div>
              </div>
            </div>

            {/* Card 3: Điều khoản & Cam kết */}
            <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-2.5">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  checked={agreedTerms}
                  onChange={(e) => setAgreedTerms(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  type="checkbox"
                />
                <span className="text-xs text-slate-700 leading-snug">
                  {t('Tôi đồng ý với')} <span className="text-blue-600 font-semibold hover:underline">{t('Điều khoản dịch vụ')}</span> &amp;{' '}
                  <span className="text-blue-600 font-semibold hover:underline">{t('Chính sách sử dụng tủ SmartLocker')}</span>.
                </span>
              </label>
              <div className="text-xs text-slate-500 leading-relaxed pl-6 space-y-1">
                <p>• <strong>{t('Hủy miễn phí:')}</strong> {t('Được hỗ trợ hủy trước 2 giờ so với thời điểm nhận tủ.')}</p>
                <p>• <strong>{t('An toàn:')}</strong> {t('Nghiêm cấm lưu trữ chất dễ cháy nổ, đồ tươi sống hoặc hàng cấm.')}</p>
              </div>
            </div>
          </section>

          {/* CỘT PHẢI (7 CỘT): MÃ VIETQR TRỰC TIẾP CỦA PAYOS */}
          <section className="lg:col-span-7 space-y-5">
            {/* Thanh đếm ngược giữ chỗ */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-xs flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm text-amber-900 font-bold">
                    {t('Vị trí ngăn tủ đang được giữ chỗ trong:')}{' '}
                    <span className="font-mono text-amber-900 font-extrabold text-sm sm:text-base bg-white/90 px-2 py-0.5 rounded border border-amber-300">
                      {formatTimer(secondsLeft)}
                    </span>
                  </p>
                  <p className="text-sm text-amber-800/80 mt-0.5">
                    {t('Sau thời gian này, ô tủ sẽ tự động được giải phóng nếu chưa nhận được thanh toán.')}
                  </p>
                </div>
              </div>
            </div>

            {/* Thẻ thanh toán VietQR PayOS trung tâm */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 shadow-sm">
              {/* Header Cổng Thanh toán */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20 shrink-0">
                    <QrCode className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">{t('Thanh toán qua PayOS')}</h2>
                      <span className="bg-blue-100 text-blue-700 font-bold text-xs px-2 py-0.5 rounded">{t('Cổng bảo mật')}</span>
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {t('Quét mã QR bằng ứng dụng của hơn 40+ ngân hàng hoặc ví điện tử')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 self-start sm:self-center shrink-0">
                  <span className="bg-[#003B7A] text-white font-bold text-xs px-2 py-1 rounded shadow-xs">VIETQR</span>
                  <span className="bg-[#D9251D] text-white font-bold text-xs px-2 py-1 rounded shadow-xs">NAPAS 247</span>
                </div>
              </div>

              {/* KHUNG HIỂN THỊ MÃ VIETQR CHUẨN PAYOS */}
 <div className="my-5 flex flex-col items-center justify-center p-5 bg-surface-bright rounded-2xl border border-slate-200">
                <div className="p-3.5 bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center">
                  {vietQrImgUrl && !useFallbackQr ? (
                    <img loading="lazy" decoding="async"
                      src={vietQrImgUrl}
                      alt="VietQR PayOS"
                      className="w-60 sm:w-64 h-auto rounded-xl object-contain"
                      onError={() => setUseFallbackQr(true)}
                    />
                  ) : (
                    <div className="p-3 bg-white rounded-xl">
                      <QRCodeSVG
                        value={effectiveQrCode}
                        size={220}
                        level="M"
                        includeMargin={false}
                      />
                    </div>
                  )}
                </div>

                {/* Số tiền và hướng dẫn dưới QR */}
                <div className="mt-3 text-center space-y-1">
                  <div className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 px-3.5 py-1 rounded-full border border-emerald-200 text-xs font-bold">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('Số tiền chính xác:')} {formatCurrency(amount)} ₫</span>
                  </div>
                  <p className="text-sm text-slate-600 font-medium">
                    {t('Mở app ngân hàng ➔ Chọn')} <strong>{t('Quét mã QR')}</strong> {t('để chuyển khoản tự động')}
                  </p>
                </div>
              </div>

              {/* THÔNG TIN CHUYỂN KHOẢN THỰC TẾ CỦA PAYOS (NẾU CẦN CHUYỂN KHOẢN THỦ CÔNG) */}
              <div className="bg-slate-50 rounded-xl border border-slate-200 divide-y divide-slate-200/80 text-xs mb-5">
                <div className="p-3 flex items-center justify-between gap-2">
                  <span className="text-slate-500">{t('Ngân hàng thụ hưởng:')}</span>
                  <span className="font-bold text-slate-900">{getBankName(bin)}</span>
                </div>

                <div className="p-3 flex items-center justify-between gap-2">
                  <span className="text-slate-500">{t('Số tài khoản:')}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {maskAccountNumber(accountNumber)}
                    </span>
                    {accountNumber && (
                      <button
                        onClick={() => handleCopy(accountNumber, t('Số tài khoản'))}
                        className="bg-white hover:bg-slate-100 border border-slate-300 text-blue-600 font-semibold px-2 py-0.5 rounded text-xs flex items-center gap-1 transition-colors active:scale-95"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{t('Sao chép')}</span>
                      </button>
                    )}
                  </div>
                </div>

                {accountName && (
                  <div className="p-3 flex items-center justify-between gap-2">
                    <span className="text-slate-500">{t('Tên người nhận:')}</span>
                    <span className="font-bold text-slate-900 uppercase font-mono">{accountName}</span>
                  </div>
                )}

                <div className="p-3 flex items-center justify-between gap-2 bg-blue-50/50">
                  <div>
                    <span className="text-blue-900 font-semibold block">{t('Nội dung chuyển khoản:')}</span>
                    <span className="text-xs text-blue-700/80">{t('Bắt buộc để hệ thống tự động nhận diện')}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-extrabold text-blue-700 bg-white px-2 py-1 rounded border border-blue-200">
                      Dat tu {orderCode}
                    </span>
                    <button
                      onClick={() => handleCopy(`Dat tu ${orderCode}`, t('Nội dung chuyển khoản'))}
                      className="bg-white hover:bg-blue-50 border border-blue-300 text-blue-600 font-bold px-2 py-1 rounded text-xs flex items-center gap-1 transition-colors active:scale-95"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{t('Sao chép')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* TÙY CHỌN PHỤ: NÚT MỞ TRANG PAYOS TRỰC TIẾP */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 mb-5">
                <div className="text-left">
                  <span className="text-xs font-bold text-slate-800 block">{t('Bạn muốn thanh toán trên trình duyệt riêng?')}</span>
                  <span className="text-xs text-slate-500">{t('Hỗ trợ thanh toán qua cổng PayOS hoặc thẻ ngân hàng')}</span>
                </div>
                <button
                  onClick={handleOpenPayOS}
                  className="shrink-0 w-full sm:w-auto px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{t('Mở cổng PayOS')}</span>
                  <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                </button>
              </div>

              {/* Khung trạng thái lắng nghe Webhook thời gian thực */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="relative w-8 h-8 flex items-center justify-center shrink-0">
                    <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin"></div>
                    <div className="w-2 h-2 rounded-full bg-emerald-500 absolute"></div>
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-slate-900">
                        {t('Đang đợi xác nhận thanh toán từ ngân hàng...')}
                      </p>
                      <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    </div>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {t('Hệ thống tự động phát hiện trong 2 – 5 giây khi giao dịch thành công. Không cần tải lại trang.')}
                    </p>
                  </div>
                </div>

                <button
                  onClick={handleCheckPaymentNow}
                  disabled={isCheckingStatus}
                  className="shrink-0 w-full sm:w-auto px-4 py-2 bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 text-blue-600 text-xs font-bold rounded-xl transition-all shadow-2xs active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-60"
                  type="button"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
                  <span>{isCheckingStatus ? t('Đang kiểm tra...') : t('Kiểm tra ngay')}</span>
                </button>
              </div>

              {/* Footer bảo mật */}
              <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                <Lock className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t('Thanh toán an toàn mã hóa SSL 256-bit • VietQR Napas 24/7 • Cổng PayOS')}</span>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* POPUP XÁC NHẬN THANH TOÁN THÀNH CÔNG */}
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-6 text-center transform transition-all animate-fade-in-up">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border-2 border-emerald-200 mx-auto flex items-center justify-center mb-4 shadow-sm">
              <CheckCircle className="w-9 h-9 text-emerald-600" />
            </div>
            <h3 className="text-xl font-bold text-slate-900">{t('Thanh toán thành công!')}</h3>
            <p className="text-sm text-slate-600 mt-1">
              {t('Đã nhận thành công')} <strong className="text-blue-600">{formatCurrency(amount)} ₫</strong> {t('cho đơn đặt')}{' '}
              <strong className="text-slate-900">{orderCode}</strong>.
            </p>

            <div className="my-5 p-4 rounded-xl bg-blue-50/70 border border-blue-200 text-left space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500">{t('Vị trí ngăn tủ:')}</span>
                {successData?.lockerCode ? (
                  <span className="font-mono text-base font-bold text-blue-600 bg-white px-2.5 py-0.5 rounded border border-blue-200">
                    {successData.lockerCode}
                  </span>
                ) : (
                  <span className="text-xs font-bold text-blue-700 bg-blue-100/90 px-2.5 py-1 rounded-md border border-blue-200">
                    {t('Cấp tự động tại Kiosk (Size')} {size})
                  </span>
                )}
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500">{t('Mã PIN mở tủ:')}</span>
                {bookingData?.bookingMode === 'SCHEDULE' && !successData?.accessCode ? (
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200">
                    {t('Mở khóa đúng giờ hẹn')} ({bookingData?.dropOffTime})
                  </span>
                ) : (
                  <span className="font-mono text-xl font-extrabold text-slate-900 tracking-wider">
                    {successData?.accessCode
                      ? (successData.accessCode.replace(/\s+/g, '').length === 8
                          ? `${successData.accessCode.replace(/\s+/g, '').slice(0, 4)} ${successData.accessCode.replace(/\s+/g, '').slice(4)}`
                          : successData.accessCode)
                      : t('Xem tại chi tiết đơn')}
                  </span>
                )}
              </div>
              <div className="pt-2 border-t border-blue-200/60 space-y-1 text-xs text-blue-900 leading-relaxed">
                {bookingData?.bookingMode === 'SCHEDULE' ? (
                  <p>🕒 <strong>{t('Đặt lịch trước:')}</strong> {t('Mã QR & PIN sẽ tự động mở khóa đúng giờ hẹn')} <strong>{bookingData?.dropOffTime}</strong>. {t('Bạn có 30 phút kể từ giờ hẹn để nhận tủ.')}</p>
                ) : (
                  <p>⏱️ <strong>{t('Giữ chỗ 30 phút:')}</strong> {t('Bạn có 30 phút để đến trạm nhận tủ.')}</p>
                )}
                <p>🔒 <strong>{t('Linh hoạt lấy đồ:')}</strong> {t('Thời gian thuê')} <strong>{duration} {t('tiếng')}</strong> {t('bắt đầu đếm khi mở tủ tại trạm. Bạn có thể lấy đồ sớm bất cứ lúc nào trước hạn.')}</p>
              </div>
            </div>

            <p className="text-sm text-slate-500 mb-5">
              {t('Thông tin ngăn tủ và mã khóa đã được lưu vào mục quản lý đơn đặt của bạn.')}
            </p>

            <button
              onClick={() => {
                setShowSuccessModal(false);
                onNavigate('booking-detail', {
                  bookingId: bookingData?.bookingId,
                  bookingData: {
                    stationId: bookingData?.stationId,
                    stationName,
                    stationAddress,
                    size,
                    duration,
                    amount,
                    orderCode,
                    accessCode: successData?.accessCode,
                    bayCode: successData?.lockerCode,
                  }
                });
              }}
              className="w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-all shadow-md shadow-blue-500/20 active:scale-98 cursor-pointer flex items-center justify-center gap-2"
            >
              <span>{t('Xem chi tiết tủ & Mã mở')}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TOAST THÔNG BÁO */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-slate-900 text-white text-xs font-semibold px-4 py-2.5 rounded-xl shadow-lg border border-slate-700 z-50 flex items-center gap-2 animate-fade-in-up">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* FOOTER */}
      <footer className="w-full bg-slate-50 border-t border-slate-200 mt-12">
        <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6 text-center md:text-left">
            <div className="space-y-1">
              <div className="flex items-center justify-center md:justify-start gap-2">
                <span className="text-base text-blue-600 font-extrabold tracking-tight">SmartLocker</span>
                <span className="text-xs text-slate-500 font-medium">{t('Hệ thống tủ lưu trữ hành lý thông minh')}</span>
              </div>
              <p className="text-sm text-slate-500">
                © {new Date().getFullYear()} {t('SmartLocker. Cổng thanh toán tích hợp PayOS & VietQR Napas 24/7.')}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-500">
              <a className="hover:text-blue-600 transition-colors" href="#support" onClick={(e) => { e.preventDefault(); openLegal('privacy'); }}>{t('Chính sách bảo mật')}</a>
              <span>•</span>
              <a className="hover:text-blue-600 transition-colors" href="#support" onClick={(e) => { e.preventDefault(); openLegal('terms'); }}>{t('Điều khoản sử dụng')}</a>
              <span>•</span>
              <a className="hover:text-blue-600 transition-colors" href="#support" onClick={(e) => { e.preventDefault(); openSupport(); }}>{t('Hỗ trợ khách hàng')}</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default BookingPaymentPage;
