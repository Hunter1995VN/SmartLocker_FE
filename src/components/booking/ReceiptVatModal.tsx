import React, { useEffect, useState } from 'react';
import { FileText, Printer, X, ShieldCheck, Loader2, CheckCircle2 } from 'lucide-react';
import { getBookingById, type BookingDto, type BookingListItemDto } from '../../api/bookingService';
import { parseServerTime } from '../../utils/serverTime';
import { useT } from '../../i18n';

interface ReceiptVatModalProps {
  booking: BookingListItemDto;
  onClose: () => void;
}

const formatVnd = (val: number) => new Intl.NumberFormat('vi-VN').format(Math.round(val));

export const ReceiptVatModal: React.FC<ReceiptVatModalProps> = ({ booking, onClose }) => {
  const t = useT();
  const [detail, setDetail] = useState<BookingDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getBookingById(booking.id)
      .then((res) => {
        if (active && res.success && res.data) {
          setDetail(res.data);
        }
      })
      .catch(() => {
        // Fallback to list item summary if detail fetch fails
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [booking.id]);

  const paidPayments = (detail?.payments ?? []).filter(
    (p) => p.status === 'PAID' && p.kind !== 'REFUND'
  );
  const totalPaid =
    paidPayments.length > 0
      ? paidPayments.reduce((sum, p) => sum + p.amount, 0)
      : booking.baseAmount;

  const preVatAmount = Math.round(totalPaid / 1.1);
  const vatAmount = Math.max(0, totalPaid - preVatAmount);

  const stationName = detail?.stationName || booking.stationName;
  const stationAddress = detail?.stationAddress;
  const lockerCode = detail?.lockerCode || booking.lockerCode || '-';
  const startAt = detail?.startAt || booking.startAt;
  const endAt = detail?.endAt || booking.endAt;

  const formatDt = (iso?: string) =>
    iso
      ? new Date(parseServerTime(iso)).toLocaleString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })
      : '-';

  const kindLabel = (kind: string) => {
    switch (kind) {
      case 'BASE':
        return t('Phí thuê tủ ban đầu');
      case 'EXTENSION':
        return t('Phí gia hạn thời gian gửi');
      case 'OVERDUE':
        return t('Phụ phí quá hạn');
      default:
        return kind;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">{t('Biên lai & Hóa đơn VAT')}</h3>
              <p className="text-[11px] font-mono text-slate-500">#{booking.bookingCode}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Đóng')}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          {loading ? (
            <div className="py-10 flex flex-col items-center justify-center text-slate-500 gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
              <span>{t('Đang tải chi tiết biên lai...')}</span>
            </div>
          ) : (
            <>
              {/* Brand & Status */}
              <div className="flex items-center justify-between pb-3 border-b border-dashed border-slate-200">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span className="font-bold text-slate-900 text-sm">SmartLocker Vietnam</span>
                </div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                  <CheckCircle2 className="w-3 h-3" />
                  {t('Đã thanh toán')}
                </span>
              </div>

              {/* Station & Timeline */}
              <div className="bg-slate-50 rounded-xl p-3.5 space-y-1.5 border border-slate-100">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t('Trạm gửi tủ')}:</span>
                  <span className="font-bold text-slate-900 text-right">{stationName}</span>
                </div>
                {stationAddress && (
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">{t('Địa chỉ')}:</span>
                    <span className="text-slate-700 text-right max-w-[260px]">{stationAddress}</span>
                  </div>
                )}
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t('Ngăn tủ')}:</span>
                  <span className="font-mono font-semibold text-slate-800">
                    {booking.size} ({lockerCode})
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">{t('Thời gian thuê')}:</span>
                  <span className="text-slate-800 font-medium text-right">
                    {formatDt(startAt)} → {formatDt(endAt)}
                  </span>
                </div>
              </div>

              {/* Payment Items */}
              <div className="space-y-2">
                <p className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                  {t('Chi tiết thanh toán')}
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {paidPayments.length > 0 ? (
                    paidPayments.map((p) => (
                      <div key={p.id} className="px-3.5 py-2.5 flex items-center justify-between bg-white">
                        <div>
                          <p className="font-semibold text-slate-800">{kindLabel(p.kind)}</p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {p.gateway || 'PAYOS'} · #{p.orderCode}
                          </p>
                        </div>
                        <span className="font-mono font-bold text-slate-900">{formatVnd(p.amount)} VND</span>
                      </div>
                    ))
                  ) : (
                    <div className="px-3.5 py-2.5 flex items-center justify-between bg-white">
                      <span className="font-semibold text-slate-800">{t('Phí thuê tủ ban đầu')}</span>
                      <span className="font-mono font-bold text-slate-900">{formatVnd(totalPaid)} VND</span>
                    </div>
                  )}
                </div>
              </div>

              {/* VAT Breakdown */}
              <div className="bg-blue-50/50 border border-blue-100 rounded-xl p-3.5 space-y-1.5">
                <div className="flex justify-between text-slate-600">
                  <span>{t('Tạm tính (trước VAT)')}</span>
                  <span className="font-mono">{formatVnd(preVatAmount)} VND</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{t('Thuế GTGT (VAT 10%)')}</span>
                  <span className="font-mono">{formatVnd(vatAmount)} VND</span>
                </div>
                <div className="pt-2 border-t border-blue-200/70 flex justify-between items-baseline">
                  <span className="font-bold text-slate-900 text-sm">{t('Tổng thanh toán')}</span>
                  <span className="font-mono font-extrabold text-blue-700 text-base">
                    {formatVnd(totalPaid)} VND
                  </span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 cursor-pointer"
          >
            {t('Đóng')}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl bg-primary-container text-white text-xs font-bold hover:bg-blue-700 inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t('In / Lưu PDF')}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ReceiptVatModal;
