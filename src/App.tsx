/**
 * SmartLocker - Ứng dụng Frontend
 * Hệ thống quản lý tủ đồ thông minh
 */
import { Suspense, lazy, useState, useEffect } from 'react';
import Homepage from './pages/Homepage';
const LoginPage = lazy(() => import('./pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'));
const VerifyOtpPage = lazy(() => import('./pages/auth/VerifyOtpPage'));
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const FindStationPage = lazy(() => import('./pages/FindStationPage'));
const StationBookingPage = lazy(() => import('./pages/StationBookingPage'));
const BookingPaymentPage = lazy(() => import('./pages/BookingPaymentPage'));
const BookingDetailPage = lazy(() => import('./pages/BookingDetailPage'));
const MyBookingsPage = lazy(() => import('./pages/MyBookingsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const OverdueDebtPage = lazy(() => import('./pages/OverdueDebtPage'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminPortalPage = lazy(() => import('./pages/admin/AdminPortalPage'));
const KioskPage = lazy(() => import('./pages/kiosk/KioskPage'));
const WalkInTabletPage = lazy(() => import('./pages/kiosk/WalkInTabletPage'));
import GlobalDialogs from './components/support/GlobalDialogs';
import SupportChatWidget from './components/chat/SupportChatWidget';
import BrandLoader from './components/ui/BrandLoader';
import { syncPayment } from './api/bookingService';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { useT } from './i18n';

/** Hiển thị khi một trang được tải theo yêu cầu (chia gói JS theo trang). */
function PageFallback() {
    return <BrandLoader fullScreen />;
}

/** Các trang có trong hệ thống */
type Page =
    | 'home'
    | 'login'
    | 'register'
    | 'verify-otp'
    | 'forgot-password'
    | 'dashboard'
    | 'map'
    | 'find-station'
    | 'station-detail'
    | 'station-booking'
    | 'booking-payment'
    | 'booking-detail'
    | 'my-bookings'
    | 'profile'
    | 'overdue-debt'
    | 'admin-login'
    | 'admin'
    | 'kiosk'
    | 'walk-in';

/** Dữ liệu truyền giữa các trang (ví dụ email khi chuyển register → verify-otp) */
interface PageData {
    email?: string;
    stationId?: string;
    bookingId?: string;
    bookingData?: any;
    tab?: 'info' | 'debt';
    reviewLanding?: boolean;
    reviewPage?: number;
}

/** Chuyển đổi từ URL Pathname sang mã Page tương ứng */
const pathToPage = (pathname: string): Page => {
    const clean = pathname.replace(/^\//, '').split('?')[0];
    const segments = clean.split('/');
    const first = segments[0];
    const second = segments[1];

    if (first === 'admin') {
        if (second === 'login') return 'admin-login';
        return 'admin';
    }
    if (first === 'admin-login') return 'admin-login';

    switch (first) {
        case '': return 'home';
        case 'login': return 'login';
        case 'register': return 'register';
        case 'verify-otp': return 'verify-otp';
        case 'forgot-password': return 'forgot-password';
        case 'dashboard': return 'dashboard';
        case 'map': return 'find-station';
        case 'find-station': return 'find-station';
        case 'station-detail': return 'station-booking';
        case 'station-booking': return 'station-booking';
        case 'booking-payment': return 'booking-payment';
        case 'booking-detail': return 'booking-detail';
        case 'my-bookings': return 'my-bookings';
        case 'profile': return 'profile';
        case 'overdue-debt': return 'overdue-debt';
        case 'kiosk': return 'kiosk';
        case 'walk-in': return 'walk-in';
        case 'tablet': return 'walk-in';
        default: return 'home';
    }
};

/** Phân tích query string và dữ liệu từ URL / Session */
const parseQueryAndState = (): PageData => {
    const searchParams = new URLSearchParams(window.location.search);
    const stationId = searchParams.get('stationId') || undefined;
    const bookingId = searchParams.get('bookingId') || undefined;
    const email = searchParams.get('email') || undefined;
    const tabParam = searchParams.get('tab');
    const tab: 'info' | 'debt' | undefined = (tabParam === 'debt' || tabParam === 'info') ? tabParam : undefined;
    const reviewPage = Number(searchParams.get('reviewPage'));

    let bookingData = undefined;
    try {
        const cached = sessionStorage.getItem('smartlocker_booking_data');
        if (cached) bookingData = JSON.parse(cached);
    } catch {}

    return {
        stationId: stationId || bookingData?.stationId,
        bookingId,
        email,
        bookingData,
        tab,
        reviewLanding: searchParams.get('view') === 'reviews',
        reviewPage: Number.isSafeInteger(reviewPage) && reviewPage >= 1 && reviewPage <= 1_000_000 ? reviewPage : undefined,
    };
};

const getUserRole = (rawUser: string | null): string => {
    if (!rawUser) return '';
    try {
        const parsed = JSON.parse(rawUser);
        return (parsed.role || '').toLowerCase();
    } catch {
        return '';
    }
};

const CUSTOMER_PROTECTED_PAGES: Page[] = [
    'dashboard',
    'my-bookings',
    'profile',
    'overdue-debt',
    'find-station',
    'map',
    'station-booking',
    'station-detail',
    'booking-payment',
    'booking-detail',
];

const PAGE_TITLE_KEYS: Record<Page, string> = {
    home: 'Trang chủ',
    login: 'Đăng nhập',
    register: 'Đăng ký',
    'verify-otp': 'Xác thực OTP',
    'forgot-password': 'Quên mật khẩu',
    dashboard: 'Bảng điều khiển',
    map: 'Tìm trạm & Đặt tủ',
    'find-station': 'Tìm trạm & Đặt tủ',
    'station-detail': 'Đặt tủ',
    'station-booking': 'Đặt tủ',
    'booking-payment': 'Thanh toán',
    'booking-detail': 'Chi tiết đơn',
    'my-bookings': 'Lịch sử đặt tủ',
    profile: 'Hồ sơ cá nhân',
    'overdue-debt': 'Phụ phí quá hạn',
    'admin-login': 'Đăng nhập Quản trị',
    admin: 'Quản trị hệ thống',
    kiosk: 'Kiosk',
    'walk-in': 'Đặt tủ tại trạm',
};

const isRootPayOSCallback = (): boolean => {
    if (window.location.pathname !== '/') return false;
    const sp = new URLSearchParams(window.location.search);
    return Boolean(sp.get('paymentFlow') || sp.get('orderCode') || sp.get('paymentCancelled'));
};

function App() {
    const t = useT();
    const savedUser = localStorage.getItem('smartlocker_user');
    const [paymentBanner, setPaymentBanner] = useState<{
        tone: 'success' | 'warning';
        title: string;
        description: string;
        bookingId?: string;
    } | null>(null);

    // Xác định trang khởi tạo trực tiếp từ URL trên thanh địa chỉ trình duyệt
    const getInitialPage = (): Page => {
        if (isRootPayOSCallback()) {
            return 'home';
        }
        const rawPage = pathToPage(window.location.pathname);
        const pageFromUrl: Page = rawPage === 'profile' && new URLSearchParams(window.location.search).get('tab') === 'debt'
            ? 'overdue-debt'
            : rawPage;
        const userRole = getUserRole(savedUser);
        const isAdminOrStaff = userRole === 'admin' || userRole === 'staff';

        if (pageFromUrl !== 'home') {
            if (CUSTOMER_PROTECTED_PAGES.includes(pageFromUrl) && !savedUser) {
                return 'login';
            }
            // Nếu người dùng có quyền Admin hoặc Staff truy cập /dashboard, ưu tiên chuyển về Admin Portal
            if (pageFromUrl === 'dashboard' && isAdminOrStaff) {
                return 'admin';
            }
            // Protected route cho Admin Portal: yêu cầu đăng nhập và role Admin hoặc Staff
            if (pageFromUrl === 'admin') {
                if (!savedUser) return 'admin-login';
                if (!isAdminOrStaff) {
                    return 'admin-login';
                }
            }
            return pageFromUrl;
        }

        if (savedUser && new URLSearchParams(window.location.search).get('view') !== 'reviews') {
            return isAdminOrStaff ? 'admin' : 'dashboard';
        }
        return 'home';
    };

    const [currentPage, setCurrentPage] = useState<Page>(getInitialPage);
    const [pageData, setPageData] = useState<PageData>(parseQueryAndState);

    useEffect(() => {
        const pageLabel = t(PAGE_TITLE_KEYS[currentPage] ?? 'Trang chủ');
        document.title = `SmartLocker | ${pageLabel}`;
    }, [currentPage, t]);

    // Xử lý callback thanh toán PayOS trả về https://www.smartlocker.id.vn/
    useEffect(() => {
        if (!isRootPayOSCallback()) return;

        const sp = new URLSearchParams(window.location.search);
        const orderCodeRaw = sp.get('orderCode');
        const statusParam = (sp.get('status') || '').toUpperCase();
        const codeParam = sp.get('code') || '';
        const cancelParam = (sp.get('cancel') || '').toLowerCase();
        const paymentCancelled = sp.get('paymentCancelled') === '1';
        const paymentFlow = sp.get('paymentFlow') || '';
        const callbackBookingId = sp.get('bookingId') || undefined;

        // Làm sạch URL về đúng gốc https://www.smartlocker.id.vn/
        window.history.replaceState({ page: 'home' }, '', '/');
        setCurrentPage('home');

        const isCancelled = paymentCancelled || cancelParam === 'true' || statusParam === 'CANCELLED';
        if (isCancelled) {
            if (orderCodeRaw && /^\d+$/.test(orderCodeRaw)) {
                void syncPayment(orderCodeRaw).catch(() => {});
            }
            setPaymentBanner({
                tone: 'warning',
                title: t('Giao dịch thanh toán đã được hủy'),
                description: paymentFlow === 'overdue'
                    ? t('Phụ phí quá hạn chưa được thanh toán. Bạn có thể thanh toán lại bất cứ lúc nào trong mục Đơn đặt chỗ của tôi.')
                    : t('Bạn đã hủy phiên thanh toán trên cổng PayOS.'),
                bookingId: callbackBookingId,
            });
            return;
        }

        const handleSync = async () => {
            let syncedOk = statusParam === 'PAID' || codeParam === '00';
            if (orderCodeRaw && /^\d+$/.test(orderCodeRaw)) {
                try {
                    const res = await syncPayment(orderCodeRaw);
                    if (res?.success && res.data?.isSuccess) {
                        syncedOk = true;
                    }
                } catch {
                    // Fallback vào trạng thái query từ PayOS nếu mạng chập chờn
                }
            }

            if (syncedOk) {
                setPaymentBanner({
                    tone: 'success',
                    title: paymentFlow === 'overdue'
                        ? t('Thanh toán phụ phí quá hạn thành công!')
                        : paymentFlow === 'extension'
                            ? t('Gia hạn thời gian thuê tủ thành công!')
                            : t('Thanh toán thành công!'),
                    description: paymentFlow === 'overdue'
                        ? t('Hệ thống đã mở 15 phút ân hạn để bạn đến trạm quét QR hoặc nhập PIN nhận lại hành lý.')
                        : t('Giao dịch của bạn đã được xác nhận tự động trên hệ thống SmartLocker.'),
                    bookingId: callbackBookingId,
                });
            }
        };

        void handleSync();
    }, []);

    // Đồng bộ URL ngay lần đầu nếu truy cập root '/' hoặc '/dashboard' (đối với admin/staff) khi đã đăng nhập,
    // hoặc chuyển URL về '/login' nếu chưa đăng nhập mà truy cập trang cần xác thực
    useEffect(() => {
        if (isRootPayOSCallback()) {
            return;
        }
        if (!savedUser) {
            const rawPage = pathToPage(window.location.pathname);
            if (CUSTOMER_PROTECTED_PAGES.includes(rawPage)) {
                window.history.replaceState({ page: 'login' }, '', '/login');
                setCurrentPage('login');
            }
            return;
        }
        if (savedUser) {
            const userRole = getUserRole(savedUser);
            const isAdminOrStaff = userRole === 'admin' || userRole === 'staff';

            if (window.location.pathname === '/' && new URLSearchParams(window.location.search).get('view') !== 'reviews' && currentPage !== 'home') {
                const targetPage = isAdminOrStaff ? 'admin' : 'dashboard';
                window.history.replaceState({ page: targetPage }, '', `/${targetPage}`);
                setCurrentPage(targetPage);
            } else if (window.location.pathname === '/dashboard' && isAdminOrStaff) {
                window.history.replaceState({ page: 'admin' }, '', '/admin');
                setCurrentPage('admin');
            }
        }
    }, [savedUser]);

    useEffect(() => {
        if (currentPage === 'home' && pageData.reviewLanding) {
            document.getElementById('customer-reviews')?.scrollIntoView({ behavior: 'instant' });
        }
    }, [currentPage, pageData.reviewLanding]);

    // Lắng nghe sự kiện người dùng bấm Back / Forward (mũi tên quay lại / tiến tới trên trình duyệt)
    useEffect(() => {
        const handlePopState = () => {
            const page = pathToPage(window.location.pathname);
            const currentUser = localStorage.getItem('smartlocker_user');
            if (CUSTOMER_PROTECTED_PAGES.includes(page) && !currentUser) {
                window.history.replaceState({ page: 'login' }, '', '/login');
                setCurrentPage('login');
                setPageData({});
                return;
            }
            const data = parseQueryAndState();
            setCurrentPage(page);
            setPageData(data);
        };
        window.addEventListener('popstate', handlePopState);
        return () => window.removeEventListener('popstate', handlePopState);
    }, []);

    /** Chuyển trang và thay đổi URL thật trên trình duyệt (chuẩn web 100%) */
    const navigateTo = (page: Page, data: PageData = {}) => {
        const currentUser = localStorage.getItem('smartlocker_user');
        if (CUSTOMER_PROTECTED_PAGES.includes(page) && !currentUser) {
            page = 'login';
            data = {};
        }
        let targetUrl = page === 'home' ? '/' : page === 'admin-login' ? '/admin/login' : `/${page}`;
        const params = new URLSearchParams();
        if (data.stationId) params.set('stationId', data.stationId);
        if (data.bookingId) params.set('bookingId', data.bookingId);
        if (data.email) params.set('email', data.email);
        if (data.tab) params.set('tab', data.tab);
        if (data.reviewLanding) params.set('view', 'reviews');
        if (data.reviewPage && data.reviewPage > 1) params.set('reviewPage', String(data.reviewPage));
        const queryString = params.toString();
        if (queryString) targetUrl += `?${queryString}`;

        // Cập nhật URL trên thanh địa chỉ mà không reload trang (HTML5 History API)
        window.history.pushState({ page, data }, '', targetUrl);

        setPageData(data);
        setCurrentPage(page);

        if (data.bookingData) {
            try {
                sessionStorage.setItem('smartlocker_booking_data', JSON.stringify(data.bookingData));
            } catch {}
        }
        if (page !== 'home' || !data.reviewLanding) window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleLogout = () => {
        try {
            sessionStorage.removeItem('smartlocker_booking_data');
            localStorage.removeItem('smartlocker_user');
            localStorage.removeItem('smartlocker_token');
            localStorage.removeItem('smartlocker_refresh');
        } catch {}
        navigateTo('home');
    };

    const handleAdminLogout = () => {
        try {
            sessionStorage.removeItem('smartlocker_booking_data');
            localStorage.removeItem('smartlocker_user');
            localStorage.removeItem('smartlocker_token');
            localStorage.removeItem('smartlocker_refresh');
        } catch {}
        navigateTo('admin-login');
    };

    return (
        <Suspense fallback={<PageFallback />}>
            {paymentBanner && (
                <div className="fixed top-20 left-1/2 -translate-x-1/2 z-[100] w-[calc(100%-2rem)] max-w-xl animate-fade-in-up">
                    <div
                        className={`rounded-2xl border p-4 shadow-xl backdrop-blur-md flex items-start gap-3.5 ${
                            paymentBanner.tone === 'success'
                                ? 'bg-emerald-50/95 border-emerald-300 text-emerald-950'
                                : 'bg-amber-50/95 border-amber-300 text-amber-950'
                        }`}
                    >
                        {paymentBanner.tone === 'success' ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                        ) : (
                            <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                        )}
                        <div className="flex-1 min-w-0 space-y-2">
                            <div>
                                <p className="text-sm font-extrabold">{paymentBanner.title}</p>
                                <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{paymentBanner.description}</p>
                            </div>
                            {savedUser && (
                                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                                    {paymentBanner.bookingId && paymentBanner.tone === 'success' && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const id = paymentBanner.bookingId;
                                                setPaymentBanner(null);
                                                navigateTo('booking-detail', { bookingId: id });
                                            }}
                                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
                                        >
                                            {t('Xem vé mở tủ (mã QR)')}
                                        </button>
                                    )}
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setPaymentBanner(null);
                                            navigateTo('my-bookings');
                                        }}
                                        className="px-3 py-1.5 rounded-xl bg-white/90 hover:bg-white border border-slate-200 text-slate-800 text-xs font-semibold transition-colors cursor-pointer"
                                    >
                                        {t('Đơn đặt chỗ của tôi')}
                                    </button>
                                </div>
                            )}
                        </div>
                        <button
                            type="button"
                            onClick={() => setPaymentBanner(null)}
                            aria-label="Close"
                            className="p-1 rounded-lg hover:bg-black/5 text-current opacity-70 hover:opacity-100 cursor-pointer"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}

            {currentPage === 'home' && (
                <Homepage
                    onNavigate={(mode) => {
                        if (mode === 'login') navigateTo('login');
                        else if (mode === 'register') navigateTo('register');
                    }}
                    onCustomerNavigate={(page, data) => navigateTo(page as Page, data)}
                    onLogout={handleLogout}
                    initialReviewPage={pageData.reviewPage}
                    onReviewLogin={reviewPage => navigateTo('login', { reviewLanding: true, reviewPage })}
                />
            )}

            {currentPage === 'login' && (
                <LoginPage onNavigate={(mode, data) => {
                    if (mode === 'dashboard' as Page) navigateTo('dashboard');
                    else navigateTo(mode as Page, data);
                }} onLoginSuccess={() => {
                    const currentStored = localStorage.getItem('smartlocker_user');
                    const role = getUserRole(currentStored);
                    if (role === 'admin' || role === 'staff') {
                        navigateTo('admin');
                    } else if (pageData.reviewLanding) {
                        navigateTo('home', { reviewLanding: true, reviewPage: pageData.reviewPage });
                    } else {
                        navigateTo('dashboard');
                    }
                }} />
            )}

            {currentPage === 'register' && (
                <RegisterPage onNavigate={(mode, data) => {
                    if (mode === 'dashboard' as Page) navigateTo('dashboard');
                    else navigateTo(mode as Page, data);
                }} onLoginSuccess={() => navigateTo('dashboard')} />
            )}

            {currentPage === 'verify-otp' && pageData.email && (
                <VerifyOtpPage email={pageData.email} onNavigate={(mode, data) => navigateTo(mode as Page, data)} />
            )}

            {currentPage === 'forgot-password' && (
                <ForgotPasswordPage onNavigate={(mode, data) => navigateTo(mode as Page, data)} />
            )}

            {currentPage === 'dashboard' && (
                <DashboardPage
                    onLogout={handleLogout}
                    onNavigateToMap={() => navigateTo('find-station')}
                    onNavigateToAdmin={() => navigateTo('admin')}
                    onNavigate={(page, data) => navigateTo(page as Page, data)}
                />
            )}

            

            {(currentPage === 'station-booking' || currentPage === 'station-detail') && (
                <StationBookingPage
                    onNavigate={(mode, data) => navigateTo(mode as Page, data)}
                    stationId={pageData.stationId || pageData.bookingData?.stationId || pageData.bookingData?.station?.id}
                    initialBookingData={pageData.bookingData}
                />
            )}

            {currentPage === 'booking-payment' && (
                <BookingPaymentPage
                    onNavigate={(mode, data) => navigateTo(mode as Page, data)}
                    bookingData={pageData.bookingData}
                />
            )}

            {currentPage === 'booking-detail' && (
                <BookingDetailPage
                    onNavigate={(mode, data) => navigateTo(mode as Page, data)}
                    bookingId={pageData.bookingId}
                    bookingData={pageData.bookingData}
                />
            )}

            {currentPage === 'my-bookings' && (
                <MyBookingsPage
                    onNavigate={(mode, data) => navigateTo(mode as Page, data)}
                />
            )}

            {currentPage === 'profile' && (
                <ProfilePage
                    onLogout={handleLogout}
                    onNavigate={(mode, data) => navigateTo(mode as Page, data)}
                />
            )}

            {currentPage === 'overdue-debt' && (
                <OverdueDebtPage
                    onLogout={handleLogout}
                    onNavigate={(mode, data) => navigateTo(mode as Page, data)}
                />
            )}

            {currentPage === 'admin-login' && (
                <AdminLoginPage
                    onLoginSuccess={() => navigateTo('admin')}
                    onNavigateHome={() => navigateTo('home')}
                />
            )}

            {currentPage === 'admin' && (
                <AdminPortalPage
                    onLogout={handleAdminLogout}
                    onNavigateLogin={() => navigateTo('admin-login')}
                />
            )}

            {(currentPage === 'find-station' || currentPage === 'map') && (
                <FindStationPage
                    onLogout={handleLogout}
                    initialStationId={pageData.stationId}
                    onNavigate={(page, data) => navigateTo(page as Page, data)}
                    onNavigateDashboard={() => navigateTo('dashboard')}
                    onNavigateHistory={() => navigateTo('my-bookings')}
                    onNavigateStationDetail={(stationId, station) =>
                        navigateTo('station-booking', { stationId, bookingData: { stationId, station } })
                    }
                    onNavigateBooking={(stationId, initialData) =>
                        navigateTo('station-booking', { stationId, bookingData: { ...initialData, stationId } })
                    }
                />
            )}

            {currentPage === 'kiosk' && (
                <KioskPage />
            )}

            {currentPage === 'walk-in' && (
                <WalkInTabletPage />
            )}

            {currentPage !== 'kiosk' && currentPage !== 'walk-in' && (
                <SupportChatWidget />
            )}

            <GlobalDialogs />
        </Suspense>
    );
}

export default App;
