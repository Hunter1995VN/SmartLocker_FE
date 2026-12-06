/**
 * AD-FE-05: Quản lý khách hàng & Kiểm soát dư nợ
 * Giao diện quản lý danh sách khách hàng thuê tủ (Traveler), theo dõi dư nợ quá hạn & chặn tài khoản vi phạm.
 */
import { useState, useEffect, useCallback, useMemo } from 'react';
import {
    Receipt,
    CheckCircle2,
    AlertCircle,
    X,
    ArrowRight,
} from 'lucide-react';
import adminUserService from '../../../api/adminUserService';
import type {
    UserAdminListItemDto,
    UserRole,
} from '../../../api/adminUserService';
import UserKpiSummaryCards from './UserKpiSummaryCards';
import UserFilterBar, { type UserSortKey } from './UserFilterBar';
import UserTable from './UserTable';
import UserDetailControlPanel from './UserDetailControlPanel';
import UserActionConfirmModal, { type ActionType } from './UserActionConfirmModal';
import { useT } from '../../../i18n';

interface NotificationState {
    type: 'success' | 'error';
    message: string;
}

interface InternalUsersManagementViewProps {
    onNavigateDebt?: () => void;
}

export default function InternalUsersManagementView({
    onNavigateDebt,
}: InternalUsersManagementViewProps = {}) {
    const t = useT();
    // 1. Current Logged-in User & Authorization check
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
    const [users, setUsers] = useState<UserAdminListItemDto[]>([]);
    const [selectedUser, setSelectedUser] = useState<UserAdminListItemDto | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [fetchError, setFetchError] = useState<string | null>(null);

    // 3. Filter States
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<string>('ALL'); // 'ALL' | 'ACTIVE' | 'BOOKING_BLOCKED' | 'SUSPENDED' | 'PENDING_VERIFICATION'
    const [roleFilter, setRoleFilter] = useState<string>('ALL'); // 'ALL' | 'STAFF' | 'ADMIN' | 'TRAVELER'
    const [fromDate, setFromDate] = useState('');
    const [toDate, setToDate] = useState('');
    const [sortBy, setSortBy] = useState<UserSortKey>('NEWEST');

    // 4. Feedback / Toast
    const [notification, setNotification] = useState<NotificationState | null>(null);

    // 5. Modal & Action States
    const [confirmModalOpen, setConfirmModalOpen] = useState(false);
    const [confirmActionType, setConfirmActionType] = useState<ActionType>('LOCK');
    const [confirmTargetUser, setConfirmTargetUser] = useState<UserAdminListItemDto | null>(null);
    const [confirmTargetRole, setConfirmTargetRole] = useState<UserRole | undefined>(undefined);
    const [isProcessingAction, setIsProcessingAction] = useState(false);
    const [isUpdatingRole, setIsUpdatingRole] = useState(false);

    // Auto-dismiss notification after 4.5s
    useEffect(() => {
        if (!notification) return;
        const timer = setTimeout(() => setNotification(null), 4500);
        return () => clearTimeout(timer);
    }, [notification]);

    // 6. Fetch Users from Backend API
    const loadUsers = useCallback(async (isRefresh = false) => {
        if (isRefresh) {
            setIsRefreshing(true);
        } else {
            setIsLoading(true);
        }
        setFetchError(null);

        try {
            const res = await adminUserService.getUsers({ pageSize: 200 });
            if (res.success && res.data) {
                setUsers(res.data);
                setSelectedUser((prev) => {
                    if (!prev) return null;
                    const found = res.data?.find((u) => u.id === prev.id);
                    return found || null;
                });
            } else {
                setFetchError(res.message || 'Không thể tải danh sách tài khoản');
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setFetchError(
                axiosErr.response?.data?.message || 'Lỗi kết nối máy chủ khi tải danh sách người dùng'
            );
        } finally {
            setIsLoading(false);
            setIsRefreshing(false);
        }
    }, []);

    useEffect(() => {
        loadUsers();
    }, [loadUsers]);

    // 7. Filter, Date Range & Sort Logic
    const filteredUsers = useMemo(() => {
        const fromTs = fromDate ? new Date(`${fromDate}T00:00:00`).getTime() : null;
        const toTs = toDate ? new Date(`${toDate}T23:59:59.999`).getTime() : null;

        const list = users.filter((u) => {
            // Search match (name, email, phone)
            const query = searchQuery.trim().toLowerCase();
            const matchSearch =
                !query ||
                (u.fullName && u.fullName.toLowerCase().includes(query)) ||
                (u.email && u.email.toLowerCase().includes(query)) ||
                (u.phone && u.phone.toLowerCase().includes(query));

            // Status filter (ALL, ACTIVE, BOOKING_BLOCKED, SUSPENDED, PENDING_VERIFICATION)
            const isBlockedBooking =
                (u.status || '').toUpperCase() === 'ACTIVE' &&
                (u.role || '').toUpperCase() === 'TRAVELER' &&
                (Number(u.overdueDebt || 0) > 0 || Boolean(u.isBookingBlocked));

            let matchStatus = true;
            if (statusFilter === 'ALL') {
                matchStatus = true;
            } else if (statusFilter === 'BOOKING_BLOCKED') {
                matchStatus = isBlockedBooking;
            } else if (statusFilter === 'ACTIVE') {
                matchStatus = (u.status || '').toUpperCase() === 'ACTIVE' && !isBlockedBooking;
            } else {
                matchStatus = (u.status || '').toUpperCase() === statusFilter.toUpperCase();
            }

            // Role filter
            const matchRole =
                roleFilter === 'ALL' ||
                (u.role || '').toUpperCase() === roleFilter.toUpperCase();

            // Created date range filter
            let matchDate = true;
            if (fromTs !== null || toTs !== null) {
                const createdTs = u.createdAt ? new Date(u.createdAt).getTime() : NaN;
                if (isNaN(createdTs)) matchDate = false;
                else {
                    if (fromTs !== null && createdTs < fromTs) matchDate = false;
                    if (toTs !== null && createdTs > toTs) matchDate = false;
                }
            }

            return matchSearch && matchStatus && matchRole && matchDate;
        });

        if (sortBy === 'NAME_ASC') {
            return [...list].sort((a, b) => (a.fullName || a.email || '').localeCompare(b.fullName || b.email || '', 'vi'));
        }
        if (sortBy === 'DEBT_DESC') {
            return [...list].sort((a, b) => Number(b.overdueDebt || 0) - Number(a.overdueDebt || 0));
        }
        return [...list].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
    }, [users, searchQuery, statusFilter, roleFilter, fromDate, toDate, sortBy]);

    const hasActiveFilter =
        searchQuery.trim() !== '' ||
        statusFilter !== 'ALL' ||
        roleFilter !== 'ALL' ||
        fromDate !== '' ||
        toDate !== '' ||
        sortBy !== 'NEWEST';

    const handleResetFilters = () => {
        setSearchQuery('');
        setStatusFilter('ALL');
        setRoleFilter('ALL');
        setFromDate('');
        setToDate('');
        setSortBy('NEWEST');
    };

    // Counters for Quick Tab Badges
    const counters = useMemo(() => {
        const isBookingBlockedFn = (u: UserAdminListItemDto) =>
            (u.status || '').toUpperCase() === 'ACTIVE' &&
            (u.role || '').toUpperCase() === 'TRAVELER' &&
            (Number(u.overdueDebt || 0) > 0 || Boolean(u.isBookingBlocked));

        const total = users.length;
        const bookingBlocked = users.filter(isBookingBlockedFn).length;
        const activeNormal = users.filter((u) => (u.status || '').toUpperCase() === 'ACTIVE' && !isBookingBlockedFn(u)).length;
        const suspended = users.filter((u) => (u.status || '').toUpperCase() === 'SUSPENDED').length;
        const pending = users.filter((u) => (u.status || '').toUpperCase() === 'PENDING_VERIFICATION').length;

        return {
            total,
            active: activeNormal,
            bookingBlocked,
            suspended,
            pending,
        };
    }, [users]);

    // 8. Action Handlers
    const handleTriggerLock = (user: UserAdminListItemDto) => {
        setConfirmTargetUser(user);
        setConfirmActionType('LOCK');
        setConfirmModalOpen(true);
    };
    const handleTriggerActivate = (user: UserAdminListItemDto) => {
        setConfirmTargetUser(user);
        setConfirmActionType('ACTIVATE');
        setConfirmModalOpen(true);
    };

    const handleTriggerChangeRole = (user: UserAdminListItemDto) => {
        setConfirmTargetUser(user);
        setConfirmActionType('CHANGE_ROLE');
        const nextRole: UserRole =
            (user.role || '').toUpperCase() === 'TRAVELER'
                ? 'STAFF'
                : (user.role || '').toUpperCase() === 'STAFF'
                ? 'ADMIN'
                : 'STAFF';
        setConfirmTargetRole(nextRole);
        setConfirmModalOpen(true);
    };

    const handleExecuteConfirmAction = async (reason?: string) => {
        if (!confirmTargetUser) return;
        setIsProcessingAction(true);

        try {
            if (confirmActionType === 'LOCK') {
                const res = await adminUserService.updateUserStatus(confirmTargetUser.id, {
                    status: 'SUSPENDED',
                    reason: reason || t('Quản trị viên tạm khóa đăng nhập hệ thống'),
                });
                if (res.success) {
                    setNotification({
                        type: 'success',
                        message: t('Đã tạm khóa đăng nhập tài khoản của {name} thành công.', {
                            name: confirmTargetUser.fullName || confirmTargetUser.email,
                        }),
                    });
                    await loadUsers(true);
                } else {
                    setNotification({
                        type: 'error',
                        message: res.message ? t(res.message) : t('Thao tác tạm khóa tài khoản thất bại.'),
                    });
                }
            } else if (confirmActionType === 'ACTIVATE') {
                const res = await adminUserService.updateUserStatus(confirmTargetUser.id, {
                    status: 'ACTIVE',
                    reason: t('Quản trị viên kích hoạt tài khoản đăng nhập'),
                });
                if (res.success) {
                    setNotification({
                        type: 'success',
                        message: t('Đã mở khóa đăng nhập tài khoản của {name} thành công.', {
                            name: confirmTargetUser.fullName || confirmTargetUser.email,
                        }),
                    });
                    await loadUsers(true);
                } else {
                    setNotification({
                        type: 'error',
                        message: res.message ? t(res.message) : t('Thao tác kích hoạt tài khoản thất bại.'),
                    });
                }
            } else if (confirmActionType === 'CHANGE_ROLE' && confirmTargetRole) {
                const res = await adminUserService.updateUserRole(confirmTargetUser.id, {
                    role: confirmTargetRole,
                });
                if (res.success) {
                    setNotification({
                        type: 'success',
                        message: t('Đã cập nhật vai trò tài khoản thành {role} thành công.', {
                            role: confirmTargetRole,
                        }),
                    });
                    await loadUsers(true);
                } else {
                    setNotification({
                        type: 'error',
                        message: res.message ? t(res.message) : t('Cập nhật vai trò thất bại.'),
                    });
                }
            }
            setConfirmModalOpen(false);
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setNotification({
                type: 'error',
                message: axiosErr.response?.data?.message ? t(axiosErr.response.data.message) : t('Có lỗi xảy ra khi thực hiện thao tác.'),
            });
        } finally {
            setIsProcessingAction(false);
        }
    };

    const handleSaveRoleFromPanel = async (userId: string, newRole: UserRole) => {
        setIsUpdatingRole(true);
        try {
            const res = await adminUserService.updateUserRole(userId, { role: newRole });
            if (res.success) {
                setNotification({
                    type: 'success',
                    message: t('Đã cập nhật vai trò tài khoản thành {role} thành công.', { role: newRole }),
                });
                await loadUsers(true);
            } else {
                setNotification({
                    type: 'error',
                    message: res.message ? t(res.message) : t('Cập nhật vai trò thất bại.'),
                });
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setNotification({
                type: 'error',
                message: axiosErr.response?.data?.message ? t(axiosErr.response.data.message) : t('Có lỗi xảy ra khi cập nhật vai trò.'),
            });
        } finally {
            setIsUpdatingRole(false);
        }
    };

    // Export CSV
    const handleExportCsv = () => {
        if (filteredUsers.length === 0) {
            setNotification({
                type: 'error',
                message: t('Không có dữ liệu tài khoản để xuất CSV.'),
            });
            return;
        }

        const headers = ['ID', t('Họ và tên'), 'Email', t('Số điện thoại'), t('Vai trò'), t('Trạng thái tài khoản'), t('Dư nợ quá hạn (VNĐ)'), t('Ngày tạo')];
        const csvRows = [headers.join(',')];

        filteredUsers.forEach((u) => {
            const isBlockedBooking =
                (u.status || '').toUpperCase() === 'ACTIVE' &&
                (u.role || '').toUpperCase() === 'TRAVELER' &&
                (Number(u.overdueDebt || 0) > 0 || Boolean(u.isBookingBlocked));

            const displayStatus =
                (u.status || '').toUpperCase() === 'SUSPENDED'
                    ? t('Tạm khóa đăng nhập')
                    : isBlockedBooking
                    ? t('Tạm khóa đặt tủ')
                    : (u.status || '').toUpperCase() === 'PENDING_VERIFICATION'
                    ? t('Chờ xác nhận')
                    : t('Hoạt động bình thường');

            const row = [
                `"${u.id}"`,
                `"${(u.fullName || '').replace(/"/g, '""')}"`,
                `"${(u.email || '').replace(/"/g, '""')}"`,
                `"${(u.phone || '').replace(/"/g, '""')}"`,
                `"${u.role || ''}"`,
                `"${displayStatus}"`,
                `"${u.overdueDebt || 0}"`,
                `"${u.createdAt || ''}"`,
            ];
            csvRows.push(row.join(','));
        });

        const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `SmartLocker_TaiKhoan_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setNotification({
            type: 'success',
            message: t('Đã xuất danh sách {n} tài khoản ra file CSV!', { n: filteredUsers.length }),
        });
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
                    <span className="text-blue-600 font-bold">
                        {t('Quản lý tài khoản')}
                    </span>
                </nav>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div>
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                                {t('Quản Lý Tài Khoản Hệ Thống')}
                            </h1>
                            <span className="px-2 py-0.5 rounded-md text-xs font-extrabold uppercase bg-blue-100 text-blue-700 border border-blue-200">
                                {t('TOÀN BỘ TÀI KHOẢN (TRAVELER, STAFF, ADMIN)')}
                            </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {t('Quản lý toàn bộ tài khoản trong hệ thống, phân quyền vai trò và phân định rõ ràng giữa tạm khóa đăng nhập hệ thống vs tạm khóa quyền đặt tủ mới.')}
                        </p>
                    </div>

                    {/* Action buttons on header */}
                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {onNavigateDebt && (
                            <button
                                type="button"
                                onClick={onNavigateDebt}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold rounded-xl border border-amber-200 transition cursor-pointer"
                            >
                                <Receipt className="w-4 h-4 text-amber-600" />
                                <span>{t('Quản lý dư nợ (Travelers)')}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-amber-600" />
                            </button>
                        )}
                    </div>
                </div>
            </div>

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

            {/* Section 1: KPI Summary Cards Row */}
            <UserKpiSummaryCards users={users} isLoading={isLoading} />

            {/* Section 2: Filter Tabs & Search Controls */}
            <UserFilterBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                statusFilter={statusFilter}
                onStatusFilterChange={setStatusFilter}
                roleFilter={roleFilter}
                onRoleFilterChange={setRoleFilter}
                fromDate={fromDate}
                onFromDateChange={setFromDate}
                toDate={toDate}
                onToDateChange={setToDate}
                sortBy={sortBy}
                onSortByChange={setSortBy}
                filteredCount={filteredUsers.length}
                hasActiveFilter={hasActiveFilter}
                onResetFilters={handleResetFilters}
                totalCount={counters.total}
                activeCount={counters.active}
                bookingBlockedCount={counters.bookingBlocked}
                suspendedCount={counters.suspended}
                pendingCount={counters.pending}
                onRefresh={() => loadUsers(true)}
                isRefreshing={isRefreshing}
                onExportCsv={handleExportCsv}
                isAdmin={isAdmin}
                showCreateStaff={false}
            />

            {/* Section 3: Workspace (Table & Detail Panel) */}
            <div className={`grid grid-cols-1 ${selectedUser ? 'lg:grid-cols-12' : ''} gap-5 items-start`}>
                {/* Table column */}
                <div className={selectedUser ? 'lg:col-span-7 xl:col-span-8' : 'w-full'}>
                    <UserTable
                        users={filteredUsers}
                        selectedUserId={selectedUser?.id}
                        onSelectUser={(u) => setSelectedUser(u)}
                        isLoading={isLoading}
                        isError={Boolean(fetchError)}
                        errorMessage={fetchError || undefined}
                        onRetry={() => loadUsers(false)}
                        onResetFilters={() => {
                            setSearchQuery('');
                            setStatusFilter('ALL');
                            setRoleFilter('ALL');
                        }}
                        isAdmin={isAdmin}
                        onTriggerLock={handleTriggerLock}
                        onTriggerActivate={handleTriggerActivate}
                        onTriggerChangeRole={handleTriggerChangeRole}
                    />
                </div>

                {/* Detail Control Panel column */}
                {selectedUser && (
                    <div className="lg:col-span-5 xl:col-span-4 sticky top-6">
                        <UserDetailControlPanel
                            user={selectedUser}
                            onClose={() => setSelectedUser(null)}
                            isAdmin={isAdmin}
                            onTriggerLock={handleTriggerLock}
                            onTriggerActivate={handleTriggerActivate}
                            onSaveRole={handleSaveRoleFromPanel}
                            isUpdatingRole={isUpdatingRole}
                        />
                    </div>
                )}
            </div>

            {/* Section 4: Action Confirmation Modal */}
            {confirmTargetUser && (
                <UserActionConfirmModal
                    isOpen={confirmModalOpen}
                    onClose={() => setConfirmModalOpen(false)}
                    actionType={confirmActionType}
                    user={confirmTargetUser}
                    targetRole={confirmTargetRole}
                    onConfirm={handleExecuteConfirmAction}
                    isProcessing={isProcessingAction}
                />
            )}
        </div>
    );
}
