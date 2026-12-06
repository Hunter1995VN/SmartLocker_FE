import { useEffect, useState } from 'react';
import { DoorOpen } from 'lucide-react';
import apiClient from '../../api/client';
import { useT } from '../../i18n';

interface TempOpenSummary {
  usedCount: number;
  maxCount: number;
  remainingCount: number;
  eligible: boolean;
  openedAt: string[];
}

function formatTime(value: string) {
  const date = new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' });
}

/** Số lần "Mở tạm" tại kiosk còn lại của đơn đang gửi đồ, kèm các lần đã mở. */
export default function TempOpenInfo({ bookingId }: { bookingId: string }) {
  const t = useT();
  const [summary, setSummary] = useState<TempOpenSummary>();

  useEffect(() => {
    let active = true;
    apiClient
      .get<TempOpenSummary>(`/api/bookings/${bookingId}/temp-open`)
      .then((response) => {
        if (active) setSummary(response.data);
      })
      .catch(() => {
        /* Backend chưa có chức năng mở tạm: ẩn khung này */
      });
    return () => {
      active = false;
    };
  }, [bookingId]);

  if (!summary) return null;

  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 space-y-1.5 text-xs text-amber-900">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-bold">
          <DoorOpen className="w-4 h-4" /> {t('Mở tạm tại kiosk')}
        </span>
        <span className="font-bold">
          {t('Còn {left}/{max} lần', { left: summary.remainingCount, max: summary.maxCount })}
        </span>
      </div>
      <p className="leading-relaxed">
        {summary.eligible
          ? t('Quên đồ trong tủ? Tại kiosk chọn "Mở tạm", nhập PIN hoặc quét QR để lấy / bỏ thêm đồ. Đơn vẫn tiếp tục, không tính thêm tiền.')
          : t('Đơn hiện không thể mở tạm (đã dùng hết lượt hoặc đã hết giờ). Chọn "Lấy đồ" tại kiosk để kết thúc đơn.')}
      </p>
      {summary.openedAt.length > 0 && (
        <p className="text-amber-800">
          {t('Đã mở tạm lúc: {times}', { times: summary.openedAt.map(formatTime).join(', ') })}
        </p>
      )}
    </div>
  );
}
