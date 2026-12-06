/**
 * AD-FE-06: Quản lý dư nợ & Kiểm soát quyền đặt tủ (Chỉ tính Travelers)
 * Theo dõi công nợ cước quá hạn của khách thuê tủ, tự động chặn đặt tủ khi có nợ (BR-P08)
 * và cung cấp chức năng Thu nợ / Gạch nợ (0 đ) để phục hồi quyền đặt tủ sau khi thanh toán.
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Receipt,
    AlertTriangle,
    CheckCircle2,
    Search,
    RotateCw,
    Download,
    ArrowRight,
    X,
    Lock,
    Unlock,
    AlertCircle,
    User,
    Mail,
    Phone,
    Calendar,
    Save,
    ShieldAlert,
    ArrowUpDown,
    RotateCcw,
} from 'lucide-react';
import adminUserService, {
    type UserAdminListItemDto,
} from '../../../api/adminUserService';
import { formatDate, getInitials } from './userConstants';
import Pagination, { usePagination } from '../Pagination';
import { useT } from '../../../i18n';

interface NotificationState {
    type: 'success' | 'error';
    message: string;
}

interface CustomerDebtManagementViewProps {
    onNavigateUsers?: () => void;
}

export default function CustomerDebtManagementView({
    onNavigateUsers,
}: CustomerDebtManagementViewProps) {
    const t = useT();
    // 1. Current Logged-in User
    const currentAdminUser = useMemo(() => {
        try {
            const saved = localStorage.getItem('smartlocker_user');
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    }, []);

    const role = (currentAdminUser?.role || '').trim().toUpperCase();
    const isAdmin = role === 'ADMIN';

    // 2. Data States
    const [travelers, setTravelers] = useState<UserAdminListItemDto[]>([]);
    const [selectedCustomer, setSelectedCustomer] = useState<UserAdminListItemDto | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    // 3. Filter States
    const [searchQuery, setSearchQuery] = useState('');
    const [debtFilter, setDebtFilter] = useState<'ALL' | 'HAS_DEBT' | 'NO_DEBT'>('ALL');
    const [sortBy, setSortBy] = useState<'DEBT_DESC' | 'DEBT_ASC' | 'NAME_ASC'>('DEBT_DESC');

    // 4. Drawer & Action States
    const [debtInput, setDebtInput] = useState<string>('0');
    const [debtReason, setDebtReason] = useState<string>('');
    const [isUpdatingDebt, setIsUpdatingDebt] = useState<boolean>(false);
    const [isBatchBlocking, setIsBatchBlocking] = useState<boolean>(false);
    const [debtToClearCustomer, setDebtToClearCustomer] = useState<UserAdminListItemDto | null>(null);
    const [notification, setNotification] = useState<NotificationState | null>(null);

    // Synchronize drawer input when selectedCustomer changes
    useEffect(() => {
        if (selectedCustomer) {
            setDebtInput(String(Math.max(0, Number(selectedCustomer.overdueDebt || 0))));
            setDebtReason('');
        }
    }, [selectedCustomer?.id, selectedCustomer?.overdueDebt]);

    // 5. Fetch Travelers Only (Dependency [] so loadData is stable and never re-triggers infinite loop)
    const loadData = useCallback(async (isRefresh = false) => {
        if (isRefresh) setIsRefreshing(true);
        else setIsLoading(true);
        setFetchError(null);

        try {
            const res = await adminUserService.getUsers({
                role: 'TRAVELER',
                pageSize: 200,
            });

            if (res.success && res.data) {
                const rawList = Array.isArray(res.data) ? res.data : [];
                const onlyTravelers = rawList.filter(
                    (u: UserAdminListItemDto) => (u.role || '').toUpperCase() === 'TRAVELER'
                );
                setTravelers(onlyTravelers);

                // Update selectedCustomer if already selected
                setSelectedCustomer((prev) => {
                    if (!prev) return null;
                    const updated = onlyTravelers.find((u: UserAdminListItemDto) => u.id === prev.id);
                    return updated || prev;
                });
            } else {
                setFetchError(res.message || 'Không thể tải danh sách khách hàng.');
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setFetchError(axiosErr.response?.data?.message || 'Lỗi kết nối khi tải danh sách khách hàng.');
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // 6. KPIs Calculation
    const kpis = useMemo(() => {
        const totalTravelers = travelers.length;
        const debtors = travelers.filter((u) => Number(u.overdueDebt || 0) > 0);
        const debtorCount = debtors.length;
        const cleanCount = totalTravelers - debtorCount;
        const totalOverdueDebt = debtors.reduce((sum, u) => sum + Number(u.overdueDebt || 0), 0);
        const eligibleRate = totalTravelers > 0 ? Math.round((cleanCount / totalTravelers) * 100) : 100;

        return {
            totalTravelers,
            debtorCount,
            cleanCount,
            totalOverdueDebt,
            eligibleRate,
        };
    }, [travelers]);

    // 7. Filtered Travelers
    const filteredTravelers = useMemo(() => {
        let result = travelers;

        // Search filter
        if (searchQuery.trim()) {
            const q = searchQuery.toLowerCase().trim();
            result = result.filter(
                (u) =>
                    (u.fullName || '').toLowerCase().includes(q) ||
                    (u.email || '').toLowerCase().includes(q) ||
                    (u.phone || '').toLowerCase().includes(q)
            );
        }

        // Debt filter
        if (debtFilter === 'HAS_DEBT') {
            result = result.filter((u) => Number(u.overdueDebt || 0) > 0);
        } else if (debtFilter === 'NO_DEBT') {
            result = result.filter((u) => Number(u.overdueDebt || 0) <= 0);
        }

        if (sortBy === 'DEBT_ASC') {
            return [...result].sort((a, b) => Number(a.overdueDebt || 0) - Number(b.overdueDebt || 0));
        }
        if (sortBy === 'NAME_ASC') {
            return [...result].sort((a, b) => (a.fullName || a.email || '').localeCompare(b.fullName || b.email || '', 'vi'));
        }
        return [...result].sort((a, b) => Number(b.overdueDebt || 0) - Number(a.overdueDebt || 0));
    }, [travelers, searchQuery, debtFilter, sortBy]);
    const hasActiveFilter = searchQuery.trim() !== '' || debtFilter !== 'ALL' || sortBy !== 'DEBT_DESC';
    const resetFilters = () => {
        setSearchQuery('');
        setDebtFilter('ALL');
        setSortBy('DEBT_DESC');
    };
    const pgTravelers = usePagination(filteredTravelers, 10);

    // 8. Handle Xử lý thu nợ (Gạch nợ 0đ & Tự động mở lại quyền đặt tủ theo BR-P08)
    const handleExecuteClearDebt = async (customer: UserAdminListItemDto) => {
        if (!isAdmin) return;
        setIsUpdatingDebt(true);
        const amountStr = Number(customer.overdueDebt || 0).toLocaleString('vi-VN');
        const reason = t('Quản trị viên xác nhận đã thu đủ nợ cước ({amount} đ) — Gạch nợ & tự động mở lại quyền đặt tủ (BR-P08)', {
            amount: amountStr,
        });

        try {
            const res = await adminUserService.updateUserDebt(customer.id, {
                overdueDebt: 0,
                reason,
                autoSuspendIfDebt: false,
            });

            if (res.success) {
                const succMsg = t('Đã thu nợ ({amount} đ) thành công! Khách hàng {name} đã sạch nợ (0 đ) và được tự động mở lại quyền đặt tủ.', {
                    amount: amountStr,
                    name: customer.fullName || customer.email,
                });
                setNotification({ type: 'success', message: succMsg });
                // In-memory update
                setTravelers((prev) =>
                    prev.map((u) => (u.id === customer.id ? { ...u, overdueDebt: 0, isBookingBlocked: false } : u))
                );
                setSelectedCustomer((prev) =>
                    prev && prev.id === customer.id ? { ...prev, overdueDebt: 0, isBookingBlocked: false } : prev
                );
                setDebtToClearCustomer(null);
            } else {
                setNotification({ type: 'error', message: res.message ? t(res.message) : t('Thao tác thu nợ thất bại.') });
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setNotification({
                type: 'error',
                message: axiosErr.response?.data?.message ? t(axiosErr.response.data.message) : t('Có lỗi xảy ra khi gạch nợ.'),
            });
        } finally {
            setIsUpdatingDebt(false);
        }
    };

    // 9. Handle Save Manual Debt Adjustment
    const handleSaveDebtAdjustment = async () => {
        if (!selectedCustomer || !isAdmin) return;
        const parsed = Math.max(0, Number(debtInput || 0));
        if (Number.isNaN(parsed)) {
            setNotification({ type: 'error', message: t('Số tiền công nợ không hợp lệ.') });
            return;
        }

        setIsUpdatingDebt(true);
        const isDebt = parsed > 0;
        const reason =
            debtReason.trim() ||
            (isDebt
                ? t('Điều chỉnh dư nợ cước quá hạn: {amount} đ (Tạm khóa quyền đặt tủ)', {
                      amount: parsed.toLocaleString('vi-VN'),
                  })
                : t('Tất toán toàn bộ công nợ cước (0 đ) — Mở khóa quyền đặt tủ'));

        try {
            const res = await adminUserService.updateUserDebt(selectedCustomer.id, {
                overdueDebt: parsed,
                reason,
                autoSuspendIfDebt: false, // Maintain ACTIVE login so customer can pay via VietQR
            });

            if (res.success) {
                const succMsg = isDebt
                    ? t('Đã cập nhật dư nợ {amount} đ cho {name}. Khách bị tạm khóa đặt tủ theo BR-P08.', {
                          amount: parsed.toLocaleString('vi-VN'),
                          name: selectedCustomer.fullName || selectedCustomer.email,
                      })
                    : t('Đã xóa nợ về 0 đ cho {name}. Quyền đặt tủ đã được mở lại!', {
                          name: selectedCustomer.fullName || selectedCustomer.email,
                      });

                setNotification({ type: 'success', message: succMsg });
                // In-memory update
                setTravelers((prev) =>
                    prev.map((u) =>
                        u.id === selectedCustomer.id ? { ...u, overdueDebt: parsed, isBookingBlocked: isDebt } : u
                    )
                );
                setSelectedCustomer((prev) =>
                    prev && prev.id === selectedCustomer.id
                        ? { ...prev, overdueDebt: parsed, isBookingBlocked: isDebt }
                        : prev
                );
            } else {
                setNotification({ type: 'error', message: res.message ? t(res.message) : t('Cập nhật công nợ thất bại.') });
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setNotification({
                type: 'error',
                message: axiosErr.response?.data?.message ? t(axiosErr.response.data.message) : t('Có lỗi xảy ra khi cập nhật công nợ.'),
            });
        } finally {
            setIsUpdatingDebt(false);
        }
    };

    // 10. Handle Batch Block Debtors
    const handleBatchBlockDebtors = async () => {
        if (!isAdmin || kpis.debtorCount === 0) return;
        setIsBatchBlocking(true);
        try {
            const res = await adminUserService.blockAllDebtors(
                t('Tạm khóa quyền đặt tủ mới đối với tất cả khách hàng nợ cước quá hạn (BR-P08)')
            );
            if (res.success) {
                setNotification({
                    type: 'success',
                    message: t('Đã xác nhận tạm khóa quyền đặt tủ cho {n} khách nợ cước. Tài khoản vẫn duy trì hoạt động để đăng nhập quét QR thanh toán.', {
                        n: kpis.debtorCount,
                    }),
                });
                await loadData(true);
            } else {
                setNotification({ type: 'error', message: res.message ? t(res.message) : t('Thao tác hàng loạt thất bại.') });
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setNotification({
                type: 'error',
                message: axiosErr.response?.data?.message ? t(axiosErr.response.data.message) : t('Lỗi khi thực hiện thao tác hàng loạt.'),
            });
        } finally {
            setIsBatchBlocking(false);
        }
    };

    // 11. Export CSV
    const handleExportCsv = () => {
        if (filteredTravelers.length === 0) {
            setNotification({ type: 'error', message: t('Không có dữ liệu khách hàng để xuất CSV.') });
            return;
        }

        const headers = [t('Mã khách'), t('Họ và tên'), 'Email', t('Số điện thoại'), t('Dư nợ cước (VNĐ)'), t('Quyền đặt tủ'), t('Trạng thái tài khoản'), t('Ngày tạo')];
        const rows = filteredTravelers.map((u) => [
            u.id,
            `"${u.fullName || ''}"`,
            u.email,
            u.phone || '',
            u.overdueDebt || 0,
            Number(u.overdueDebt || 0) > 0 ? t('TẠM KHÓA ĐẶT TỦ (BR-P08)') : t('ĐƯỢC PHÉP ĐẶT TỦ'),
            u.status,
            u.createdAt,
        ]);

        const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `DS_Cong_No_Khach_Hang_${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        setNotification({ type: 'success', message: t('Đã xuất {n} khách hàng ra file CSV!', { n: filteredTravelers.length }) });
    };

    return (
        <div className="space-y-4">
            {/* Top Breadcrumb & Page Header */}
            <div>
                <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500 mb-1.5">
                    <span>{t('Quản trị')}</span>
                    <span>/</span>
                    <span>{t('Quản trị hệ thống')}</span>
                    <span>/</span>
                    <span className="text-blue-600 font-bold">{t('Quản lý dư nợ & Đặt tủ')}</span>
                </nav>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                                {t('Quản Lý Dư Nợ & Quyền Đặt Tủ')}
                            </h1>
                            <span className="px-2 py-0.5 rounded-md text-xs font-extrabold uppercase bg-amber-100 text-amber-800 border border-amber-200">
                                {t('CHỈ TÍNH TRAVELERS (KHÁCH THUÊ TỦ)')}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {t('Theo dõi công nợ cước quá hạn của khách hàng, tạm khóa quyền đặt tủ mới khi có nợ cước (vẫn giữ tài khoản hoạt động để khách đăng nhập thanh toán online).')}
                        </p>
                    </div>

                    {/* Action buttons on header */}
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {onNavigateUsers && (
                            <button
                                type="button"
                                onClick={onNavigateUsers}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
                            >
                                <span>{t('Quản lý tài khoản toàn hệ thống')}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                            </button>
                        )}

                        {isAdmin && (
                            <button
                                type="button"
                                onClick={handleBatchBlockDebtors}
                                disabled={isBatchBlocking || kpis.debtorCount === 0}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                <Lock className="w-3.5 h-3.5" />
                                <span>
                                    {isBatchBlocking
                                        ? t('Đang khóa...')
                                        : t('Tạm khóa đặt tủ tất cả khách nợ ({n})', { n: kpis.debtorCount })}
                                </span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* Error banner if fetch failed */}
            {fetchError && (
                <div className="p-3 rounded-xl border bg-rose-50 border-rose-200 text-rose-800 text-xs flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>{t(fetchError)}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => loadData(false)}
                        className="text-xs font-bold text-rose-700 underline cursor-pointer"
                    >
                        {t('Thử lại')}
                    </button>
                </div>
            )}

            {/* Notification Banner */}
            {notification && (
                <div
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 text-xs font-medium animate-in fade-in slide-in-from-top-2 duration-200 ${
                        notification.type === 'success'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                >
                    <div className="flex items-center gap-2.5">
                        {notification.type === 'success' ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                        )}
                        <span>{notification.message}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setNotification(null)}
                        className="text-slate-500 hover:text-slate-600 p-1 cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* KPI Cards Row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {/* KPI 1: Tổng dư nợ */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            {t('Tổng Dư Nợ Cước Quá Hạn')}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                            <Receipt className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-rose-600 mt-2 font-mono">
                        {kpis.totalOverdueDebt.toLocaleString('vi-VN')} đ
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {t('Cước phạt & phụ phí quá hạn chưa thu')}
                    </p>
                </div>

                {/* KPI 2: Khách hàng nợ cước */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            {t('Khách Hàng Đang Nợ Cước')}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <AlertTriangle className="w-4 h-4" />
                        </div>
                    </div>
                    <div className="flex items-baseline gap-2 mt-2">
                        <p className="text-xl sm:text-2xl font-extrabold text-slate-900">
                            {kpis.debtorCount}
                        </p>
                        <span className="text-xs text-slate-500 font-medium">{t('/ {n} khách', { n: kpis.totalTravelers })}</span>
                    </div>
                    <p className="text-xs text-amber-600 font-semibold mt-1">
                        {kpis.debtorCount > 0 ? t('Cần đôn đốc nộp phạt / thanh toán') : t('Không có khách nợ cước')}
                    </p>
                </div>

                {/* KPI 3: Tạm khóa đặt tủ */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            {t('Tạm Khóa Quyền Đặt Tủ')}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                            <Lock className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-rose-600 mt-2">
                        {kpis.debtorCount}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {t('Tự động chặn theo luật BR-P08')}
                    </p>
                </div>

                {/* KPI 4: Tỷ lệ đủ điều kiện */}
                <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                            {t('Đủ Điều Kiện Thuê Tủ')}
                        </span>
                        <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <CheckCircle2 className="w-4 h-4" />
                        </div>
                    </div>
                    <p className="text-xl sm:text-2xl font-extrabold text-emerald-600 mt-2 font-mono">
                        {kpis.eligibleRate}%
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                        {t('Sạch nợ & được phép đặt tủ ngay')}
                    </p>
                </div>
            </div>

            {/* Filter & Search Bar */}
            <div className="bg-white rounded-2xl p-3 border border-slate-200/80 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                {/* Search */}
                <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={t('Tìm khách hàng theo Tên, Email, Số điện thoại...')}
                        className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500/20"
                    />
                </div>

                {/* Filter buttons */}
                <div className="flex items-center gap-2 overflow-x-auto">
                    <button
                        type="button"
                        onClick={() => setDebtFilter('ALL')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                            debtFilter === 'ALL'
                                ? 'bg-blue-600 text-white shadow-xs'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                        {t('Tất cả khách ({n})', { n: kpis.totalTravelers })}
                    </button>
                    <button
                        type="button"
                        onClick={() => setDebtFilter('HAS_DEBT')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                            debtFilter === 'HAS_DEBT'
                                ? 'bg-rose-600 text-white shadow-xs'
                                : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                        }`}
                    >
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{t('Có nợ cước ({n})', { n: kpis.debtorCount })}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setDebtFilter('NO_DEBT')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                            debtFilter === 'NO_DEBT'
                                ? 'bg-emerald-600 text-white shadow-xs'
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                        }`}
                    >
                        {t('Sạch nợ ({n})', { n: kpis.cleanCount })}
                    </button>

                    <label className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 shrink-0">
                        <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
                        <select
                            aria-label={t('Sắp xếp danh sách dư nợ')}
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as 'DEBT_DESC' | 'DEBT_ASC' | 'NAME_ASC')}
                            className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-hidden cursor-pointer"
                        >
                            <option value="DEBT_DESC">{t('Dư nợ cao → thấp')}</option>
                            <option value="DEBT_ASC">{t('Dư nợ thấp → cao')}</option>
                            <option value="NAME_ASC">{t('Tên khách A → Z')}</option>
                        </select>
                    </label>

                    {hasActiveFilter && (
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 text-xs font-semibold whitespace-nowrap transition cursor-pointer"
                        >
                            <RotateCcw className="w-3 h-3" />
                            {t('Xóa lọc')}
                        </button>
                    )}

                    <button
                        type="button"
                        onClick={handleExportCsv}
                        className="p-2 text-slate-500 hover:text-slate-800 bg-slate-50 hover:bg-slate-100 rounded-xl transition cursor-pointer border border-slate-200/80"
                        title={t('Xuất CSV')}
                    >
                        <Download className="w-4 h-4" />
                    </button>

                    <button
                        type="button"
                        onClick={() => loadData(true)}
                        disabled={isRefreshing}
                        className="p-2 text-slate-500 hover:text-blue-600 bg-slate-50 hover:bg-slate-100 rounded-xl transition cursor-pointer border border-slate-200/80"
                        title={t('Làm mới')}
                    >
                        <RotateCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
                    </button>
                </div>
            </div>

            {/* Main Content Workspace: Split Table + Drawer Panel */}
            <div className={`grid grid-cols-1 ${selectedCustomer ? 'lg:grid-cols-12' : ''} gap-4 items-start`}>
                {/* Table column */}
                <div className={`${selectedCustomer ? 'lg:col-span-7 xl:col-span-8' : 'w-full'} bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden`}>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/70 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                                    <th className="py-3 px-4">{t('Khách hàng')}</th>
                                    <th className="py-3 px-4">{t('Dư nợ cước quá hạn')}</th>
                                    <th className="py-3 px-4">{t('Quyền đặt tủ (Booking)')}</th>
                                    <th className="py-3 px-4">{t('Tài khoản đăng nhập')}</th>
                                    <th className="py-3 px-4">{t('Ngày đăng ký')}</th>
                                    <th className="py-3 px-4 text-right">{t('Thao tác xử lý')}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                                {isLoading ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-slate-500">
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <RotateCw className="w-6 h-6 animate-spin text-blue-600" />
                                                <span>{t('Đang tải danh sách công nợ khách hàng...')}</span>
                                            </div>
                                        </td>
                                    </tr>
                                ) : filteredTravelers.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="py-12 text-center text-slate-500">
                                            <div className="flex flex-col items-center justify-center gap-2">
                                                <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                                                <p className="font-semibold text-slate-700">
                                                    {searchQuery || debtFilter !== 'ALL'
                                                        ? t('Không tìm thấy khách hàng phù hợp với bộ lọc')
                                                        : t('Tất cả khách hàng đều sạch nợ và đủ điều kiện thuê tủ!')}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    pgTravelers.pageItems.map((user) => {
                                        const debtAmount = Math.max(0, Number(user.overdueDebt || 0));
                                        const hasDebt = debtAmount > 0;
                                        const isSelected = selectedCustomer?.id === user.id;

                                        return (
                                            <tr
                                                key={user.id}
                                                onClick={() => setSelectedCustomer(user)}
                                                className={`transition-colors cursor-pointer group ${
                                                    isSelected
                                                        ? 'bg-blue-50/80 hover:bg-blue-50'
                                                        : hasDebt
                                                        ? 'bg-rose-50/25 hover:bg-rose-50/50'
                                                        : 'hover:bg-slate-50/80'
                                                }`}
                                            >
                                                {/* Info */}
                                                <td className="py-3 px-4">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-extrabold text-xs shrink-0 border border-slate-200/60 shadow-2xs">
                                                            {getInitials(user.fullName)}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="flex items-center gap-1.5">
                                                                <span className="font-bold text-slate-800 truncate">
                                                                    {user.fullName || t('Khách tại kiosk')}
                                                                </span>
                                                                {isSelected && (
                                                                    <span className="px-1.5 py-0.2 rounded text-xs font-bold bg-blue-600 text-white">
                                                                        {t('ĐANG CHỌN')}
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="text-xs text-slate-500 truncate font-mono">
                                                                {user.email}
                                                            </div>
                                                            {user.phone && (
                                                                <div className="text-xs text-slate-500 font-mono">
                                                                    {user.phone}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>

                                                {/* Overdue Debt */}
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    {hasDebt ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-rose-100 text-rose-700 border border-rose-200 font-mono">
                                                            <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                                            <span>{debtAmount.toLocaleString('vi-VN')} đ</span>
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                                            <span>{t('0 đ (Sạch nợ)')}</span>
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Booking Access Status */}
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    {hasDebt ? (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                                            <Lock className="w-3.5 h-3.5 text-rose-600" />
                                                            <span>{t('Tạm khóa đặt tủ')}</span>
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                                            <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                                                            <span>{t('Được phép đặt tủ')}</span>
                                                        </span>
                                                    )}
                                                </td>

                                                {/* Account Login Status */}
                                                <td className="py-3 px-4 whitespace-nowrap">
                                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                                        <span>{t('Hoạt động (Có thể login trả tiền)')}</span>
                                                    </span>
                                                </td>

                                                {/* Created At */}
                                                <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-mono text-xs">
                                                    {t(formatDate(user.createdAt))}
                                                </td>

                                                {/* Actions */}
                                                <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {isAdmin && hasDebt && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setDebtToClearCustomer(user)}
                                                                disabled={isUpdatingDebt}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-lg border border-emerald-200 transition cursor-pointer shadow-2xs"
                                                                title={t('Xác nhận đã thu nợ {amount} đ', {
                                                                    amount: Number(user.overdueDebt || 0).toLocaleString('vi-VN'),
                                                                })}
                                                            >
                                                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                                                <span>{t('Thu nợ (0 đ)')}</span>
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => setSelectedCustomer(user)}
                                                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer border ${
                                                                hasDebt
                                                                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                                                    : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                                                            }`}
                                                            title={t('Xem chi tiết công nợ & thao tác')}
                                                        >
                                                            <Receipt className="w-3.5 h-3.5" />
                                                            <span>{t('Chi tiết')}</span>
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                    <div className="px-4 pb-3 border-t border-slate-100">
                        <Pagination page={pgTravelers.page} totalPages={pgTravelers.totalPages} total={filteredTravelers.length} from={pgTravelers.from} to={pgTravelers.to} onPageChange={pgTravelers.setPage} label="khách hàng" />
                    </div>
                </div>

                {/* Right Column: Sliding Customer Debt Detail Drawer */}
                {selectedCustomer && (
                    <div className="lg:col-span-5 xl:col-span-4 sticky top-6 animate-in fade-in slide-in-from-right-4 duration-200">
                        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-lg p-5 space-y-5">
                            {/* Drawer Header */}
                            <div className="flex items-start justify-between pb-3 border-b border-slate-100">
                                <div>
                                    <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                                        {t('HỒ SƠ CÔNG NỢ KHÁCH HÀNG')}
                                    </span>
                                    <h3 className="text-base font-extrabold text-slate-900 mt-1">
                                        {selectedCustomer.fullName || t('Khách tại kiosk')}
                                    </h3>
                                    <p className="text-xs text-slate-500 font-mono">{selectedCustomer.email}</p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSelectedCustomer(null)}
                                    className="p-1 text-slate-500 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            {/* Customer Profile Mini Card */}
                            <div className="space-y-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-100">
                                <div className="flex items-center gap-2 text-slate-600">
                                    <User className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                    <span>{t('Họ tên:')}</span>
                                    <strong className="text-slate-800 ml-auto">
                                        {selectedCustomer.fullName || t('Chưa cập nhật')}
                                    </strong>
                                </div>
                                <div className="flex items-center gap-2 text-slate-600">
                                    <Mail className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                    <span>Email:</span>
                                    <span className="text-slate-800 ml-auto font-mono text-xs truncate max-w-[180px]">
                                        {selectedCustomer.email}
                                    </span>
                                </div>
                                {selectedCustomer.phone && (
                                    <div className="flex items-center gap-2 text-slate-600">
                                        <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                        <span>{t('Điện thoại:')}</span>
                                        <strong className="text-slate-800 ml-auto font-mono">
                                            {selectedCustomer.phone}
                                        </strong>
                                    </div>
                                )}
                                <div className="flex items-center gap-2 text-slate-600">
                                    <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                                    <span>{t('Ngày tạo:')}</span>
                                    <span className="text-slate-800 ml-auto font-mono text-xs">
                                        {t(formatDate(selectedCustomer.createdAt))}
                                    </span>
                                </div>
                            </div>

                            {/* Section: Booking Access Control (Quy tắc BR-P08) */}
                            <div className="p-4 rounded-xl border space-y-3 bg-white border-slate-200">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                        <Lock className="w-4 h-4 text-slate-600" />
                                        <span>{t('Quyền đặt tủ (Booking)')}</span>
                                    </span>
                                    {Number(selectedCustomer.overdueDebt || 0) > 0 ? (
                                        <span className="px-2 py-0.5 rounded text-xs font-extrabold bg-rose-100 text-rose-700 border border-rose-200">
                                            {t('TẠM KHÓA ĐẶT TỦ (DO NỢ CƯỚC)')}
                                        </span>
                                    ) : (
                                        <span className="px-2 py-0.5 rounded text-xs font-extrabold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                            {t('ĐƯỢC PHÉP ĐẶT TỦ')}
                                        </span>
                                    )}
                                </div>

                                <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100 leading-relaxed">
                                    {Number(selectedCustomer.overdueDebt || 0) > 0
                                        ? t('Khách hàng này đang bị tạm dừng quyền tạo đơn đặt tủ mới theo quy tắc BR-P08 do có nợ cước. Tài khoản vẫn duy trì ACTIVE để khách đăng nhập quét VietQR PayOS thanh toán online.')
                                        : t('Khách hàng không có nợ quá hạn và hoàn toàn đủ điều kiện tạo đơn đặt tủ mới tại mọi trạm trong hệ thống.')}
                                </p>

                                {isAdmin && Number(selectedCustomer.overdueDebt || 0) > 0 && (
                                    <div className="pt-1">
                                        <button
                                            type="button"
                                            onClick={() => setDebtToClearCustomer(selectedCustomer)}
                                            disabled={isUpdatingDebt}
                                            className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-500/20 disabled:opacity-50"
                                        >
                                            <CheckCircle2 className="w-4 h-4" />
                                            <span>
                                                {isUpdatingDebt
                                                    ? t('Đang xử lý...')
                                                    : t('Xác nhận đã thu nợ ({amount} đ) — Mở khóa đặt tủ', {
                                                          amount: Number(selectedCustomer.overdueDebt || 0).toLocaleString('vi-VN'),
                                                      })}
                                            </span>
                                        </button>
                                    </div>
                                )}
                            </div>

                            {/* Section: Debt Status & Adjustment Card */}
                            <div className="p-4 rounded-xl border space-y-3 bg-white border-slate-200">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                                        <Receipt className="w-4 h-4 text-amber-600" />
                                        <span>{t('Dư nợ cước hiện tại')}</span>
                                    </span>
                                    <span
                                        className={`px-2 py-0.5 rounded text-xs font-extrabold font-mono ${
                                            Number(selectedCustomer.overdueDebt || 0) > 0
                                                ? 'bg-rose-100 text-rose-700'
                                                : 'bg-emerald-100 text-emerald-700'
                                        }`}
                                    >
                                        {Number(selectedCustomer.overdueDebt || 0).toLocaleString('vi-VN')} đ
                                    </span>
                                </div>

                                <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/80 text-xs text-amber-900 space-y-1">
                                    <p className="font-bold flex items-center gap-1">
                                        <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                                        <span>{t('Quy tắc kiến trúc BR-P08:')}</span>
                                    </p>
                                    <p className="text-[10.5px] leading-relaxed">
                                        {t('Khi dư nợ > 0 đ, hệ thống tự động')} <strong>{t('tạm khóa quyền đặt tủ mới')}</strong>. {t('Tài khoản vẫn duy trì trạng thái')} <strong>ACTIVE</strong> {t('để khách hàng đăng nhập xem hóa đơn và quét mã QR PayOS thanh toán online.')}
                                    </p>
                                </div>

                                {/* Manual Debt Adjustment Form */}
                                <div className="space-y-2 pt-2 border-t border-slate-100">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-semibold text-slate-700">
                                            {t('Điều chỉnh mức nợ:')}
                                        </label>
                                        <div className="flex items-center gap-1">
                                            <button
                                                type="button"
                                                onClick={() => setDebtInput('0')}
                                                className="px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 hover:bg-emerald-200 text-emerald-700 transition cursor-pointer"
                                            >
                                                {t('0 đ (Sạch nợ)')}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setDebtInput(String(Math.max(0, Number(debtInput || 0)) + 30000))}
                                                className="px-2 py-0.5 rounded text-xs font-bold bg-rose-100 hover:bg-rose-200 text-rose-700 transition cursor-pointer"
                                            >
                                                +30.000 đ
                                            </button>
                                        </div>
                                    </div>
                                    <input
                                        type="number"
                                        min="0"
                                        step="1000"
                                        value={debtInput}
                                        onChange={(e) => setDebtInput(e.target.value)}
                                        disabled={isUpdatingDebt}
                                        className="w-full px-3 py-2 text-xs font-mono font-bold bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 text-slate-800"
                                        placeholder={t('Nhập số tiền dư nợ (VNĐ)...')}
                                    />

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            {t('Lý do điều chỉnh nợ:')}
                                        </label>
                                        <input
                                            type="text"
                                            value={debtReason}
                                            onChange={(e) => setDebtReason(e.target.value)}
                                            disabled={isUpdatingDebt}
                                            className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-hidden focus:ring-2 focus:ring-blue-500/20 text-slate-700"
                                            placeholder={t('VD: Quá hạn gửi đồ chưa trả phụ phí...')}
                                        />
                                    </div>

                                    <button
                                        type="button"
                                        onClick={handleSaveDebtAdjustment}
                                        disabled={isUpdatingDebt}
                                        className="w-full py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                                    >
                                        <Save className="w-3.5 h-3.5" />
                                        <span>{isUpdatingDebt ? t('Đang cập nhật...') : t('Lưu mức nợ')}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Xác nhận thu nợ / gạch nợ */}
            {debtToClearCustomer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
                    <div className="bg-white rounded-2xl max-w-md w-full border border-slate-200 shadow-2xl p-5 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                    {t('Xác nhận đã thu nợ cước')}
                                </h3>
                                <p className="text-xs text-slate-500">
                                    {t('Khách hàng:')} <strong className="text-slate-800">{debtToClearCustomer.fullName || debtToClearCustomer.email}</strong>
                                </p>
                            </div>
                        </div>

                        <div className="p-3.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl space-y-2 text-xs text-emerald-900">
                            <div className="flex justify-between items-center">
                                <span className="text-emerald-700 font-medium">{t('Số tiền nợ cần tất toán:')}</span>
                                <strong className="text-sm font-extrabold text-emerald-800 font-mono">
                                    {Number(debtToClearCustomer.overdueDebt || 0).toLocaleString('vi-VN')} đ
                                </strong>
                            </div>
                            <p className="text-xs text-emerald-700 leading-relaxed">
                                {t('Khi bấm xác nhận, hệ thống sẽ gạch nợ đưa số dư về')} <strong>0 đ</strong> {t('và tự động')} <strong>{t('mở lại quyền đặt tủ mới')}</strong> {t('cho khách hàng theo đúng quy tắc BR-P08.')}
                            </p>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                            <button
                                type="button"
                                onClick={() => setDebtToClearCustomer(null)}
                                disabled={isUpdatingDebt}
                                className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer font-semibold text-xs disabled:opacity-50"
                            >
                                {t('Hủy bỏ')}
                            </button>
                            <button
                                type="button"
                                onClick={() => handleExecuteClearDebt(debtToClearCustomer)}
                                disabled={isUpdatingDebt}
                                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold text-xs transition cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                            >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{isUpdatingDebt ? t('Đang cập nhật...') : t('Xác nhận đã thu đủ tiền')}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
