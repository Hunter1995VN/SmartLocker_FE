/**
 * Bước xử lý yêu cầu tìm đồ thất lạc (giai đoạn 1). Khớp với LostItemStages ở Backend.
 * Nhãn là khóa tiếng Việt, hiển thị qua t().
 */
export type LostItemStage =
  | 'SUBMITTED'
  | 'SEARCHING'
  | 'FOUND_AWAITING_CUSTOMER'
  | 'AWAITING_LOCKER_STOW'
  | 'AWAITING_PICKUP_LOCKER'
  | 'AWAITING_PICKUP_COUNTER'
  | 'RETURNED'
  | 'NOT_FOUND'
  | 'MOVED_TO_ABANDONED'
  | 'DISPOSED'
  | 'COUNTER_EXPIRED';

export const LOST_ITEM_STAGE_INFO: Record<LostItemStage, { label: string; cls: string }> = {
  SUBMITTED: { label: 'Chờ nhân viên nhận', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  SEARCHING: { label: 'Đang tìm', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  FOUND_AWAITING_CUSTOMER: { label: 'Chờ khách xác nhận', cls: 'bg-violet-50 text-violet-700 border-violet-200' },
  AWAITING_LOCKER_STOW: { label: 'Chờ cất vào tủ', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  AWAITING_PICKUP_LOCKER: { label: 'Chờ khách lấy ở tủ', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  AWAITING_PICKUP_COUNTER: { label: 'Chờ khách nhận tại quầy', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  RETURNED: { label: 'Đã trả khách', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  NOT_FOUND: { label: 'Không tìm thấy', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  MOVED_TO_ABANDONED: { label: 'Chuyển tài sản bỏ quên', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
  DISPOSED: { label: 'Đã xử lý theo biên bản', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
  COUNTER_EXPIRED: { label: 'Quá hạn nhận tại quầy', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

/** Các mốc hiển thị trên thanh tiến trình cho khách. */
export const LOST_ITEM_PROGRESS_STEPS = ['Đã gửi', 'Đang tìm', 'Đã tìm thấy', 'Chờ nhận', 'Đã nhận lại'] as const;

/** Vị trí của bước hiện tại trên thanh tiến trình (0–4), hoặc -1 nếu yêu cầu đã kết thúc không thành công. */
export function lostItemProgressIndex(stage: string): number {
  switch (stage) {
    case 'SUBMITTED':
      return 0;
    case 'SEARCHING':
      return 1;
    case 'FOUND_AWAITING_CUSTOMER':
      return 2;
    case 'AWAITING_LOCKER_STOW':
    case 'AWAITING_PICKUP_LOCKER':
    case 'AWAITING_PICKUP_COUNTER':
    case 'COUNTER_EXPIRED':
    case 'MOVED_TO_ABANDONED':
      return 3;
    case 'RETURNED':
      return 4;
    default:
      return -1;
  }
}

export function lostItemStageInfo(stage: string | undefined | null) {
  return (stage && LOST_ITEM_STAGE_INFO[stage as LostItemStage]) || null;
}

/** Hiển thị mã theo nhóm dễ đọc: 8 số → "1234 5678", 6 số → "123 456". */
export function formatPickupCode(code: string | null | undefined): string {
  const digits = (code ?? '').replace(/\D/g, '');
  if (digits.length === 8) return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  if (digits.length === 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  return digits;
}

/** Chỉ giữ tối đa 6 chữ số khi nhân viên nhập mã bàn giao. */
export function normalizeHandoverInput(value: string): string {
  return value.replace(/\D/g, '').slice(0, 6);
}
