import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle,
  CheckCircle2,
  ExternalLink,
  RefreshCw,
  ShieldCheck,
  Timer,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  syncPayment,
  type CreateBookingResponse,
} from '../../api/bookingService';
import { useT } from '../../i18n';
import { parseServerTime } from '../../utils/serverTime';

interface OverdueQrPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  paymentData: CreateBookingResponse | null;
  bookingId: string;
  bookingCode: string;
  stationName?: string;
  lockerCode?: string;
  onPaid: () => Promise<void> | void;
  onViewTicket?: (bookingId: string) => void;
}

export const OverdueQrPaymentModal: React.FC<OverdueQrPaymentModalProps> = ({
  isOpen,
  onClose,
  paymentData,
  bookingId,
  bookingCode,
  stationName,
  lockerCode,
  onPaid,
  onViewTicket,
}) => {
  const t = useT();
  const [isChecking, setIsChecking] = useState(false);
  const [isPaidSuccess, setIsPaidSuccess] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(900);

  useEffect(() => {
    if (!isOpen) {
      setIsPaidSuccess(false);
      setStatusNote(null);
      setIsChecking(false);
      return;
    }
    setIsPaidSuccess(false);
    setStatusNote(null);
  }, [isOpen, paymentData?.orderCode]);

  useEffect(() => {
    if (!isOpen || !paymentData?.paymentExpiresAt || isPaidSuccess) return;
    const calc = () => {
      const diff = parseServerTime(paymentData.paymentExpiresAt) - Date.now();
      return Math.max(0, Math.floor(diff / 1000));
    };
    setSecondsLeft(calc());
    const timer = window.setInterval(() => setSecondsLeft(calc()), 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, paymentData?.paymentExpiresAt, isPaidSuccess]);

  const checkStatusOnce = async (): Promise<boolean> => {
    if (!paymentData?.orderCode) return false;
    const result = await syncPayment(paymentData.orderCode);
    return result.success && result.data?.isSuccess === true;
  };

  useEffect(() => {
    if (!isOpen || !paymentData?.orderCode || isPaidSuccess) return;
    let disposed = false;
    let checking = false;
    const interval = window.setInterval(async () => {
      if (checking) return;
      checking = true;
      try {
        const ok = await checkStatusOnce();
        if (!disposed && ok) {
          window.clearInterval(interval);
          setIsPaidSuccess(true);
          await onPaid();
        }
      } catch {
        // Transient failures are retried on the next poll.
      } finally {
        checking = false;
      }
    }, 2000);
    return () => {
      disposed = true;
      window.clearInterval(interval);
    };
  }, [isOpen, paymentData?.orderCode, bookingId, isPaidSuccess]);

  const handleManualVerify = async () => {
    if (!paymentData?.orderCode || isChecking) return;
    setIsChecking(true);
    setStatusNote(null);
    try {
      const ok = await checkStatusOnce();
      if (ok) {
        setIsPaidSuccess(true);
        await onPaid();
      } else {
        setStatusNote(t('Hệ thống đang chờ ngân hàng xác nhận giao dịch. Vui lòng đợi vài giây sau khi chuyển khoản.'));
      }
    } catch {
      setStatusNote(t('Không thể kiểm tra trạng thái lúc này. Vui lòng thử lại.'));
    } finally {
      setIsChecking(false);
    }
  };

  if (!isOpen || !paymentData) return null;

  const formatCurrency = (val: number) => new Intl.NumberFormat('vi-VN').format(val);
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timerLabel = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const isExpired = secondsLeft === 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 animate-fade-in-up">
      <div
        className="fixed inset-0 bg-on-surface/50 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${isPaidSuccess ? 'bg-emerald-50 border-emerald-200 text-emerald-600' : 'bg-rose-50 border-rose-200 text-rose-600'}`}>
              {isPaidSuccess ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {isPaidSuccess ? t('Thanh toán phụ phí quá hạn thành công!') : t('Quét VietQR thanh toán phí quá hạn')}
              </h3>
              <p className="text-xs text-slate-500">
                {bookingCode}{stationName ? ` · ${stationName}` : ''}{lockerCode ? ` · ${lockerCode}` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          {isPaidSuccess ? (
            <div className="text-center space-y-4 py-2">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle className="w-9 h-9" />
              </div>
              <div className="space-y-1.5">
                <p className="text-base font-bold text-slate-900">
                  {t('Đã thanh toán {amount} VND', { amount: formatCurrency(paymentData.amount) })}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                  {t('Hệ thống đã mở 15 phút ân hạn để bạn đến trạm quét QR hoặc nhập PIN nhận lại hành lý.')}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                {onViewTicket && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onViewTicket(bookingId);
                    }}
                    className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {t('Xem vé mở tủ (mã QR)')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                >
                  {t('Đóng')}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
                <div>
                  <span className="text-[11px] font-semibold text-rose-700 uppercase block">{t('Tổng phí cần nộp:')}</span>
                  <span className="font-mono text-xl font-extrabold text-rose-600">
                    {formatCurrency(paymentData.amount)} VND
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-rose-700 block">{t('Hiệu lực mã QR')}</span>
                  <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-rose-800">
                    <Timer className="w-3.5 h-3.5" /> {timerLabel}
                  </span>
                </div>
              </div>

              {isExpired ? (
                <p className="text-center text-sm text-amber-800">{t('Đã hết hạn')}</p>
              ) : paymentData.qrCode && (
                <div className="flex flex-col items-center justify-center bg-slate-50 border border-slate-200 rounded-2xl p-4">
                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                    <QRCodeSVG
                      value={paymentData.qrCode}
                      size={200}
                      level="M"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2.5 flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{t('Quét bằng ứng dụng ngân hàng bất kỳ · Tự động xác nhận sau vài giây')}</span>
                  </p>
                </div>
              )}

              {statusNote && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  {statusNote}
                </p>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={isChecking}
                  onClick={handleManualVerify}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isChecking ? 'animate-spin' : ''}`} />
                  <span>{isChecking ? t('Đang kiểm tra...') : t('Tôi đã chuyển khoản — Kiểm tra ngay')}</span>
                </button>
                {!isExpired && paymentData.paymentUrl && (
                  <a
                    href={paymentData.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-2.5 px-3.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold inline-flex items-center justify-center gap-1"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>PayOS</span>
                  </a>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
