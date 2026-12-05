/**
 * AD-FE-02: UC-A02 — View Operations Dashboard
 * Màn hình Operations Dashboard chính cho Admin Portal (Admin & Staff)
 * Tích hợp đầy đủ các phân hệ Quản trị & Vận hành:
 * - Dashboard tổng quan
 * - Quản lý Trạm & Chính sách Giá / Phạt quá hạn / Hoàn tiền hủy đơn (UC-A03, UC-A04)
 * - Ma trận Lưới Ô Tủ & Mở khóa khẩn cấp (UC-S02, UC-S05)
 * - Trung tâm Sự cố & Cứu hộ mở khóa từ xa (UC-S04, UC-S05)
 * - Quản lý Tài sản bỏ quên 72h, Duyệt 4 mắt & Bàn giao đồ thất lạc (UC-S10, UC-S11, UC-A07)
 * - Quản lý Tài khoản Nội bộ & Phân quyền Vai trò Admin / Staff RBAC (UC-A05)
 * - Quản lý Khách hàng & Kiểm soát Nợ xấu (UC-A06)
 * - Đối soát tài chính định kỳ PayOS & CSDL (UC-A12)
 * - Xuất Báo cáo Doanh thu Tài chính & Lưu lượng Giao dịch Thanh toán (UC-A10)
 * - Tra cứu Nhật ký Truy vết An ninh toàn hệ thống Nhật ký kiểm tra (UC-A08)
 */
import { Suspense, lazy, useState, useEffect, useCallback } from 'react';
import { LogOut } from 'lucide-react';
import type { AuthResponse } from '../../api/authService';
import ThemeSwitcher from '../../components/ui/ThemeSwitcher';
import LanguageSwitcher from '../../components/ui/LanguageSwitcher';
import { useT } from '../../i18n';
import BrandLoader from '../../components/ui/BrandLoader';
import adminDashboardService from '../../api/adminDashboardService';
import type {
    AdminDashboardStatsDto,
    RevenueChartItemDto,
    StationOccupancyItemDto,
    IncidentDto,
} from '../../api/adminDashboardService';
import AdminSidebar from '../../components/admin/AdminSidebar';
import type { AdminMenuKey } from '../../components/admin/AdminSidebar';
import AdminNotificationBell from '../../components/admin/AdminNotificationBell';
import DashboardHeader from '../../components/admin/DashboardHeader';
import KpiSummaryRow from '../../components/admin/KpiSummaryRow';
import LockerCompartmentAllocation from '../../components/admin/LockerCompartmentAllocation';
import RevenueChart from '../../components/admin/RevenueChart';
import IoTTelemetryCard from '../../components/admin/IoTTelemetryCard';
import CriticalTriageCard from '../../components/admin/CriticalTriageCard';
import StationFleetTable from '../../components/admin/StationFleetTable';
const StationManagementView = lazy(() => import('../../components/admin/stations/StationManagementView'));
const AdminBookingsManagementView = lazy(() => import('../../components/admin/bookings/AdminBookingsManagementView'));
const PromotionVoucherManagementView = lazy(() => import('../../components/admin/promotions/PromotionVoucherManagementView'));
const InternalUsersManagementView = lazy(() => import('../../components/admin/users/InternalUsersManagementView'));
const CustomerDebtManagementView = lazy(() => import('../../components/admin/users/CustomerDebtManagementView'));
const InternalRbacManagementView = lazy(() => import('../../components/admin/rbac/InternalRbacManagementView'));
const RealtimeLockerGridView = lazy(() => import('../../components/admin/lockers/RealtimeLockerGridView'));
const IoTDeviceFleetManagementView = lazy(() => import('../../components/admin/devices/IoTDeviceFleetManagementView'));
const OccupancyTurnoverAnalyticsView = lazy(() => import('../../components/admin/analytics/OccupancyTurnoverAnalyticsView'));
const AbandonedPropertyView = lazy(() => import('../../components/admin/abandoned/AbandonedPropertyView'));
const ReviewManagementView = lazy(() => import('../../components/admin/reviews/ReviewManagementView'));
const IncidentsSupportHub = lazy(() => import('../../components/admin/incidents/IncidentsSupportHub'));
const FinancialReconciliationView = lazy(() => import('../../components/admin/finance/FinancialReconciliationView'));
const FinancialRevenueReportView = lazy(() => import('../../components/admin/finance/FinancialRevenueReportView'));
const ManualRefundManagementView = lazy(() => import('../../components/admin/refunds/ManualRefundManagementView'));
const AdminRefundsManagementView = lazy(() => import('../../components/admin/refunds/AdminRefundsManagementView'));
const AuditLogView = lazy(() => import('../../components/admin/audit/AuditLogView'));

const ADMIN_MENU_STORAGE_KEY = 'smartlocker_admin_menu';
const VALID_ADMIN_MENUS: ReadonlySet<AdminMenuKey> = new Set<AdminMenuKey>([
    'dashboard',
    'bookings',
    'stations',
    'promotions',
    'rbac',
    'users',
    'debt',
    'lockers',
    'devices',
    'occupancy',
    'incidents',
    'reviews',
    'abandoned',
    'reconciliation',
    'refunds',
    'refund-requests',
    'reports',
    'audit',
]);

function resolveInitialAdminMenu(userRole: string): AdminMenuKey {
    const isAdmin = userRole.trim().toLowerCase() === 'admin';
    const normalize = (raw: string | null): AdminMenuKey | null => {
        if (!raw || !VALID_ADMIN_MENUS.has(raw as AdminMenuKey)) return null;
        if (raw === 'reviews' && !isAdmin) return 'dashboard';
        return raw as AdminMenuKey;
    };

    try {
        const fromUrl = normalize(new URLSearchParams(window.location.search).get('menu'));
        if (fromUrl) return fromUrl;
        const fromStorage = normalize(sessionStorage.getItem(ADMIN_MENU_STORAGE_KEY));
        if (fromStorage) return fromStorage;
    } catch {
        // Ignore storage/URL access errors
    }
    return 'dashboard';
}

interface AdminPortalPageProps {
    onLogout: () => void;
    onNavigateLogin?: () => void;
}

export default function AdminPortalPage({ onLogout }: AdminPortalPageProps) {
    const t = useT();
    // 1. Authentication & Authorization State
    const [user] = useState<AuthResponse | null>(() => {
        try {
            const saved = localStorage.getItem('smartlocker_user');
            return saved ? JSON.parse(saved) : null;
        } catch {
            return null;
        }
    });

    const role = (user?.role || '').trim();

    // Route guard: kiểm tra quyền Admin hoặc Staff
    useEffect(() => {
        if (!user) {
            onLogout();
            return;
        }
        const userRole = (user.role || '').trim().toLowerCase();
        if (userRole !== 'admin' && userRole !== 'staff') {
            onLogout();
        }
    }, [user, onLogout]);

    // 2. Data States
    const [stats, setStats] = useState<AdminDashboardStatsDto | null>(null);
    const [openIncidentsBadge, setOpenIncidentsBadge] = useState<number | null>(null);
    const [revenueData, setRevenueData] = useState<RevenueChartItemDto[]>([]);
    const [stationOccupancies, setStationOccupancies] = useState<StationOccupancyItemDto[]>([]);
    const [incidents, setIncidents] = useState<IncidentDto[]>([]);

    // 3. UI States
    const [isLoadingStats, setIsLoadingStats] = useState(true);
    const [isLoadingChart, setIsLoadingChart] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [chartError, setChartError] = useState<string | null>(null);
    const [selectedDays, setSelectedDays] = useState<number>(30);
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
    const [activeMenu, setActiveMenu] = useState<AdminMenuKey>(() => resolveInitialAdminMenu(role));
    const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

    // Giữ nguyên tab/mục đang chọn khi F5 hoặc tải lại trang (đồng bộ URL ?menu=... và sessionStorage)
    useEffect(() => {
        try {
            sessionStorage.setItem(ADMIN_MENU_STORAGE_KEY, activeMenu);
            const url = new URL(window.location.href);
            if (activeMenu === 'dashboard') {
                url.searchParams.delete('menu');
            } else {
                url.searchParams.set('menu', activeMenu);
            }
            const nextUrl = `${url.pathname}${url.search}${url.hash}`;
            if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== nextUrl) {
                window.history.replaceState(null, '', nextUrl);
            }
        } catch {
            // Ignore storage/history errors
        }
    }, [activeMenu]);

    const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
        setToast({ message, type });
        setTimeout(() => setToast(null), 4000);
    }, []);

    // 4. API Fetch Functions
    const fetchStats = useCallback(async () => {
        try {
            const res = await adminDashboardService.getStats();
            if (res.success && res.data) {
                setStats(res.data);
            }
        } catch {
            // Không làm crash UI
        } finally {
            setIsLoadingStats(false);
        }
    }, []);

    const fetchChart = useCallback(async (days: number) => {
        try {
            const res = await adminDashboardService.getRevenueChart(days);
            if (res.success && res.data) {
                setRevenueData(res.data);
            } else {
                setChartError(res.message || t('Lỗi tải biểu đồ doanh thu'));
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            setChartError(axiosErr.response?.data?.message || t('Không thể kết nối đến API biểu đồ'));
        } finally {
            setIsLoadingChart(false);
        }
    }, [t]);

    const fetchStationOccupancies = useCallback(async () => {
        try {
            const res = await adminDashboardService.getStationOccupancies();
            if (res.success && res.data) {
                setStationOccupancies(res.data);
            }
        } catch {
            // Error handled gracefully
        }
    }, []);

    const fetchIncidents = useCallback(async () => {
        try {
            const res = await adminDashboardService.getIncidents('OPEN');
            if (res.success && res.data) {
                setIncidents(res.data.filter((i) => !i.incidentCode?.toUpperCase().startsWith('LF-')));
            }
        } catch {
            // Error handled gracefully
        }
    }, []);

    // Initial load
    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            await Promise.allSettled([
                fetchStats(),
                fetchChart(selectedDays),
                fetchStationOccupancies(),
                fetchIncidents(),
            ]);
            if (isMounted) {
                setLastUpdated(new Date());
            }
        };
        void load();
        return () => {
            isMounted = false;
        };
    }, [fetchStats, fetchChart, fetchStationOccupancies, fetchIncidents, selectedDays]);

    // Thay đổi số ngày biểu đồ
    const handleDaysChange = (days: number) => {
        setSelectedDays(days);
        setIsLoadingChart(true);
        setChartError(null);
        void fetchChart(days);
    };

    // Manual Refresh
    const handleManualRefresh = async () => {
        setIsRefreshing(true);
        setChartError(null);
        await Promise.allSettled([
            fetchStats(),
            fetchChart(selectedDays),
            fetchStationOccupancies(),
            fetchIncidents(),
        ]);
        setLastUpdated(new Date());
        setIsRefreshing(false);
        window.dispatchEvent(new CustomEvent('smartlocker:notifications-refresh'));
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900 flex font-sans select-none antialiased print:bg-white">
            {/* Left Fixed Navigation Sidebar */}
            <AdminSidebar
                user={user}
                openIncidentsCount={openIncidentsBadge ?? (stats?.openSecurityIncidents ?? 0)}
                offlineDevicesCount={stats?.offlineIoTDevices ?? 0}
                activeMenu={activeMenu}
                onSelectMenu={setActiveMenu}
            />

            {/* Right Main Viewport */}
            <div className="flex-1 flex flex-col min-w-0 min-h-screen relative">
                {/* Admin / Staff Top Utility Header */}
                <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-7 py-2.5 flex items-center justify-between gap-3 print:hidden">
                    <div className="flex items-center gap-2 min-w-0">
                        <span className="text-xs font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                            {role.toLowerCase() === 'admin' ? t('QUẢN TRỊ') : t('NHÂN VIÊN')}
                        </span>
                        <span className="text-xs font-semibold text-slate-600 truncate">
                            {t('Cổng Vận hành SmartLocker')}
                        </span>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                        <AdminNotificationBell
                            userRole={role}
                            onSelectMenu={setActiveMenu}
                        />
                        <LanguageSwitcher />
                        <ThemeSwitcher />
                        <div className="h-5 w-px bg-slate-200/80 hidden sm:block" aria-hidden="true" />
                        <button
                            type="button"
                            onClick={onLogout}
                            title={t('Đăng xuất')}
                            aria-label={t('Đăng xuất')}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200/90 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50 text-xs font-semibold transition cursor-pointer shrink-0"
                        >
                            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span className="hidden sm:inline">{t('Đăng xuất')}</span>
                        </button>
                    </div>
                </header>

                {toast && (
                    <div className={`fixed top-5 right-5 z-50 flex items-center gap-2 px-4 py-3 rounded-xl shadow-xl border text-sm font-semibold transition-all duration-200 ${
                        toast.type === 'error'
                            ? 'bg-rose-50 text-rose-800 border-rose-200 shadow-rose-500/10'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 shadow-emerald-500/10'
                    }`}>
                        <span>{toast.message}</span>
                    </div>
                )}
                <main className="p-4 sm:p-6 lg:p-7 space-y-5 max-w-7xl w-full mx-auto print:p-0 print:max-w-none">
                  <h1 className="sr-only">{t('Bảng điều khiển quản trị SmartLocker')}</h1>
                  <Suspense fallback={<BrandLoader className="min-h-[calc(100vh-11rem)]" />}>
                    {activeMenu === 'abandoned' ? (
                        <AbandonedPropertyView userRole={role} currentUser={user} />
                    ) : activeMenu === 'incidents' ? (
                        <IncidentsSupportHub
                            userRole={role}
                            onOpenCountChange={(count) => setOpenIncidentsBadge(count)}
                            onIncidentsChanged={() => {
                                void fetchStats();
                            }}
                        />
                    ) : activeMenu === 'reviews' && role.toLowerCase() === 'admin' ? (
                        <ReviewManagementView />
                    ) : activeMenu === 'lockers' ? (
                        <RealtimeLockerGridView />
                    ) : activeMenu === 'devices' ? (
                        <IoTDeviceFleetManagementView onShowToast={showToast} />
                    ) : activeMenu === 'occupancy' ? (
                        <OccupancyTurnoverAnalyticsView
                            userRole={role}
                            onNavigateLockers={() => setActiveMenu('lockers')}
                            onNavigatePromotions={() => setActiveMenu('promotions')}
                            onNavigateFinancialReports={() => setActiveMenu('reports')}
                            onNavigateAudit={() => setActiveMenu('audit')}
                        />
                    ) : activeMenu === 'rbac' ? (
                        <InternalRbacManagementView
                            onNavigateAudit={() => setActiveMenu('audit')}
                            onNavigateDebtUsers={() => setActiveMenu('users')}
                        />
                    ) : activeMenu === 'users' ? (
                        <InternalUsersManagementView
                            onNavigateDebt={() => setActiveMenu('debt')}
                        />
                    ) : activeMenu === 'debt' ? (
                        <CustomerDebtManagementView
                            onNavigateUsers={() => setActiveMenu('users')}
                        />
                    ) : activeMenu === 'bookings' ? (
                        <AdminBookingsManagementView
                            onNotify={(msg, type) => showToast(msg, type)}
                        />
                    ) : activeMenu === 'stations' ? (
                        <StationManagementView />

                    ) : activeMenu === 'promotions' ? (
                        <PromotionVoucherManagementView
                            onNavigateAudit={() => setActiveMenu('audit')}
                        />
                    ) : activeMenu === 'reconciliation' ? (
                        <FinancialReconciliationView
                            onNavigateManualRefunds={() => setActiveMenu('refunds')}
                            onNavigateReports={() => setActiveMenu('reports')}
                        />
                    ) : activeMenu === 'reports' ? (
                        <FinancialRevenueReportView
                            userRole={role}
                            onNavigateReconciliation={() => setActiveMenu('reconciliation')}
                            onNavigateManualRefunds={() => setActiveMenu('refunds')}
                            onNavigateAudit={() => setActiveMenu('audit')}
                        />
                    ) : activeMenu === 'refunds' ? (
                        <ManualRefundManagementView
                            userRole={role}
                            onNavigateReconciliation={() => setActiveMenu('reconciliation')}
                            onNavigateAudit={() => setActiveMenu('audit')}
                        />
                    ) : activeMenu === 'refund-requests' ? (
                        <AdminRefundsManagementView
                            onRefundsChanged={() => window.dispatchEvent(new CustomEvent('smartlocker:notifications-refresh'))}
                        />
                    ) : activeMenu === 'audit' ? (
                        <AuditLogView />

                    ) : (
                        <>
                            {/* Top Header & Telemetry Controls */}
                            <DashboardHeader
                                role={role}
                                offlineDevicesCount={stats?.offlineIoTDevices ?? 0}
                                openIncidentsCount={openIncidentsBadge ?? (stats?.openSecurityIncidents ?? 0)}
                                lastUpdated={lastUpdated}
                                isRefreshing={isRefreshing}
                                onRefresh={handleManualRefresh}
                            />

                            {/* Section 1: KPI Stat Cards Row (2x4 balanced grid) */}
                            <KpiSummaryRow stats={stats} isLoading={isLoadingStats} />

                            {/* Section 2: Primary Charts Row (Revenue 8 cols + IoT Telemetry 4 cols) */}
                            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                                <div className="xl:col-span-8">
                                    <RevenueChart
                                        data={revenueData}
                                        isLoading={isLoadingChart}
                                        isError={Boolean(chartError)}
                                        selectedDays={selectedDays}
                                        onDaysChange={handleDaysChange}
                                        onRetry={() => fetchChart(selectedDays)}
                                    />
                                </div>

                                <div
                                    role="button"
                                    tabIndex={0}
                                    onClick={() => setActiveMenu('devices')}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            setActiveMenu('devices');
                                        }
                                    }}
                                    className="xl:col-span-4 cursor-pointer h-full"
                                    title={t('Bấm để mở trang Quản lý Thiết bị IoT')}
                                >
                                    <IoTTelemetryCard
                                        offlineDevicesCount={stats?.offlineIoTDevices ?? 0}
                                        totalDevicesCount={stats?.totalIoTDevices ?? stats?.totalStations ?? 0}
                                        isLoading={isLoadingStats}
                                    />
                                </div>
                            </div>

                            {/* Section 3: Secondary Visual Row (Locker Allocation 7 cols + Critical Triage 5 cols) */}
                            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
                                <div className="xl:col-span-7">
                                    <LockerCompartmentAllocation
                                        totalLockers={stats?.totalLockers ?? 0}
                                        availableLockers={stats?.availableLockers ?? 0}
                                        occupiedLockers={stats?.occupiedLockers ?? 0}
                                        maintenanceLockers={stats?.maintenanceLockers ?? 0}
                                        isLoading={isLoadingStats}
                                        onNavigateOccupancy={() => setActiveMenu('occupancy')}
                                    />
                                </div>

                                <div className="xl:col-span-5">
                                    <CriticalTriageCard
                                        incidents={incidents}
                                        maintenanceLockers={stats?.maintenanceLockers ?? 0}
                                        isLoading={isLoadingStats}
                                        onNavigateIncidents={() => setActiveMenu('incidents')}
                                    />
                                </div>
                            </div>

                            {/* Section 4: Full-width Station Fleet Status Table */}
                            <StationFleetTable
                                stations={stationOccupancies}
                                isLoading={isLoadingStats}
                                onInspect={() => setActiveMenu('lockers')}
                            />
                        </>
                    )}
                  </Suspense>
                </main>

                {/* Footer */}
                <footer className="w-full py-4 text-center text-xs text-slate-500 border-t border-slate-200/80 bg-white mt-auto print:hidden">
                    <span>SmartLocker Management System (SLMS) · Operations & Fleet Control</span>
                </footer>
            </div>
        </div>
    );
}
