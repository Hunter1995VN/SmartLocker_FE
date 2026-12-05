/**
 * AD-FE-02: Operations Dashboard
 * Thanh điều hướng Sidebar chuẩn theo thiết kế SmartLocker Operations Portal.
 * Hiển thị avatar, tên người dùng, role badge (ADMIN/STAFF), và nút Đăng xuất.
 */
import {
    Receipt,
    LayoutDashboard,
    Box,
    Gauge,
    Layers,
    Cpu,
    ShieldAlert,
    MessageSquareText,
    DollarSign,
    Users,
    Ticket,
    RotateCcw,
    CreditCard,
    PackageX,
    FileText,
    BarChart3,
    LogOut,
    Lock,
} from 'lucide-react';
import type { AuthResponse } from '../../api/authService';
import { useT } from '../../i18n';

export type AdminMenuKey =
    | 'dashboard'
    | 'bookings'
    | 'stations'
    | 'promotions'
    | 'rbac'
    | 'users'
    | 'debt'
    | 'lockers'
    | 'devices'
    | 'occupancy'
    | 'incidents'
    | 'reviews'
    | 'abandoned'
    | 'reconciliation'
    | 'refunds'
    | 'refund-requests'
    | 'reports'
    | 'audit';

interface AdminSidebarProps {
    user: AuthResponse | null;
    openIncidentsCount: number;
    offlineDevicesCount: number;
    onLogout?: () => void;
    activeMenu?: AdminMenuKey;
    onSelectMenu?: (menu: AdminMenuKey) => void;
}

export default function AdminSidebar({
    user,
    openIncidentsCount,
    offlineDevicesCount,
    onLogout,
    activeMenu = 'dashboard',
    onSelectMenu,
}: AdminSidebarProps) {
    const t = useT();
    const role = (user?.role || '').trim();
    const isAdmin = role.toLowerCase() === 'admin';
    const isStaff = role.toLowerCase() === 'staff';

    return (
        <aside className="w-64 sticky top-0 h-screen bg-white border-r border-slate-200/90 flex flex-col shrink-0 select-none print:hidden">
            {/* Top Logo & App Title */}
            <div className="p-5 border-b border-slate-100 flex items-center gap-3 shrink-0">
                <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                    <Lock className="w-5 h-5" />
                </div>
                <div>
                    <div className="flex items-center gap-1.5">
                        <span className="text-base font-extrabold text-slate-900 tracking-tight">SmartLocker</span>
                        <span className="text-xs font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/60">
                            SLMS
                        </span>
                    </div>
                    <p className="text-xs text-slate-500">{t('Điều hành trạm')}</p>
                </div>
            </div>

            {/* Nav Menu Groups */}
            <nav className="flex-1 overflow-y-auto p-3 space-y-5 text-xs">
                    {/* Group: OVERVIEW */}
                    <div>
                        <p className="px-3 text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            {t('Tổng quan')}
                        </p>
                        <div className="space-y-0.5">
                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('dashboard')}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl font-semibold transition-all text-left cursor-pointer ${
                                    activeMenu === 'dashboard'
                                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <LayoutDashboard className={`w-4 h-4 ${activeMenu === 'dashboard' ? 'text-white' : 'text-slate-500'}`} />
                                <span>{t('Bảng điều khiển')}</span>
                            </button>
                        </div>
                    </div>

                    {/* Group: OPERATIONS */}
                    <div>
                        <p className="px-3 text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            {t('Vận hành trạm')}
                        </p>
                        <div className="space-y-0.5 text-slate-600">
                            {isAdmin && (
                                <button type="button" onClick={() => onSelectMenu?.('reviews')}
                                    aria-current={activeMenu === 'reviews' ? 'page' : undefined}
                                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                        activeMenu === 'reviews'
                                            ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                            : 'text-slate-600 hover:bg-slate-50'
                                    }`}>
                                    <MessageSquareText className="w-4 h-4" aria-hidden="true" />
                                    <span>{t('Quản lý đánh giá')}</span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('stations')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'stations'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Layers className={`w-4 h-4 ${activeMenu === 'stations' ? 'text-white' : 'text-slate-500'}`} />
                                    <span>{t('Trạm & Bảng giá')}</span>
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('lockers')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'lockers'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Box className={`w-4 h-4 ${activeMenu === 'lockers' ? 'text-white' : 'text-slate-500'}`} />
                                    <span>{t('Lưới ô tủ')}</span>
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('occupancy')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'occupancy'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Gauge className={`w-4 h-4 ${activeMenu === 'occupancy' ? 'text-white' : 'text-teal-500'}`} />
                                    <span>{t('Lấp đầy & Vòng quay tủ')}</span>
                                </span>
                                <span
                                    className={`px-1.5 py-0.2 rounded text-xs font-extrabold uppercase ${
                                        activeMenu === 'occupancy'
                                            ? 'bg-white/20 text-white'
                                            : 'bg-teal-50 text-teal-700 border border-teal-200/80'
                                    }`}
                                >
                                    KPI
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('devices')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'devices'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Cpu className={`w-4 h-4 ${activeMenu === 'devices' ? 'text-white' : 'text-slate-500'}`} />
                                    <span>{t('Thiết bị IoT')}</span>
                                </span>
                                {offlineDevicesCount > 0 ? (
                                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" title={t('{count} thiết bị offline', { count: offlineDevicesCount })} />
                                ) : (
                                    <span className={`w-2 h-2 rounded-full ${activeMenu === 'devices' ? 'bg-emerald-300' : 'bg-emerald-500'}`} title={t('IoT trực tuyến')} />
                                )}
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('incidents')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'incidents'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <ShieldAlert className={`w-4 h-4 ${activeMenu === 'incidents' ? 'text-white' : 'text-slate-500'}`} />
                                    <span>{t('Sự cố & Hỗ trợ')}</span>
                                </span>
                                {openIncidentsCount > 0 && (
                                    <span className={`px-1.5 py-0.2 rounded-full font-bold text-xs border ${
                                        activeMenu === 'incidents'
                                            ? 'bg-white/20 text-white border-white/30'
                                            : 'bg-rose-50 text-rose-600 border-rose-200'
                                    }`}>
                                        {openIncidentsCount}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Group: MANAGEMENT */}
                    <div>
                        <p className="px-3 text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            {t('Quản lý & Nghiệp vụ')}
                        </p>
                        <div className="space-y-0.5 text-slate-600">
                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('bookings')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'bookings'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Receipt className={`w-4 h-4 ${activeMenu === 'bookings' ? 'text-white' : 'text-blue-600'}`} />
                                    <span>{t('Quản lý đơn hàng')}</span>
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('stations')}
                                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 transition cursor-pointer text-left"
                            >
                                <DollarSign className="w-4 h-4 text-slate-500" />
                                <span>{t('Bảng giá & Phụ phí')}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('promotions')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'promotions'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Ticket className={`w-4 h-4 ${activeMenu === 'promotions' ? 'text-white' : 'text-emerald-500'}`} />
                                    <span>{t('Khuyến mãi & Voucher')}</span>
                                </span>
                                <span
                                    className={`px-1.5 py-0.2 rounded text-xs font-extrabold uppercase ${
                                        activeMenu === 'promotions'
                                            ? 'bg-white/20 text-white'
                                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                    }`}
                                >
                                    {t('ƯU ĐÃI')}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('users')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'users'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Users className={`w-4 h-4 ${activeMenu === 'users' ? 'text-white' : 'text-slate-500'}`} />
                                    <span>{t('Quản lý tài khoản')}</span>
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('debt')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'debt'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Receipt className={`w-4 h-4 ${activeMenu === 'debt' ? 'text-white' : 'text-amber-500'}`} />
                                    <span>{t('Quản lý dư nợ')}</span>
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('reconciliation')}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'reconciliation'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <CreditCard className={`w-4 h-4 ${activeMenu === 'reconciliation' ? 'text-white' : 'text-slate-500'}`} />
                                <span>{t('Đối soát PayOS')}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('refunds')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'refunds'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <RotateCcw className={`w-4 h-4 ${activeMenu === 'refunds' ? 'text-white' : 'text-purple-500'}`} />
                                    <span>{t('Duyệt hoàn tiền')}</span>
                                </span>
                                <span
                                    className={`px-1.5 py-0.2 rounded text-xs font-extrabold uppercase ${
                                        activeMenu === 'refunds'
                                            ? 'bg-white/20 text-white'
                                            : 'bg-purple-50 text-purple-700 border border-purple-200/80'
                                    }`}
                                >
                                    {t('HOÀN TIỀN')}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('abandoned')}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'abandoned'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <PackageX className={`w-4 h-4 ${activeMenu === 'abandoned' ? 'text-white' : 'text-slate-500'}`} />
                                <span>{t('Hành lý quá hạn 72h')}</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('refund-requests')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'refund-requests'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <CreditCard className={`w-4 h-4 ${activeMenu === 'refund-requests' ? 'text-white' : 'text-emerald-500'}`} />
                                    <span>{t('Yêu cầu hoàn tiền')}</span>
                                </span>
                                <span
                                    className={`px-1.5 py-0.2 rounded text-xs font-extrabold uppercase ${
                                        activeMenu === 'refund-requests'
                                            ? 'bg-white/20 text-white'
                                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                                    }`}
                                >
                                    {t('HỦY ĐƠN')}
                                </span>
                            </button>
                        </div>
                    </div>

                    {/* Group: SECURITY & LOGS */}
                    <div>
                        <p className="px-3 text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            {t('Bảo mật & Nhật ký')}
                        </p>
                        <div className="space-y-0.5 text-slate-600">
                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('audit')}
                                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'audit'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <FileText className={`w-4 h-4 ${activeMenu === 'audit' ? 'text-white' : 'text-slate-500'}`} />
                                <span>{t('Nhật ký hệ thống')}</span>
                            </button>

                            <button
                                type="button"
                                onClick={() => onSelectMenu?.('reports')}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl transition cursor-pointer text-left ${
                                    activeMenu === 'reports'
                                        ? 'bg-blue-600 text-white font-semibold shadow-sm shadow-blue-600/30'
                                        : 'text-slate-600 hover:bg-slate-50'
                                }`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <BarChart3 className={`w-4 h-4 ${activeMenu === 'reports' ? 'text-white' : 'text-indigo-500'}`} />
                                    <span>{t('Báo cáo tài chính')}</span>
                                </span>
                                <span
                                    className={`px-1.5 py-0.2 rounded text-xs font-extrabold uppercase ${
                                        activeMenu === 'reports'
                                            ? 'bg-white/20 text-white'
                                            : 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'
                                    }`}
                                >
                                    {t('BÁO CÁO')}
                                </span>
                            </button>
                        </div>
                    </div>
                </nav>

            {/* Bottom Profile & Logout Footer */}
            <div className="p-3 border-t border-slate-100 bg-slate-50/60 shrink-0">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0 border border-blue-200">
                            {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                        </div>
                        <div className="min-w-0 text-left">
                            <p className="text-xs font-bold text-slate-800 truncate" title={user?.fullName || t('Người dùng Quản trị')}>
                                {user?.fullName || t('Người dùng Quản trị')}
                            </p>
                            <span
                                className={`inline-block text-xs font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                    isAdmin
                                        ? 'bg-purple-100 text-purple-700'
                                        : isStaff
                                        ? 'bg-teal-100 text-teal-700'
                                        : 'bg-slate-100 text-slate-700'
                                }`}
                            >
                                {isAdmin ? t('Quản trị') : isStaff ? t('Nhân viên') : (role || t('Nhân viên'))}
                            </span>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onLogout}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                        title={t('Đăng xuất')}
                    >
                        <LogOut className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </aside>
    );
}
