/**
 * AD-FE-03: UC-A04 — Manage Lockers
 * Tab 2: S/M/L Compartments & Visual Locker Grid.
 * Hiển thị cấu hình số lượng ngăn tủ theo cỡ S, M, L, tổng số ngăn, và sơ đồ ô tủ thực tế từ Backend.
 */
import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Box,
    Layers,
    CheckCircle2,
    AlertTriangle,
    RefreshCw,
    DoorClosed,
    DoorOpen,
    HelpCircle,
    XCircle,
} from 'lucide-react';
import adminStationService, {
    type StationAdminDetailDto,
    type LockerGridItemDto,
} from '../../../api/adminStationService';
import { getApiErrorMessage } from '../../../api/client';
import { useT } from '../../../i18n';
import { LOCKER_STATUS_CONFIG, normalizeLockerStatus } from '../lockers/lockerStatusConstants';

interface StationCompartmentsTabProps {
    station: StationAdminDetailDto;
    onRefreshStation?: () => void;
    onShowToast?: (message: string, type?: 'success' | 'error') => void;
}

type TargetStatus = 'AVAILABLE' | 'MAINTENANCE' | 'DISABLED';

const DEFAULT_REASONS: Record<TargetStatus, string> = {
    AVAILABLE: 'Khôi phục sẵn sàng hoạt động từ Admin',
    MAINTENANCE: 'Bảo trì thủ công từ Admin',
    DISABLED: 'Vô hiệu hóa ngăn tủ thủ công từ Admin',
};

export default function StationCompartmentsTab({
    station,
    onRefreshStation,
    onShowToast,
}: StationCompartmentsTabProps) {
    const t = useT();
    const [lockers, setLockers] = useState<LockerGridItemDto[]>([]);
    const [isLoadingLockers, setIsLoadingLockers] = useState<boolean>(true);
    const [filterSize, setFilterSize] = useState<string>('all');
    const [filterStatus, setFilterStatus] = useState<string>('all');
    const [selectedLocker, setSelectedLocker] = useState<LockerGridItemDto | null>(null);
    const [targetStatus, setTargetStatus] = useState<TargetStatus>('MAINTENANCE');
    const [reason, setReason] = useState<string>(() => t(DEFAULT_REASONS.MAINTENANCE));
    const [updatingLockerId, setUpdatingLockerId] = useState<string | null>(null);
    const [statusChangeSuccess, setStatusChangeSuccess] = useState<string | null>(null);
    const [statusChangeError, setStatusChangeError] = useState<string | null>(null);

    // Fetch lockers for station
    const fetchLockers = useCallback(async () => {
        try {
            const res = await adminStationService.getStationLockersGrid(station.id);
            if (res.success && res.data) {
                setLockers(res.data);
            } else {
                setLockers([]);
            }
        } catch {
            setLockers([]);
        } finally {
            setIsLoadingLockers(false);
        }
    }, [station.id]);

    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            try {
                const res = await adminStationService.getStationLockersGrid(station.id);
                if (isMounted) {
                    if (res.success && res.data) {
                        setLockers(res.data);
                    } else {
                        setLockers([]);
                    }
                    setIsLoadingLockers(false);
                }
            } catch {
                if (isMounted) {
                    setLockers([]);
                    setIsLoadingLockers(false);
                }
            }
        };
        void load();
        return () => {
            isMounted = false;
        };
    }, [station.id]);

    // Computed totals: prefer live lockers array once loaded so updates reflect immediately
    const hasLoadedLockers = !isLoadingLockers && lockers.length > 0;
    const totalS = hasLoadedLockers ? lockers.filter(l => l.size === 'S').length : (station.totalS || 0);
    const totalM = hasLoadedLockers ? lockers.filter(l => l.size === 'M').length : (station.totalM || 0);
    const totalL = hasLoadedLockers ? lockers.filter(l => l.size === 'L').length : (station.totalL || 0);
    const totalBays = totalS + totalM + totalL;

    const availableS = hasLoadedLockers
        ? lockers.filter(l => l.size === 'S' && normalizeLockerStatus(l.businessStatus) === 'AVAILABLE').length
        : station.availableS;
    const availableM = hasLoadedLockers
        ? lockers.filter(l => l.size === 'M' && normalizeLockerStatus(l.businessStatus) === 'AVAILABLE').length
        : station.availableM;
    const availableL = hasLoadedLockers
        ? lockers.filter(l => l.size === 'L' && normalizeLockerStatus(l.businessStatus) === 'AVAILABLE').length
        : station.availableL;

    const availableCount = availableS + availableM + availableL;
    const occupiedCount = hasLoadedLockers
        ? lockers.filter(l => {
            const st = normalizeLockerStatus(l.businessStatus);
            return st === 'OCCUPIED' || st === 'RESERVED';
        }).length
        : 0;
    const unavailableCount = hasLoadedLockers
        ? lockers.filter(l => {
            const st = normalizeLockerStatus(l.businessStatus);
            return st === 'MAINTENANCE' || st === 'DISABLED' || st === 'BLOCKED';
        }).length
        : Math.max(0, totalBays - availableCount - occupiedCount);

    // Filtered lockers
    const filteredLockers = useMemo(() => {
        return lockers.filter(l => {
            if (filterSize !== 'all' && l.size !== filterSize) return false;
            const norm = normalizeLockerStatus(l.businessStatus);
            if (filterStatus === 'OCCUPIED') return norm === 'OCCUPIED' || norm === 'RESERVED';
            if (filterStatus === 'DISABLED') return norm === 'DISABLED' || norm === 'BLOCKED';
            if (filterStatus !== 'all' && norm !== filterStatus) return false;
            return true;
        });
    }, [lockers, filterSize, filterStatus]);

    const openLockerModal = (locker: LockerGridItemDto) => {
        const current = normalizeLockerStatus(locker.businessStatus);
        const nextTarget: TargetStatus = current === 'AVAILABLE' ? 'MAINTENANCE' : 'AVAILABLE';
        setSelectedLocker(locker);
        setTargetStatus(nextTarget);
        setReason(t(DEFAULT_REASONS[nextTarget]));
        setStatusChangeError(null);
    };

    const handleSelectTarget = (next: TargetStatus) => {
        setTargetStatus(next);
        setStatusChangeError(null);
        const defaultVals = Object.values(DEFAULT_REASONS);
        if (!reason.trim() || defaultVals.some(r => r === reason.trim() || t(r) === reason.trim())) {
            setReason(t(DEFAULT_REASONS[next]));
        }
    };

    // Handle changing status of a locker
    const handleUpdateStatus = async () => {
        if (!selectedLocker) return;
        const trimmedReason = reason.trim();
        if (trimmedReason.length < 5) {
            setStatusChangeError(t('Vui lòng nhập lý do tối thiểu 5 ký tự.'));
            return;
        }

        setUpdatingLockerId(selectedLocker.id);
        setStatusChangeError(null);
        const newHealth = targetStatus === 'AVAILABLE'
            ? 'HEALTHY'
            : targetStatus === 'MAINTENANCE'
                ? 'WARNING'
                : 'CRITICAL';

        try {
            const res = await adminStationService.updateLockerStatus(selectedLocker.id, {
                businessStatus: targetStatus,
                healthStatus: newHealth,
                reason: trimmedReason,
            });

            if (res.success) {
                const label = targetStatus === 'AVAILABLE'
                    ? t('Khả dụng')
                    : t(LOCKER_STATUS_CONFIG[targetStatus].label);
                const msg = t('Đã chuyển ô tủ {code} sang {label}', { code: selectedLocker.lockerCode, label });
                setStatusChangeSuccess(msg);
                setTimeout(() => setStatusChangeSuccess(null), 3500);
                onShowToast?.(msg, 'success');
                await fetchLockers();
                onRefreshStation?.();
                setSelectedLocker(null);
            } else {
                const msg = res.message || t('Không thể cập nhật trạng thái ô tủ.');
                setStatusChangeError(msg);
                onShowToast?.(msg, 'error');
            }
        } catch (err) {
            const msg = getApiErrorMessage(err, t('Không thể cập nhật trạng thái ô tủ. Vui lòng thử lại.'));
            setStatusChangeError(msg);
            onShowToast?.(msg, 'error');
        } finally {
            setUpdatingLockerId(null);
        }
    };

    const selectedCurrent = selectedLocker ? normalizeLockerStatus(selectedLocker.businessStatus) : 'UNKNOWN';
    const selectedHasActiveBooking = Boolean(
        selectedLocker?.currentBooking || selectedCurrent === 'OCCUPIED' || selectedCurrent === 'RESERVED'
    );
    const selectedDoorOpen = selectedLocker?.doorState === 'OPEN';
    const selectedSameStatus = selectedLocker ? targetStatus === selectedCurrent : false;
    const selectedBlockedAvailable = targetStatus === 'AVAILABLE' && (selectedHasActiveBooking || selectedDoorOpen);

    return (
        <div className="space-y-6">
            {/* Top Row: S/M/L Allocation Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {/* Small */}
                <div className="p-3.5 bg-blue-50/60 rounded-xl border border-blue-200/80">
                    <div className="flex items-center justify-between text-blue-700 mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider">{t('Cỡ Nhỏ (S)')}</span>
                        <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-blue-100/80">{t('Tủ nhỏ')}</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-slate-900">{totalS}</span>
                        <span className="text-xs text-slate-500 font-medium">{t('ô tủ')}</span>
                    </div>
                    <p className="text-xs text-emerald-600 font-semibold mt-1">
                        {t('{n} ô sẵn sàng', { n: availableS })}
                    </p>
                </div>

                {/* Medium */}
                <div className="p-3.5 bg-indigo-50/60 rounded-xl border border-indigo-200/80">
                    <div className="flex items-center justify-between text-indigo-700 mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider">{t('Cỡ Vừa (M)')}</span>
                        <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-indigo-100/80">{t('Tủ vừa')}</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-slate-900">{totalM}</span>
                        <span className="text-xs text-slate-500 font-medium">{t('ô tủ')}</span>
                    </div>
                    <p className="text-xs text-emerald-600 font-semibold mt-1">
                        {t('{n} ô sẵn sàng', { n: availableM })}
                    </p>
                </div>

                {/* Large */}
                <div className="p-3.5 bg-purple-50/60 rounded-xl border border-purple-200/80">
                    <div className="flex items-center justify-between text-purple-700 mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider">{t('Cỡ Lớn (L)')}</span>
                        <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-purple-100/80">{t('Tủ lớn')}</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-slate-900">{totalL}</span>
                        <span className="text-xs text-slate-500 font-medium">{t('ô tủ')}</span>
                    </div>
                    <p className="text-xs text-emerald-600 font-semibold mt-1">
                        {t('{n} ô sẵn sàng', { n: availableL })}
                    </p>
                </div>

                {/* Total */}
                <div className="p-3.5 bg-slate-100 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between text-slate-700 mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider">{t('Tổng số ô (Total)')}</span>
                        <Layers className="w-3.5 h-3.5 text-slate-500" />
                    </div>
                    <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-extrabold text-slate-900">{totalBays}</span>
                        <span className="text-xs text-slate-500 font-medium">{t('ngăn tủ')}</span>
                    </div>
                    <p className="text-xs text-slate-500 font-semibold mt-1">
                        S:{totalS} + M:{totalM} + L:{totalL}
                    </p>
                </div>
            </div>

            {/* Visual Allocation Segment Bar */}
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700 mb-2">
                    <span>{t('Phân bổ tình trạng ô tủ thực tế')}</span>
                    <span className="text-slate-500 font-normal">
                        {t('Trống:')} <b className="text-emerald-600">{availableCount}</b> | {t('Đang dùng:')} <b className="text-blue-600">{occupiedCount}</b> | {t('Bảo trì / Khóa:')} <b className="text-amber-600">{unavailableCount}</b>
                    </span>
                </div>
                <div className="h-3 w-full bg-slate-200 rounded-full overflow-hidden flex">
                    <div
                        style={{ width: `${totalBays > 0 ? (availableCount / totalBays) * 100 : 0}%` }}
                        className="bg-emerald-500 transition-all duration-500"
                        title={t('Sẵn sàng: {n}', { n: availableCount })}
                    />
                    <div
                        style={{ width: `${totalBays > 0 ? (occupiedCount / totalBays) * 100 : 0}%` }}
                        className="bg-blue-600 transition-all duration-500"
                        title={t('Đang lưu trữ: {n}', { n: occupiedCount })}
                    />
                    <div
                        style={{ width: `${totalBays > 0 ? (unavailableCount / totalBays) * 100 : 0}%` }}
                        className="bg-amber-500 transition-all duration-500"
                        title={t('Bảo trì / Vô hiệu hóa: {n}', { n: unavailableCount })}
                    />
                </div>
            </div>

            {/* Success Feedback banner */}
            {statusChangeSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-700 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{statusChangeSuccess}</span>
                </div>
            )}

            {/* Filter & Lockers Grid Header */}
            <div>
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2">
                        <Box className="w-4 h-4 text-slate-600" />
                        <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                            {t('Sơ đồ ô tủ ({shown} / {total} ô)', { shown: filteredLockers.length, total: lockers.length || totalBays })}
                        </h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {/* Size Filter */}
                        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
                            <button
                                type="button"
                                onClick={() => setFilterSize('all')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterSize === 'all' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                {t('Tất cả kích cỡ')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterSize('S')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterSize === 'S' ? 'bg-white shadow text-blue-600' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                S
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterSize('M')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterSize === 'M' ? 'bg-white shadow text-indigo-600' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                M
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterSize('L')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterSize === 'L' ? 'bg-white shadow text-purple-600' : 'text-slate-500 hover:text-slate-800'}`}
                            >
                                L
                            </button>
                        </div>

                        {/* Status Filter */}
                        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-xs font-semibold">
                            <button
                                type="button"
                                onClick={() => setFilterStatus('all')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterStatus === 'all' ? 'bg-white shadow text-slate-800' : 'text-slate-500'}`}
                            >
                                {t('Tất cả trạng thái')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterStatus('AVAILABLE')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterStatus === 'AVAILABLE' ? 'bg-white shadow text-emerald-600' : 'text-slate-500'}`}
                            >
                                {t('Sẵn sàng')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterStatus('OCCUPIED')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterStatus === 'OCCUPIED' ? 'bg-white shadow text-blue-600' : 'text-slate-500'}`}
                            >
                                {t('Đang dùng')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterStatus('MAINTENANCE')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterStatus === 'MAINTENANCE' ? 'bg-white shadow text-amber-600' : 'text-slate-500'}`}
                            >
                                {t('Bảo trì')}
                            </button>
                            <button
                                type="button"
                                onClick={() => setFilterStatus('DISABLED')}
                                className={`px-2 py-0.5 rounded-md cursor-pointer ${filterStatus === 'DISABLED' ? 'bg-white shadow text-rose-600' : 'text-slate-500'}`}
                            >
                                {t('Vô hiệu hóa')}
                            </button>
                        </div>

                        {/* Refresh */}
                        <button
                            type="button"
                            onClick={() => void fetchLockers()}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                            title={t('Tải lại sơ đồ ô tủ')}
                        >
                            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingLockers ? 'animate-spin' : ''}`} />
                        </button>
                    </div>
                </div>

                {/* Locker Grid */}
                {isLoadingLockers ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5 py-6">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(n => (
                            <div key={n} className="h-20 bg-slate-100 rounded-xl animate-pulse" />
                        ))}
                    </div>
                ) : filteredLockers.length === 0 ? (
                    <div className="py-10 text-center text-slate-500 bg-slate-50/50 rounded-2xl border border-dashed border-slate-200">
                        <Box className="w-8 h-8 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
                        <p className="text-xs font-semibold text-slate-600">{t('Chưa có ô tủ nào trong bộ lọc này')}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{t('Trạm này chưa có ô tủ hoặc không khớp điều kiện tìm')}</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5 max-h-[380px] overflow-y-auto p-1">
                        {filteredLockers.map(locker => {
                            const norm = normalizeLockerStatus(locker.businessStatus);
                            const isAvailable = norm === 'AVAILABLE';
                            const isOccupied = norm === 'OCCUPIED' || norm === 'RESERVED';
                            const isMaintenance = norm === 'MAINTENANCE';
                            const isDoorOpen = locker.doorState === 'OPEN';
                            const isDoorClosed = locker.doorState === 'CLOSED';

                            const cardTone = isAvailable
                                ? 'bg-emerald-50/40 border-emerald-200 hover:border-emerald-300'
                                : isOccupied
                                    ? 'bg-blue-50/40 border-blue-200 hover:border-blue-300'
                                    : isMaintenance
                                        ? 'bg-amber-50/40 border-amber-200 hover:border-amber-300'
                                        : 'bg-slate-100/80 border-slate-300 hover:border-slate-400';

                            const labelTone = isAvailable
                                ? 'text-emerald-700'
                                : isOccupied
                                    ? 'text-blue-700'
                                    : isMaintenance
                                        ? 'text-amber-700'
                                        : 'text-slate-700';

                            const shortLabel = isAvailable
                                ? t('Sẵn sàng')
                                : norm === 'RESERVED'
                                    ? t('Giữ chỗ')
                                    : norm === 'OCCUPIED'
                                        ? t('Đang dùng')
                                        : isMaintenance
                                            ? t('Bảo trì')
                                            : norm === 'DISABLED'
                                                ? t('Vô hiệu hóa')
                                                : t(LOCKER_STATUS_CONFIG[norm].label);

                            return (
                                <div
                                    key={locker.id}
                                    onClick={() => openLockerModal(locker)}
                                    className={`p-2.5 rounded-xl border transition text-left cursor-pointer relative group ${cardTone}`}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="font-mono text-xs font-extrabold text-slate-900">
                                            {locker.lockerCode}
                                        </span>
                                        <span className="text-xs font-extrabold px-1 rounded bg-white border border-slate-200 text-slate-700">
                                            {locker.size}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between text-xs mt-1.5 gap-1">
                                        <span className={`font-bold truncate ${labelTone}`}>
                                            {shortLabel}
                                        </span>

                                        <span title={t('Cửa: {state}', { state: locker.doorState })} className="text-slate-500 shrink-0">
                                            {isDoorOpen ? (
                                                <DoorOpen className="w-3.5 h-3.5 text-rose-500" />
                                            ) : isDoorClosed ? (
                                                <DoorClosed className="w-3.5 h-3.5 text-slate-500" />
                                            ) : (
                                                <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                                            )}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Quick Locker Action Modal / Popover */}
            {selectedLocker && (
                <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl max-w-md w-full p-5 border border-slate-200 shadow-xl space-y-4">
                        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-sm font-extrabold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                                    {selectedLocker.lockerCode}
                                </span>
                                <span className="text-xs font-bold text-slate-800">
                                    {t('Cỡ: {size}', { size: selectedLocker.size })}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => { if (!updatingLockerId) setSelectedLocker(null); }}
                                className="text-slate-500 hover:text-slate-700 p-1 cursor-pointer"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="space-y-1.5 text-xs text-slate-600 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                            <p><b>{t('Trạng thái hiện tại:')}</b> {t(LOCKER_STATUS_CONFIG[selectedCurrent].label)} ({selectedLocker.businessStatus})</p>
                            <p><b>{t('Sức khỏe cảm biến:')}</b> {selectedLocker.healthStatus}</p>
                            <p><b>{t('Trạng thái cửa chốt:')}</b> {selectedLocker.doorState === 'OPEN' ? t('Đang mở (OPEN)') : selectedLocker.doorState === 'CLOSED' ? t('Đã đóng (CLOSED)') : t('Chưa xác định (UNKNOWN)')}</p>
                            {selectedLocker.notes && (
                                <p className="text-slate-500 italic"><b>{t('Ghi chú gần nhất:')}</b> {selectedLocker.notes}</p>
                            )}
                            {selectedLocker.currentBooking && (
                                <div className="mt-2 p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 text-xs text-blue-900 space-y-0.5">
                                    <p><b>{t('Khách:')}</b> {selectedLocker.currentBooking.customerName}</p>
                                    <p><b>{t('SĐT:')}</b> {selectedLocker.currentBooking.customerPhone}</p>
                                    <p><b>{t('Mã đơn:')}</b> {selectedLocker.currentBooking.bookingCode}</p>
                                </div>
                            )}
                        </div>

                        {/* Status Selector */}
                        <div className="space-y-2.5 text-xs">
                            <p className="font-bold text-slate-700 uppercase tracking-wider text-[11px]">
                                {t('Chọn trạng thái mới')}
                            </p>

                            {selectedHasActiveBooking && (
                                <p className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-medium">
                                    {t('Ngăn đang có đơn hoạt động nên không thể đổi trạng thái thủ công. Vui lòng xử lý qua luồng sự cố / đổi hộc dự phòng.')}
                                </p>
                            )}

                            <div className="grid grid-cols-3 gap-2">
                                {(['AVAILABLE', 'MAINTENANCE', 'DISABLED'] as const).map(statusOption => {
                                    const activeOption = targetStatus === statusOption;
                                    const label = statusOption === 'AVAILABLE'
                                        ? t('Khả dụng')
                                        : t(LOCKER_STATUS_CONFIG[statusOption].label);
                                    return (
                                        <button
                                            key={statusOption}
                                            type="button"
                                            disabled={selectedHasActiveBooking || Boolean(updatingLockerId)}
                                            onClick={() => handleSelectTarget(statusOption)}
                                            className={`px-2.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
                                                activeOption
                                                    ? statusOption === 'AVAILABLE'
                                                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
                                                        : statusOption === 'MAINTENANCE'
                                                            ? 'border-amber-600 bg-amber-50 text-amber-700'
                                                            : 'border-rose-600 bg-rose-50 text-rose-700'
                                                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    );
                                })}
                            </div>

                            {selectedSameStatus && (
                                <p className="text-slate-500">{t('Ô tủ hiện đang ở trạng thái này.')}</p>
                            )}

                            {targetStatus === 'AVAILABLE' && !selectedSameStatus && selectedDoorOpen && (
                                <p className="flex items-start gap-1.5 text-rose-700 font-semibold">
                                    <XCircle className="w-3.5 h-3.5 shrink-0 mt-px" />
                                    {t('Cảm biến báo cửa đang MỞ: hãy đóng cửa trước khi bật Khả dụng.')}
                                </p>
                            )}

                            {!selectedHasActiveBooking && !selectedSameStatus && (
                                <label className="block">
                                    <span className="text-slate-500 font-medium">{t('Lý do thay đổi (tối thiểu 5 ký tự)')}</span>
                                    <textarea
                                        rows={2}
                                        maxLength={500}
                                        value={reason}
                                        onChange={e => { setReason(e.target.value); setStatusChangeError(null); }}
                                        disabled={Boolean(updatingLockerId)}
                                        placeholder={t('Nhập lý do thay đổi trạng thái...')}
                                        className="mt-1 block w-full rounded-xl border border-slate-200 bg-white p-2 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:bg-slate-50"
                                    />
                                </label>
                            )}

                            {statusChangeError && (
                                <div role="alert" className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold flex items-start gap-1.5">
                                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" />
                                    <span>{statusChangeError}</span>
                                </div>
                            )}
                        </div>

                        <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                            <button
                                type="button"
                                disabled={Boolean(updatingLockerId)}
                                onClick={() => setSelectedLocker(null)}
                                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                            >
                                {t('Đóng')}
                            </button>

                            <button
                                type="button"
                                disabled={
                                    Boolean(updatingLockerId) ||
                                    selectedHasActiveBooking ||
                                    selectedSameStatus ||
                                    selectedBlockedAvailable ||
                                    reason.trim().length < 5
                                }
                                onClick={() => void handleUpdateStatus()}
                                className={`px-4 py-2 rounded-xl text-xs font-bold text-white transition cursor-pointer disabled:opacity-40 ${
                                    targetStatus === 'AVAILABLE'
                                        ? 'bg-emerald-600 hover:bg-emerald-700'
                                        : targetStatus === 'MAINTENANCE'
                                            ? 'bg-amber-600 hover:bg-amber-700'
                                            : 'bg-rose-600 hover:bg-rose-700'
                                }`}
                            >
                                {updatingLockerId === selectedLocker.id
                                    ? t('Đang cập nhật...')
                                    : targetStatus === 'AVAILABLE'
                                        ? t('Chuyển sang Khả dụng')
                                        : targetStatus === 'MAINTENANCE'
                                            ? t('Chuyển sang Bảo trì')
                                            : t('Chuyển sang Vô hiệu hóa')}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
