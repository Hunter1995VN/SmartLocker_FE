/**
 * AD-FE-05: Quản lý tài khoản hệ thống
 * Bảng hiển thị danh sách toàn bộ tài khoản (Traveler, Staff, Admin)
 * Phân định rõ ràng trạng thái: Tạm khóa đăng nhập / Tạm khóa đặt tủ / Hoạt động bình thường.
 */
import {
    Shield,
    UserCheck,
    Lock,
    Unlock,
    Eye,
    Users,
    AlertCircle,
    UserCog,
} from 'lucide-react';
import type { UserAdminListItemDto } from '../../../api/adminUserService';
import {
    getRoleConfig,
    getUserAccountStatus,
    formatDate,
    getInitials,
} from './userConstants';
import Pagination, { usePagination } from '../Pagination';
import { useT } from '../../../i18n';

interface UserTableProps {
    users: UserAdminListItemDto[];
    selectedUserId?: string;
    onSelectUser: (user: UserAdminListItemDto) => void;
    isLoading: boolean;
    isError: boolean;
    errorMessage?: string;
    onRetry: () => void;
    onResetFilters: () => void;
    isAdmin: boolean;
    onTriggerLock: (user: UserAdminListItemDto) => void;
    onTriggerActivate: (user: UserAdminListItemDto) => void;
    onTriggerChangeRole: (user: UserAdminListItemDto) => void;
}

export default function UserTable({
    users,
    selectedUserId,
    onSelectUser,
    isLoading,
    isError,
    errorMessage,
    onRetry,
    onResetFilters,
    isAdmin,
    onTriggerLock,
    onTriggerActivate,
    onTriggerChangeRole,
}: UserTableProps) {
    const t = useT();
    const pg = usePagination(users, 10);

    if (isLoading) {
        return (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-xs">
                <div className="flex flex-col items-center justify-center gap-3">
                    <div className="w-8 h-8 border-3 border-blue-600/30 border-t-blue-600 rounded-full animate-spin" />
                    <p className="text-xs font-semibold text-slate-500">
                        {t('Đang tải danh sách tài khoản hệ thống...')}
                    </p>
                </div>
            </div>
        );
    }

    if (isError) {
        return (
            <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center shadow-xs">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
                    <AlertCircle className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">
                    {t('Không thể tải dữ liệu tài khoản')}
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                    {errorMessage ? t(errorMessage) : t('Đã có lỗi xảy ra trong quá trình truy xuất dữ liệu từ máy chủ.')}
                </p>
                <button
                    type="button"
                    onClick={onRetry}
                    className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition cursor-pointer shadow-xs"
                >
                    {t('Thử lại')}
                </button>
            </div>
        );
    }

    if (users.length === 0) {
        return (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center shadow-xs">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 text-slate-500 flex items-center justify-center mx-auto mb-3">
                    <Users className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-700">
                    {t('Không tìm thấy tài khoản phù hợp')}
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                    {t('Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm để xem kết quả.')}
                </p>
                <button
                    type="button"
                    onClick={onResetFilters}
                    className="px-4 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition cursor-pointer"
                >
                    {t('Xóa bộ lọc tìm kiếm')}
                </button>
            </div>
        );
    }

    return (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
            <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                    <thead>
                        <tr className="bg-slate-50/70 text-xs font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                            <th className="py-3 px-4">{t('Tài khoản / Định danh')}</th>
                            <th className="py-3 px-4">{t('Vai trò')}</th>
                            <th className="py-3 px-4">{t('Trạng thái tài khoản')}</th>
                            <th className="py-3 px-4">{t('Ngày tạo')}</th>
                            <th className="py-3 px-4 text-right">{t('Thao tác')}</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                        {pg.pageItems.map((user) => {
                            const isSelected = selectedUserId === user.id;
                            const roleCfg = getRoleConfig(user.role);
                            const accountStatus = getUserAccountStatus(user);
                            const isActive = (user.status || '').toUpperCase() === 'ACTIVE';
                            const isSuspended = (user.status || '').toUpperCase() === 'SUSPENDED';

                            return (
                                <tr
                                    key={user.id}
                                    onClick={() => onSelectUser(user)}
                                    className={`transition-colors cursor-pointer group ${
                                        isSelected
                                            ? 'bg-blue-50/80 hover:bg-blue-50'
                                            : 'hover:bg-slate-50/80'
                                    }`}
                                >
                                    {/* Column 1: Info (Avatar, Name, Email, Phone) */}
                                    <td className="py-3 px-4">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className={`w-9 h-9 rounded-full ${roleCfg.avatarBg} ${roleCfg.avatarText} flex items-center justify-center font-extrabold text-xs shrink-0 border border-slate-200/60 shadow-2xs`}
                                            >
                                                {getInitials(user.fullName)}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <span className="font-bold text-slate-800 truncate">
                                                        {user.fullName || t('Chưa cập nhật tên')}
                                                    </span>
                                                    {isSelected && (
                                                        <span className="px-1.5 py-0.2 rounded text-xs font-bold bg-blue-600 text-white">
                                                            {t('ĐANG CHỌN')}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="text-xs text-slate-500 truncate">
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

                                    {/* Column 2: Role & Sublabel */}
                                    <td className="py-3 px-4 whitespace-nowrap">
                                        <span
                                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${roleCfg.badgeClass}`}
                                        >
                                            {(user.role || '').toUpperCase() === 'ADMIN' ? (
                                                <Shield className="w-3.5 h-3.5" />
                                            ) : (
                                                <UserCheck className="w-3.5 h-3.5" />
                                            )}
                                            <span>{t(roleCfg.label)}</span>
                                        </span>
                                    </td>

                                    {/* Column 3: Status Badge */}
                                    <td className="py-3 px-4 whitespace-nowrap">
                                        <div className="flex flex-col gap-0.5">
                                            <span
                                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border w-fit ${accountStatus.badgeClass}`}
                                            >
                                                <span className={`w-1.5 h-1.5 rounded-full ${accountStatus.dotClass}`} />
                                                <span>{t(accountStatus.label)}</span>
                                            </span>
                                            {accountStatus.key === 'BOOKING_BLOCKED' && (
                                                <span className="text-xs text-amber-600 font-medium pl-1">
                                                    {t('(Vẫn được đăng nhập)')}
                                                </span>
                                            )}
                                            {accountStatus.key === 'SUSPENDED' && (
                                                <span className="text-xs text-rose-600 font-medium pl-1">
                                                    {t('(Không thể đăng nhập)')}
                                                </span>
                                            )}
                                        </div>
                                    </td>

                                    {/* Column 4: Created At */}
                                    <td className="py-3 px-4 whitespace-nowrap text-slate-500 font-mono text-xs">
                                        {t(formatDate(user.createdAt))}
                                    </td>

                                    {/* Column 5: Actions */}
                                    <td className="py-3 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                                        <div className="flex items-center justify-end gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => onSelectUser(user)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer border bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100"
                                                title={t('Xem chi tiết hồ sơ & phân quyền')}
                                            >
                                                <Eye className="w-3.5 h-3.5" />
                                                <span>{t('Hồ sơ')}</span>
                                            </button>

                                            {isAdmin && (
                                                <>
                                                    {isActive && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onTriggerLock(user)}
                                                            className="p-1.5 rounded-lg transition cursor-pointer text-slate-500 hover:text-rose-600 hover:bg-rose-50"
                                                            title={t('Tạm khóa đăng nhập hệ thống')}
                                                        >
                                                            <Lock className="w-4 h-4" />
                                                        </button>
                                                    )}

                                                    {isSuspended && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onTriggerActivate(user)}
                                                            className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition cursor-pointer"
                                                            title={t('Mở khóa đăng nhập hệ thống')}
                                                        >
                                                            <Unlock className="w-4 h-4" />
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => onTriggerChangeRole(user)}
                                                        className="p-1.5 text-slate-500 hover:text-purple-600 hover:bg-purple-50 rounded-lg transition cursor-pointer"
                                                        title={t('Thay đổi vai trò RBAC')}
                                                    >
                                                        <UserCog className="w-4 h-4" />
                                                    </button>
                                                </>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            <div className="px-4 pb-3">
                <Pagination page={pg.page} totalPages={pg.totalPages} total={users.length} from={pg.from} to={pg.to} onPageChange={pg.setPage} label="tài khoản" />
            </div>

            {/* Footer Table Summary */}
            <div className="py-2.5 px-4 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                    {t('Hiển thị')} <strong>{users.length}</strong> {t('tài khoản')}
                </span>
                <span className="text-xs">
                    {t('Bấm vào tài khoản để mở bảng điều khiển chi tiết')}
                </span>
            </div>
        </div>
    );
}
