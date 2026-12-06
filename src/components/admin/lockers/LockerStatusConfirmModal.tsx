/**
 * AD-FE-04: S-01 — Locker Status Change Confirmation Modal
 * Modal xác nhận trước khi cập nhật trạng thái ô tủ (đặc biệt khi chuyển sang MAINTENANCE hoặc DISABLED).
 */
import { AlertTriangle, CheckCircle2, ShieldOff, Wrench, X } from 'lucide-react';
import type { LockerGridItemDto, UpdateLockerStatusRequest } from '../../../api/adminStationService';
import { useT } from '../../../i18n';
import { LOCKER_STATUS_CONFIG, normalizeLockerStatus } from './lockerStatusConstants';
import ModalOverlay from '../../ui/ModalOverlay';

interface LockerStatusConfirmModalProps {
    locker: LockerGridItemDto | null;
    pendingRequest: UpdateLockerStatusRequest | null;
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => Promise<void>;
    isUpdating: boolean;
}

export default function LockerStatusConfirmModal({
    locker,
    pendingRequest,
    isOpen,
    onClose,
    onConfirm,
    isUpdating,
}: LockerStatusConfirmModalProps) {
    const t = useT();
    if (!isOpen || !locker || !pendingRequest) return null;

    const currentMeta = LOCKER_STATUS_CONFIG[normalizeLockerStatus(locker.businessStatus)];
    const targetStatus = pendingRequest.businessStatus;
    const targetMeta = LOCKER_STATUS_CONFIG[normalizeLockerStatus(targetStatus)];
    const isMaintenance = targetStatus === 'MAINTENANCE';
    const isDisabled = targetStatus === 'DISABLED';
    const isAvailable = targetStatus === 'AVAILABLE';

    return (
        <ModalOverlay onClose={onClose}>
            <div className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${
                            isAvailable
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-200'
                                : isMaintenance
                                    ? 'bg-amber-50 text-amber-600 border-amber-200'
                                    : isDisabled
                                        ? 'bg-rose-50 text-rose-600 border-rose-200'
                                        : 'bg-blue-50 text-blue-600 border-blue-200'
                        }`}>
                            {isAvailable ? <CheckCircle2 className="w-5 h-5" /> : isMaintenance ? <Wrench className="w-5 h-5" /> : isDisabled ? <ShieldOff className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
                        </div>
                        <div>
                            <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                                {t('Xác nhận chuyển trạng thái')}
                            </h3>
                            <p className="text-xs text-slate-500">
                                {t('Áp dụng thay đổi cho ngăn tủ')} <b>{locker.lockerCode}</b>
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-xl text-slate-500 hover:text-slate-600 hover:bg-slate-100 flex items-center justify-center transition cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Content */}
                <div className="p-5 space-y-3.5 text-xs text-slate-600 leading-relaxed">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                        <div className="flex justify-between">
                            <span className="text-slate-500">{t('Ngăn tủ:')}</span>
                            <span className="font-mono font-bold text-slate-900">{locker.lockerCode} (Size {locker.size})</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">{t('Trạng thái hiện tại:')}</span>
                            <span className="font-bold text-slate-700">{t(currentMeta.label)} ({locker.businessStatus})</span>
                        </div>
                        <div className="flex justify-between">
                            <span className="text-slate-500">{t('Chuyển sang:')}</span>
                            <span className={`font-bold ${isAvailable ? 'text-emerald-600' : isMaintenance ? 'text-amber-600' : isDisabled ? 'text-rose-600' : 'text-blue-600'}`}>
                                {isAvailable ? t('Khả dụng') : t(targetMeta.label)} ({targetStatus})
                            </span>
                        </div>
                        {pendingRequest.reason && (
                            <div className="pt-1.5 border-t border-slate-200 text-xs">
                                <span className="text-slate-500 block mb-0.5">{t('Lý do & ghi chú:')}</span>
                                <span className="font-semibold text-slate-800">{pendingRequest.reason}</span>
                            </div>
                        )}
                    </div>

                    {(isMaintenance || isDisabled) && (
                        <div className={`p-3 rounded-xl border text-xs ${isDisabled ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                            <b>{t('Lưu ý:')}</b> {t('Ngăn tủ này sẽ được cách ly ngay khỏi hệ thống phân bổ đặt chỗ. Khách hàng sẽ không thể đặt hoặc sử dụng ô tủ này cho đến khi được bật lại Khả dụng.')}
                        </div>
                    )}
                </div>

                {/* Actions */}
                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
                    <button
                        type="button"
                        disabled={isUpdating}
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-white border border-slate-200 transition cursor-pointer"
                    >
                        {t('Hủy')}
                    </button>
                    <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void onConfirm()}
                        className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-sm disabled:opacity-50 transition cursor-pointer ${
                            isAvailable
                                ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20'
                                : isMaintenance
                                    ? 'bg-amber-600 hover:bg-amber-700 shadow-amber-500/20'
                                    : isDisabled
                                        ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-500/20'
                                        : 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/20'
                        }`}
                    >
                        {isUpdating ? (
                            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : isAvailable ? (
                            <CheckCircle2 className="w-4 h-4" />
                        ) : isDisabled ? (
                            <ShieldOff className="w-4 h-4" />
                        ) : (
                            <Wrench className="w-4 h-4" />
                        )}
                        <span>{t('Xác nhận áp dụng')}</span>
                    </button>
                </div>
            </div>
        </ModalOverlay>
    );
}
