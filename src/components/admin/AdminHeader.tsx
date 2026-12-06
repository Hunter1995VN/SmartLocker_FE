import { useEffect, useRef, useState } from 'react';
import {
    BarChart3,
    Box,
    ChevronDown,
    Cpu,
    CreditCard,
    DollarSign,
    FileText,
    Gauge,
    Layers,
    LayoutDashboard,
    LogOut,
    Menu,
    MessageSquareText,
    PackageX,
    Receipt,
    RotateCcw,
    ShieldAlert,
    Ticket,
    User,
    Users,
    X,
} from 'lucide-react';
import type { AuthResponse } from '../../api/authService';
import { resolveAssetUrl } from '../../api/client';
import { useT } from '../../i18n';
import LanguageSwitcher from '../ui/LanguageSwitcher';
import ThemeSwitcher from '../ui/ThemeSwitcher';
import AdminNotificationBell from './AdminNotificationBell';
import type { AdminMenuKey } from './AdminSidebar';

export type { AdminMenuKey };

interface AdminHeaderProps {
    user: AuthResponse | null;
    openIncidentsCount: number;
    offlineDevicesCount: number;
    activeMenu: AdminMenuKey;
    onSelectMenu: (menu: AdminMenuKey) => void;
    onLogout: () => void;
}

type OpenDropdown = 'operations' | 'management' | 'security' | 'user' | 'mobile' | null;

const OPERATIONS_KEYS: AdminMenuKey[] = ['reviews', 'stations', 'lockers', 'occupancy', 'devices', 'incidents'];
const MANAGEMENT_KEYS: AdminMenuKey[] = [
    'bookings',
    'pricing',
    'promotions',
    'users',
    'debt',
    'reconciliation',
    'refunds',
    'abandoned',
    'refund-requests',
];
const SECURITY_KEYS: AdminMenuKey[] = ['audit', 'reports'];

export default function AdminHeader({
    user,
    openIncidentsCount,
    offlineDevicesCount,
    activeMenu,
    onSelectMenu,
    onLogout,
}: AdminHeaderProps) {
    const t = useT();
    const [openDropdown, setOpenDropdown] = useState<OpenDropdown>(null);
    const headerRef = useRef<HTMLDivElement>(null);

    const role = (user?.role || '').trim();
    const isAdmin = role.toLowerCase() === 'admin';
    const isStaff = role.toLowerCase() === 'staff';
    const roleLabel = isAdmin ? t('Quản trị') : isStaff ? t('Nhân viên') : (role || t('Nhân viên'));
    const userName = user?.fullName || t('Người dùng Quản trị');
    const avatarSrc = resolveAssetUrl(user?.avatarUrl);
    const initials =
        userName
            .split(' ')
            .filter(Boolean)
            .slice(0, 2)
            .map((w) => w[0].toUpperCase())
            .join('') || 'AD';

    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
                setOpenDropdown(null);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpenDropdown(null);
        };
        document.addEventListener('mousedown', handleClickOutside);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    const selectMenu = (menu: AdminMenuKey) => {
        setOpenDropdown(null);
        onSelectMenu(menu);
    };

    const toggleDropdown = (name: Exclude<OpenDropdown, null>) => {
        setOpenDropdown((prev) => (prev === name ? null : name));
    };

    const isGroupActive = (keys: AdminMenuKey[]) => keys.includes(activeMenu);

    const navTriggerClass = (active: boolean) =>
        `inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 ${
            active
                ? 'bg-surface-container-low text-primary-container'
                : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low'
        }`;

    const dropdownItemClass = (active: boolean) =>
        `w-full text-left px-3.5 py-2.5 text-xs font-medium flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
            active
                ? 'bg-blue-50/80 text-blue-700 font-semibold'
                : 'text-on-surface-variant hover:bg-surface-container-low hover:text-primary-container'
        }`;

    return (
        <header
            ref={headerRef}
            className="h-16 bg-white border-b border-surface-container sticky top-0 z-50 shrink-0 shadow-[0_1px_3px_rgba(15,23,42,0.05)] print:hidden"
        >
            <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-2 sm:gap-3">
                {/* 1. Left: Mobile Menu Toggle + Brand Logo + Desktop Nav Groups */}
                <div className="flex items-center gap-2.5 xl:gap-5 min-w-0">
                    <button
                        type="button"
                        onClick={() => toggleDropdown('mobile')}
                        aria-expanded={openDropdown === 'mobile'}
                        aria-label={openDropdown === 'mobile' ? t('Đóng danh mục điều hướng') : t('Mở danh mục điều hướng')}
                        className="lg:hidden p-2 rounded-xl border border-slate-200/90 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition cursor-pointer shrink-0"
                    >
                        {openDropdown === 'mobile' ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                    </button>

                    <button
                        type="button"
                        onClick={() => selectMenu('dashboard')}
                        className="flex items-center gap-2.5 transition-transform active:scale-[0.98] cursor-pointer shrink-0"
                        title={t('Về trang tổng quan')}
                    >
                        <img src="/logo-mark.svg?v=20261206" alt="SmartLocker" className="w-9 h-9 rounded-xl object-cover shadow-sm" />
                        <div className="flex items-center gap-1.5">
                            <span className="font-bold text-base sm:text-lg tracking-tight text-on-surface">
                                Smart<span className="text-primary-container">Locker</span>
                            </span>
                            <span className="hidden xl:inline-block text-[10px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/60">
                                SLMS
                            </span>
                        </div>
                    </button>

                    {/* Desktop Primary Nav */}
                    <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1" aria-label={t('Danh mục quản trị')}>
                        <button
                            type="button"
                            onClick={() => selectMenu('dashboard')}
                            aria-current={activeMenu === 'dashboard' ? 'page' : undefined}
                            className={navTriggerClass(activeMenu === 'dashboard')}
                        >
                            <LayoutDashboard className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{t('Bảng điều khiển')}</span>
                        </button>

                        {/* Operations Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => toggleDropdown('operations')}
                                aria-expanded={openDropdown === 'operations'}
                                className={navTriggerClass(isGroupActive(OPERATIONS_KEYS) || openDropdown === 'operations')}
                            >
                                <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{t('Vận hành')}</span>
                                {(openIncidentsCount > 0 || offlineDevicesCount > 0) && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" aria-hidden="true" />
                                )}
                                <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform ${openDropdown === 'operations' ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>

                            {openDropdown === 'operations' && (
                                <div className="absolute left-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-surface-container py-1.5 z-50">
                                    {isAdmin && (
                                        <button
                                            type="button"
                                            onClick={() => selectMenu('reviews')}
                                            className={dropdownItemClass(activeMenu === 'reviews')}
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <MessageSquareText className="w-4 h-4 text-primary-container shrink-0" />
                                                <span>{t('Quản lý đánh giá')}</span>
                                            </span>
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('stations')}
                                        className={dropdownItemClass(activeMenu === 'stations')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Layers className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Trạm & Bảng giá')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('lockers')}
                                        className={dropdownItemClass(activeMenu === 'lockers')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Box className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Lưới ô tủ')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('occupancy')}
                                        className={dropdownItemClass(activeMenu === 'occupancy')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Gauge className="w-4 h-4 text-teal-500 shrink-0" />
                                            <span>{t('Lấp đầy & Vòng quay tủ')}</span>
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-teal-50 text-teal-700 border border-teal-200/80">
                                            KPI
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('devices')}
                                        className={dropdownItemClass(activeMenu === 'devices')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Cpu className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Thiết bị IoT')}</span>
                                        </span>
                                        {offlineDevicesCount > 0 ? (
                                            <span
                                                className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"
                                                title={t('{count} thiết bị offline', { count: offlineDevicesCount })}
                                            />
                                        ) : (
                                            <span className="w-2 h-2 rounded-full bg-emerald-500" title={t('IoT trực tuyến')} />
                                        )}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('incidents')}
                                        className={dropdownItemClass(activeMenu === 'incidents')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                                            <span>{t('Sự cố & Hỗ trợ')}</span>
                                        </span>
                                        {openIncidentsCount > 0 && (
                                            <span className="px-1.5 py-0.5 rounded-full font-bold text-[10px] bg-rose-50 text-rose-600 border border-rose-200">
                                                {openIncidentsCount}
                                            </span>
                                        )}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Management & Operations Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => toggleDropdown('management')}
                                aria-expanded={openDropdown === 'management'}
                                className={navTriggerClass(isGroupActive(MANAGEMENT_KEYS) || openDropdown === 'management')}
                            >
                                <Receipt className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span>{t('Quản lý')}</span>
                                <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform ${openDropdown === 'management' ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>

                            {openDropdown === 'management' && (
                                <div className="absolute left-0 top-full mt-2 w-64 max-h-[calc(100vh-5rem)] overflow-y-auto bg-white rounded-2xl shadow-xl border border-surface-container py-1.5 z-50">
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('bookings')}
                                        className={dropdownItemClass(activeMenu === 'bookings')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Receipt className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Quản lý đơn hàng')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('pricing')}
                                        className={dropdownItemClass(activeMenu === 'pricing')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <DollarSign className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Bảng giá & Phụ phí')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('promotions')}
                                        className={dropdownItemClass(activeMenu === 'promotions')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Ticket className="w-4 h-4 text-emerald-500 shrink-0" />
                                            <span>{t('Khuyến mãi & Voucher')}</span>
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                            {t('ƯU ĐÃI')}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('users')}
                                        className={dropdownItemClass(activeMenu === 'users')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Users className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Quản lý tài khoản')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('debt')}
                                        className={dropdownItemClass(activeMenu === 'debt')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <Receipt className="w-4 h-4 text-amber-500 shrink-0" />
                                            <span>{t('Quản lý dư nợ')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('reconciliation')}
                                        className={dropdownItemClass(activeMenu === 'reconciliation')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <CreditCard className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Đối soát PayOS')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('refunds')}
                                        className={dropdownItemClass(activeMenu === 'refunds')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <RotateCcw className="w-4 h-4 text-purple-500 shrink-0" />
                                            <span>{t('Duyệt hoàn tiền')}</span>
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-purple-50 text-purple-700 border border-purple-200/80">
                                            {t('HOÀN TIỀN')}
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('abandoned')}
                                        className={dropdownItemClass(activeMenu === 'abandoned')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <PackageX className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Hành lý quá hạn 72h')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('refund-requests')}
                                        className={dropdownItemClass(activeMenu === 'refund-requests')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <CreditCard className="w-4 h-4 text-emerald-500 shrink-0" />
                                            <span>{t('Yêu cầu hoàn tiền')}</span>
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                            {t('HỦY ĐƠN')}
                                        </span>
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Security & Logs Dropdown (exact original left-sidebar group) */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => toggleDropdown('security')}
                                aria-expanded={openDropdown === 'security'}
                                className={navTriggerClass(isGroupActive(SECURITY_KEYS) || openDropdown === 'security')}
                            >
                                <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
                                <span className="xl:hidden">{t('Bảo mật')}</span>
                                <span className="hidden xl:inline">{t('Bảo mật & Nhật ký')}</span>
                                <ChevronDown
                                    className={`w-3.5 h-3.5 transition-transform ${openDropdown === 'security' ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>

                            {openDropdown === 'security' && (
                                <div className="absolute left-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-surface-container py-1.5 z-50">
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('audit')}
                                        className={dropdownItemClass(activeMenu === 'audit')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <FileText className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Nhật ký hệ thống')}</span>
                                        </span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('reports')}
                                        className={dropdownItemClass(activeMenu === 'reports')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <BarChart3 className="w-4 h-4 text-indigo-500 shrink-0" />
                                            <span>{t('Báo cáo tài chính')}</span>
                                        </span>
                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200/80">
                                            {t('BÁO CÁO')}
                                        </span>
                                    </button>
                                </div>
                            )}
                        </div>
                    </nav>
                </div>

                {/* 2. Right: Language, Theme, Notifications & User Account Dropdown (CustomerHeader style) */}
                <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                    <div className="flex items-center gap-0.5">
                        <LanguageSwitcher />
                        <ThemeSwitcher />
                        <AdminNotificationBell userRole={role} onSelectMenu={selectMenu} />
                    </div>

                    <div className="hidden sm:block h-5 w-px bg-outline-soft/70 mx-0.5 xl:mx-1" aria-hidden="true" />

                    {/* User Account Dropdown */}
                    <div className="relative">
                        <button
                            type="button"
                            onClick={() => toggleDropdown('user')}
                            aria-expanded={openDropdown === 'user'}
                            className="flex items-center gap-2 p-1.5 rounded-xl hover:bg-surface-container-low transition-colors border border-transparent hover:border-surface-container cursor-pointer"
                        >
                            <div className="w-8 h-8 rounded-full bg-primary-container text-white flex items-center justify-center font-bold text-xs shadow-xs overflow-hidden shrink-0">
                                {avatarSrc ? (
                                    <img
                                        src={avatarSrc}
                                        alt={userName}
                                        className="w-full h-full object-cover"
                                        onError={(e) => {
                                            (e.target as HTMLElement).style.display = 'none';
                                        }}
                                    />
                                ) : (
                                    initials
                                )}
                            </div>
                            <div className="hidden sm:flex lg:hidden xl:flex flex-col text-left">
                                <span className="text-xs font-bold text-on-surface truncate max-w-[130px] leading-tight">
                                    {userName}
                                </span>
                                <span className="text-[11px] text-on-surface-muted uppercase tracking-wide font-semibold leading-none mt-0.5">
                                    {roleLabel}
                                </span>
                            </div>
                            <ChevronDown
                                className={`w-3.5 h-3.5 text-on-surface-muted transition-transform ${
                                    openDropdown === 'user' ? 'rotate-180' : ''
                                }`}
                                aria-hidden="true"
                            />
                        </button>

                        {openDropdown === 'user' && (
                            <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-xl border border-surface-container py-1.5 z-50">
                                <div className="px-4 py-2.5 border-b border-surface-container-low">
                                    <p className="text-sm font-bold text-on-surface truncate">{userName}</p>
                                    {user?.email && (
                                        <p className="text-xs text-on-surface-muted truncate mt-0.5">{user.email}</p>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => selectMenu('dashboard')}
                                    className={dropdownItemClass(activeMenu === 'dashboard')}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <LayoutDashboard className="w-4 h-4 text-primary-container shrink-0" />
                                        <span>{t('Bảng điều khiển')}</span>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => selectMenu('profile')}
                                    className={dropdownItemClass(activeMenu === 'profile')}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <User className="w-4 h-4 text-primary-container shrink-0" />
                                        <span>{t('Thông tin cá nhân')}</span>
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => selectMenu('incidents')}
                                    className={dropdownItemClass(activeMenu === 'incidents')}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <ShieldAlert className="w-4 h-4 text-primary-container shrink-0" />
                                        <span>{t('Sự cố & Hỗ trợ')}</span>
                                    </span>
                                    {openIncidentsCount > 0 && (
                                        <span className="px-1.5 py-0.5 rounded-full font-bold text-[10px] bg-rose-50 text-rose-600 border border-rose-200">
                                            {openIncidentsCount}
                                        </span>
                                    )}
                                </button>

                                <button
                                    type="button"
                                    onClick={() => selectMenu('bookings')}
                                    className={dropdownItemClass(activeMenu === 'bookings')}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <Receipt className="w-4 h-4 text-primary-container shrink-0" />
                                        <span>{t('Quản lý đơn hàng')}</span>
                                    </span>
                                </button>

                                {isAdmin && (
                                    <button
                                        type="button"
                                        onClick={() => selectMenu('reviews')}
                                        className={dropdownItemClass(activeMenu === 'reviews')}
                                    >
                                        <span className="flex items-center gap-2.5">
                                            <MessageSquareText className="w-4 h-4 text-primary-container shrink-0" />
                                            <span>{t('Quản lý đánh giá')}</span>
                                        </span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    onClick={() => selectMenu('reports')}
                                    className={dropdownItemClass(activeMenu === 'reports')}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <BarChart3 className="w-4 h-4 text-primary-container shrink-0" />
                                        <span>{t('Báo cáo tài chính')}</span>
                                    </span>
                                </button>

                                <hr className="my-1 border-surface-container-low" />

                                <button
                                    type="button"
                                    onClick={() => {
                                        setOpenDropdown(null);
                                        onLogout();
                                    }}
                                    className="w-full text-left px-4 py-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 transition-colors cursor-pointer"
                                >
                                    <LogOut className="w-4 h-4 shrink-0" />
                                    <span>{t('Đăng xuất')}</span>
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Mobile / Tablet Full Navigation Drawer Panel */}
            {openDropdown === 'mobile' && (
                <div className="lg:hidden bg-white border-b border-surface-container shadow-xl max-h-[calc(100vh-4rem)] overflow-y-auto px-4 py-4 space-y-4">
                    <div>
                        <p className="px-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            {t('Tổng quan')}
                        </p>
                        <button
                            type="button"
                            onClick={() => selectMenu('dashboard')}
                            className={`w-full rounded-xl ${dropdownItemClass(activeMenu === 'dashboard')}`}
                        >
                            <span className="flex items-center gap-2.5">
                                <LayoutDashboard className="w-4 h-4 text-primary-container" />
                                <span>{t('Bảng điều khiển')}</span>
                            </span>
                        </button>
                    </div>

                    <div>
                        <p className="px-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            {t('Vận hành trạm')}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                            {isAdmin && (
                                <button
                                    type="button"
                                    onClick={() => selectMenu('reviews')}
                                    className={`rounded-xl ${dropdownItemClass(activeMenu === 'reviews')}`}
                                >
                                    <span className="flex items-center gap-2.5">
                                        <MessageSquareText className="w-4 h-4 text-primary-container" />
                                        <span>{t('Quản lý đánh giá')}</span>
                                    </span>
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={() => selectMenu('stations')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'stations')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Layers className="w-4 h-4 text-primary-container" />
                                    <span>{t('Trạm & Bảng giá')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('lockers')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'lockers')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Box className="w-4 h-4 text-primary-container" />
                                    <span>{t('Lưới ô tủ')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('occupancy')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'occupancy')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Gauge className="w-4 h-4 text-teal-500" />
                                    <span>{t('Lấp đầy & Vòng quay tủ')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('devices')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'devices')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Cpu className="w-4 h-4 text-primary-container" />
                                    <span>{t('Thiết bị IoT')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('incidents')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'incidents')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <ShieldAlert className="w-4 h-4 text-rose-500" />
                                    <span>{t('Sự cố & Hỗ trợ')}</span>
                                </span>
                                {openIncidentsCount > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full font-bold text-[10px] bg-rose-50 text-rose-600 border border-rose-200">
                                        {openIncidentsCount}
                                    </span>
                                )}
                            </button>
                        </div>
                    </div>

                    <div>
                        <p className="px-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            {t('Quản lý & Nghiệp vụ')}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                            <button
                                type="button"
                                onClick={() => selectMenu('bookings')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'bookings')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Receipt className="w-4 h-4 text-primary-container" />
                                    <span>{t('Quản lý đơn hàng')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('pricing')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'pricing')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <DollarSign className="w-4 h-4 text-primary-container" />
                                    <span>{t('Bảng giá & Phụ phí')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('promotions')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'promotions')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Ticket className="w-4 h-4 text-emerald-500" />
                                    <span>{t('Khuyến mãi & Voucher')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('users')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'users')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Users className="w-4 h-4 text-primary-container" />
                                    <span>{t('Quản lý tài khoản')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('debt')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'debt')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <Receipt className="w-4 h-4 text-amber-500" />
                                    <span>{t('Quản lý dư nợ')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('reconciliation')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'reconciliation')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <CreditCard className="w-4 h-4 text-primary-container" />
                                    <span>{t('Đối soát PayOS')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('refunds')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'refunds')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <RotateCcw className="w-4 h-4 text-purple-500" />
                                    <span>{t('Duyệt hoàn tiền')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('abandoned')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'abandoned')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <PackageX className="w-4 h-4 text-primary-container" />
                                    <span>{t('Hành lý quá hạn 72h')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('refund-requests')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'refund-requests')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <CreditCard className="w-4 h-4 text-emerald-500" />
                                    <span>{t('Yêu cầu hoàn tiền')}</span>
                                </span>
                            </button>
                        </div>
                    </div>

                    <div>
                        <p className="px-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            {t('Bảo mật & Nhật ký')}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                            <button
                                type="button"
                                onClick={() => selectMenu('audit')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'audit')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <FileText className="w-4 h-4 text-primary-container" />
                                    <span>{t('Nhật ký hệ thống')}</span>
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => selectMenu('reports')}
                                className={`rounded-xl ${dropdownItemClass(activeMenu === 'reports')}`}
                            >
                                <span className="flex items-center gap-2.5">
                                    <BarChart3 className="w-4 h-4 text-indigo-500" />
                                    <span>{t('Báo cáo tài chính')}</span>
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </header>
    );
}
