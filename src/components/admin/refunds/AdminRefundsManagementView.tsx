import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  ShieldCheck,
  Check,
  X,
  Search,
  RotateCcw,
} from 'lucide-react';
import adminRefundService, { type AdminRefundDto } from '../../../api/adminRefundService';
import ModalOverlay from '../../ui/ModalOverlay';
import Pagination from '../Pagination';
import { useT } from '../../../i18n';

interface AdminRefundsManagementViewProps {
  onRefundsChanged?: () => void;
}

type ModalAction =
  | { type: 'approve'; item: AdminRefundDto }
  | { type: 'reject'; item: AdminRefundDto };

export default function AdminRefundsManagementView({ onRefundsChanged }: AdminRefundsManagementViewProps) {
  const t = useT();
  const [refunds, setRefunds] = useState<AdminRefundDto[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);
  const [modalAction, setModalAction] = useState<ModalAction | null>(null);
  const [actionNote, setActionNote] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const formatVnd = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(Math.round(val)) + ' VND';
  };

  const fetchRefunds = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await adminRefundService.getRefundRequests(
        statusFilter || undefined,
        page,
        10
      );
      if (res.success && res.data) {
        setRefunds(res.data.items);
        setTotalCount(res.data.totalCount);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    void fetchRefunds();
  }, [fetchRefunds]);

  const filteredRefunds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return refunds;
    return refunds.filter((ref) =>
      [
        ref.bookingCode,
        ref.orderCode,
        ref.userFullName,
        ref.userEmail,
        ref.userPhoneNumber,
        ref.stationName,
        ref.lockerCode,
      ]
        .filter(Boolean)
        .some((val) => val!.toLowerCase().includes(q))
    );
  }, [refunds, searchQuery]);

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 4000);
  };

  const openModal = (action: ModalAction) => {
    setActionNote(action.type === 'approve' ? t('Đã đối soát giao dịch hủy đơn và duyệt hoàn tiền') : '');
    setModalAction(action);
  };

  const handleConfirmModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAction) return;
    const { type, item } = modalAction;

    if (type === 'reject' && !actionNote.trim()) {
      showToast(t('Vui lòng nhập lý do từ chối hoàn tiền để thông báo cho khách hàng.'), 'error');
      return;
    }

    setActionInProgressId(item.paymentId);
    try {
      if (type === 'approve') {
        const res = await adminRefundService.approveRefund(
          item.paymentId,
          actionNote.trim() || 'Approved by admin operator'
        );
        if (res.success) {
          showToast(t('Đã duyệt hoàn tiền cho đơn #{code}', { code: item.bookingCode }));
          setModalAction(null);
          await fetchRefunds();
          onRefundsChanged?.();
        } else {
          showToast(res.message || t('Không thể duyệt hoàn tiền'), 'error');
        }
      } else {
        const res = await adminRefundService.rejectRefund(item.paymentId, actionNote.trim());
        if (res.success) {
          showToast(t('Đã từ chối hoàn tiền cho đơn #{code}', { code: item.bookingCode }));
          setModalAction(null);
          await fetchRefunds();
          onRefundsChanged?.();
        } else {
          showToast(res.message || t('Không thể từ chối hoàn tiền'), 'error');
        }
      }
    } catch (err: unknown) {
      const errMsg =
        (err as { response?: { data?: { message?: string } } }).response?.data?.message ||
        t('Lỗi kết nối khi xử lý yêu cầu hoàn tiền.');
      showToast(errMsg, 'error');
    } finally {
      setActionInProgressId(null);
    }
  };

  const pendingCount = refunds.filter((r) => r.status === 'PENDING').length;

  return (
    <>
      <div className="space-y-4">
        {toastMsg && (
          <div
            role="status"
            className={`p-3.5 rounded-xl flex items-center gap-2 text-xs font-bold border shadow-xs ${
              toastMsg.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {toastMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{toastMsg.text}</span>
          </div>
        )}

        {/* Header & Filter Controls */}
        <div className="bg-surface-container-lowest p-4 sm:p-5 rounded-2xl border border-outline-soft shadow-xs space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="flex items-start sm:items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
                <RotateCcw className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-lg font-extrabold text-on-surface tracking-tight">
                    {t('Yêu cầu hoàn tiền đơn hủy')}
                  </h1>
                  {pendingCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold tabular-nums">
                      {pendingCount} {t('chờ duyệt')}
                    </span>
                  )}
                </div>
                <p className="text-xs text-on-surface-muted mt-0.5">
                  {t('Kiểm tra các yêu cầu hủy đơn của khách, duyệt hoặc từ chối yêu cầu hoàn tiền PayOS tự động.')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t('Tìm mã đơn, khách hàng, trạm...')}
                  aria-label={t('Tìm yêu cầu hoàn tiền')}
                  className="h-9 pl-9 pr-8 w-56 sm:w-64 bg-surface-container-low dark:bg-slate-900/60 border border-outline-soft rounded-xl text-xs font-medium text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 focus:bg-surface-container-lowest"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={t('Xóa tìm kiếm')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-muted hover:text-on-surface cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <select
                aria-label={t('Lọc theo trạng thái hoàn tiền')}
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="h-9 px-3 bg-surface-container-low dark:bg-slate-900/60 border border-outline-soft rounded-xl text-xs font-semibold text-on-surface cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
              >
                <option value="">{t('Tất cả trạng thái')}</option>
                <option value="PENDING">{t('Chờ duyệt')}</option>
                <option value="PAID">{t('Đã duyệt & hoàn tiền')}</option>
                <option value="FAILED">{t('Đã từ chối')}</option>
              </select>

              <button
                type="button"
                onClick={() => void fetchRefunds()}
                disabled={isLoading}
                className="h-9 px-3 bg-surface-container-lowest border border-outline-variant hover:bg-surface-container-low rounded-xl text-xs font-bold text-on-surface-variant flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin text-primary' : ''}`} />
                <span>{t('Làm mới')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-surface-container-lowest rounded-2xl border border-outline-soft shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-surface-container-low/70 border-b border-outline-soft text-xs font-bold text-on-surface-muted uppercase tracking-wider">
                  <th className="py-3 px-4">{t('Đơn đặt chỗ / Mã tham chiếu')}</th>
                  <th className="py-3 px-4">{t('Khách hàng')}</th>
                  <th className="py-3 px-4">{t('Trạm & ngăn tủ')}</th>
                  <th className="py-3 px-4">{t('Số tiền hoàn')}</th>
                  <th className="py-3 px-4">{t('Lý do / Chính sách')}</th>
                  <th className="py-3 px-4">{t('Trạng thái')}</th>
                  <th className="py-3 px-4 text-right">{t('Thao tác')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-soft">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-on-surface-muted">
                      <RefreshCw className="w-6 h-6 animate-spin mx-auto text-primary mb-2" />
                      <p className="font-medium">{t('Đang tải yêu cầu hoàn tiền...')}</p>
                    </td>
                  </tr>
                ) : filteredRefunds.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-on-surface-muted">
                      <ShieldCheck className="w-8 h-8 mx-auto opacity-50 mb-2" />
                      <p className="font-semibold text-on-surface">{t('Không có yêu cầu hoàn tiền')}</p>
                      <p className="text-xs mt-0.5">{t('Không có yêu cầu hoàn tiền nào khớp với bộ lọc hiện tại.')}</p>
                    </td>
                  </tr>
                ) : (
                  filteredRefunds.map((ref) => {
                    const isPending = ref.status === 'PENDING';
                    const isApproved = ref.status === 'PAID';

                    return (
                      <tr key={ref.paymentId} className="hover:bg-surface-container-low/50 transition-colors">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-on-surface block">#{ref.bookingCode}</span>
                          <span className="text-xs text-primary font-mono block">{ref.orderCode}</span>
                          <span className="text-xs text-on-surface-muted block mt-0.5 tabular-nums">
                            {new Date(ref.requestedAt).toLocaleString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                            })}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-semibold text-on-surface block">{ref.userFullName}</span>
                          <span className="text-xs text-on-surface-muted block">{ref.userEmail}</span>
                          {ref.userPhoneNumber && (
                            <span className="text-xs text-on-surface-muted block">{ref.userPhoneNumber}</span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-medium text-on-surface block truncate max-w-[180px]">
                            {ref.stationName}
                          </span>
                          <span className="text-xs text-on-surface-muted font-mono block">{ref.lockerCode}</span>
                        </td>

                        <td className="py-3.5 px-4 tabular-nums">
                          <span className="font-mono font-extrabold text-rose-600 text-sm block">
                            {formatVnd(ref.refundAmount)}
                          </span>
                          <span className="text-xs text-on-surface-muted block">
                            {t('Đã thanh toán:')} {formatVnd(ref.originalAmount)}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 max-w-[210px]">
                          <span
                            className="text-on-surface-variant block truncate font-medium"
                            title={ref.cancellationReason}
                          >
                            {ref.cancellationReason || t('Không có lý do cụ thể')}
                          </span>
                          <span className="text-xs text-on-surface-muted block">
                            {t('Chính sách:')}{' '}
                            {ref.cancelPolicyRate ? t('Hoàn {rate}%', { rate: Math.round(ref.cancelPolicyRate * 100) }) : t('Tùy chỉnh')}
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                              isApproved
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : isPending
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                            }`}
                          >
                            {isPending && <Clock className="w-3 h-3 text-amber-600" />}
                            {isApproved && <CheckCircle2 className="w-3 h-3 text-emerald-600" />}
                            {!isPending && !isApproved && <XCircle className="w-3 h-3 text-slate-500" />}
                            <span>{isApproved ? t('Đã duyệt') : isPending ? t('Chờ duyệt') : t('Đã từ chối')}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          {isPending ? (
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openModal({ type: 'approve', item: ref })}
                                disabled={actionInProgressId === ref.paymentId}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                                title={t('Duyệt hoàn tiền')}
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>{t('Duyệt')}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => openModal({ type: 'reject', item: ref })}
                                disabled={actionInProgressId === ref.paymentId}
                                className="px-2.5 py-1.5 rounded-lg bg-surface-container-low hover:bg-rose-50 border border-outline-soft text-on-surface-variant hover:text-rose-700 font-bold text-xs inline-flex items-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                                title={t('Từ chối hoàn tiền')}
                              >
                                <X className="w-3.5 h-3.5" />
                                <span>{t('Từ chối')}</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs text-on-surface-muted italic">{t('Hoàn tất')}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="px-4 pb-3 border-t border-outline-soft">
            <Pagination
              page={page}
              totalPages={Math.max(1, Math.ceil(totalCount / 10))}
              total={totalCount}
              from={totalCount === 0 ? 0 : (page - 1) * 10 + 1}
              to={Math.min(page * 10, totalCount)}
              onPageChange={setPage}
              label="yêu cầu hoàn tiền"
            />
          </div>
        </div>
      </div>

      {/* Confirm / Reject Modal */}
      {modalAction && (
        <ModalOverlay onClose={() => setModalAction(null)}>
          <div className="bg-surface-container-lowest border border-outline-soft rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 border-b border-outline-soft bg-surface-container-low/70 flex items-center justify-between gap-3">
              <h2 className="text-base font-extrabold text-on-surface">
                {modalAction.type === 'approve'
                  ? `${t('Xác nhận duyệt hoàn tiền')} #${modalAction.item.bookingCode}`
                  : `${t('Từ chối hoàn tiền')} #${modalAction.item.bookingCode}`}
              </h2>
              <button
                type="button"
                onClick={() => setModalAction(null)}
                aria-label={t('Đóng')}
                className="p-1.5 rounded-lg text-on-surface-muted hover:text-on-surface hover:bg-surface-container-low cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmModal} className="p-5 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-surface-container-low border border-outline-soft space-y-1.5">
                <div className="flex justify-between gap-2">
                  <span className="text-on-surface-muted">{t('Khách hàng')}:</span>
                  <span className="font-bold text-on-surface">{modalAction.item.userFullName}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-on-surface-muted">{t('Mã tham chiếu')}:</span>
                  <span className="font-mono font-bold text-on-surface">{modalAction.item.orderCode}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-on-surface-muted">{t('Số tiền hoàn')}:</span>
                  <span className="font-mono font-extrabold text-rose-600">
                    {formatVnd(modalAction.item.refundAmount)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-bold text-on-surface-variant mb-1">
                  {modalAction.type === 'approve'
                    ? t('Ghi chú phê duyệt')
                    : t('Lý do từ chối (gửi cho khách hàng) *')}
                </label>
                <textarea
                  rows={3}
                  required={modalAction.type === 'reject'}
                  value={actionNote}
                  onChange={(e) => setActionNote(e.target.value)}
                  placeholder={
                    modalAction.type === 'approve'
                      ? t('Nhập ghi chú xử lý hoàn tiền...')
                      : t('Nhập rõ lý do từ chối để thông báo tới khách hàng...')
                  }
                  className="w-full px-3 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-slate-900/60 text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-2 focus:ring-blue-500/25"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-outline-soft">
                <button
                  type="button"
                  onClick={() => setModalAction(null)}
                  className="px-4 py-2 rounded-xl border border-outline-variant bg-surface-container-lowest text-on-surface-variant font-semibold hover:bg-surface-container-low cursor-pointer"
                >
                  {t('Hủy')}
                </button>
                <button
                  type="submit"
                  disabled={actionInProgressId === modalAction.item.paymentId}
                  className={`px-4 py-2 rounded-xl font-bold text-white cursor-pointer disabled:opacity-50 ${
                    modalAction.type === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-rose-600 hover:bg-rose-700'
                  }`}
                >
                  {actionInProgressId === modalAction.item.paymentId
                    ? t('Đang xử lý...')
                    : modalAction.type === 'approve'
                    ? t('Xác nhận duyệt hoàn tiền')
                    : t('Xác nhận từ chối')}
                </button>
              </div>
            </form>
          </div>
        </ModalOverlay>
      )}
    </>
  );
}
