import { openLegal } from '../../utils/contact';
import { useNetworkStats } from '../../utils/useNetworkStats';
import { Eye, EyeOff, ArrowRight, ChevronLeft, AlertCircle, Shield, Sparkles, Package } from 'lucide-react';
import { useState } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { describeGoogleNonOAuthError, describeGoogleOAuthError } from '../../utils/googleAuthError';
import { useT } from '../../i18n';
import LanguageSwitcher from '../../components/ui/LanguageSwitcher';
import ThemeSwitcher from '../../components/ui/ThemeSwitcher';

type ViewMode = 'login' | 'register' | 'verify-otp' | 'forgot-password';

interface LoginPageProps {
    onNavigate: (mode: ViewMode, data?: { email?: string }) => void;
    onLoginSuccess?: () => void;
}

/**
 * Trang Đăng nhập - Thiết kế split-screen nâng cấp:
 * - Cột trái: Branding phong phú + visual elements
 * - Cột phải: Form đăng nhập gọn đẹp
 */
export default function LoginPage({ onNavigate, onLoginSuccess }: LoginPageProps) {
    const t = useT();
    const { stations } = useNetworkStats();
    const [showPassword, setShowPassword] = useState(false);
    const [rememberMe, setRememberMe] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleGoogleLogin = useGoogleLogin({
        flow: 'implicit',
        onSuccess: async (response) => {
            setIsLoading(true);
            try {
                const { default: authService } = await import('../../api/authService');
                const { tokenStore } = await import('../../api/client');
                const result = await authService.googleLogin(response.access_token);
                if (result.success && result.data) {
                    tokenStore.set(result.data.accessToken, result.data.refreshToken);
                    localStorage.setItem('smartlocker_user', JSON.stringify(result.data));
                    onLoginSuccess?.();
                } else {
                    setError(result.message ? t(result.message) : t('Đăng nhập Google thất bại'));
                }
            } catch (err: unknown) {
                const { getApiErrorMessage } = await import('../../api/client');
                setError(getApiErrorMessage(err, t('Không thể đăng nhập bằng Google')));
            } finally {
                setIsLoading(false);
            }
        },
        onError: (err) => setError(describeGoogleOAuthError(err)),
        onNonOAuthError: (err) => setError(describeGoogleNonOAuthError(err)),
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!email || !password) {
            setError(t('Vui lòng nhập email và mật khẩu'));
            return;
        }

        setIsLoading(true);
        try {
            const { default: authService } = await import('../../api/authService');
            const { default: apiClient, tokenStore } = await import('../../api/client');
            void apiClient;
            const response = await authService.login({ email, password, rememberMe });
            if (response.success && response.data) {
                tokenStore.set(response.data.accessToken, response.data.refreshToken);
                localStorage.setItem('smartlocker_user', JSON.stringify(response.data));
                onLoginSuccess?.();
            } else {
                setError(response.message ? t(response.message) : t('Đăng nhập thất bại'));
            }
        } catch (err: unknown) {
            const axiosErr = err as { response?: { data?: { message?: string } } };
            const apiMsg = axiosErr.response?.data?.message;
            setError(apiMsg ? t(apiMsg) : t('Không thể kết nối tới máy chủ. Kiểm tra Backend đã chạy chưa.'));
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex bg-surface-container-low font-sans">
            {/* LEFT SIDE - Visual Branding */}
            <aside className="hidden lg:flex lg:w-[52%] relative overflow-hidden" style={{background: '#0f2977'}}>
                {/* Ambient blobs */}

                {/* Grid overlay */}
                <div className="absolute inset-0 grid-pattern opacity-10"></div>

                {/* Content */}
                <div className="relative z-10 flex flex-col justify-between p-12 xl:p-16 w-full">
                    {/* Logo */}
                    <div className="flex items-center gap-3">
                        <img src="/logo-mark.svg?v=20261206" alt="SmartLocker" className="w-11 h-11 rounded-2xl object-cover shadow-lg ring-1 ring-white/25" />
                        <div>
                            <span className="text-lg font-extrabold text-white tracking-tight">SmartLocker</span>
                            <p className="text-xs text-white/60 uppercase tracking-widest">{t('Tủ hành lý thông minh')}</p>
                        </div>
                    </div>

                    {/* Center hero text */}
                    <div className="my-auto py-12">
                        {/* <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-6" style={{background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.2)'}}>
                            <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                            <span className="text-xs text-white/90 font-semibold">{t('Nền tảng #1 tại Việt Nam')}</span>
                        </div> */}
                        <h1 className="text-4xl xl:text-5xl font-extrabold text-white leading-[1.1] tracking-tight mb-5">
                            {t('Chào mừng')}<br />
                            <span style={{color: '#93c5fd'}}>
                                {t('trở lại!')}
                            </span>
                        </h1>
                        <p className="text-base text-white/70 leading-relaxed max-w-sm">
                            {t('Đăng nhập để quản lý hành lý, mở tủ từ xa và tận hưởng ưu đãi thành viên thân thiết.')}
                        </p>

                        {/* Feature cards */}
                        <div className="mt-10 space-y-3">
                            {[
                                { icon: Shield, title: t('Bảo mật chuẩn ngân hàng'), desc: t('Mã hóa JWS & BCrypt') },
                                { icon: Package, title: stations != null ? t('{n} trạm tủ đang hoạt động', { n: stations }) : t('Mạng lưới trạm tủ'), desc: t('Sân bay, metro, phố đi bộ') },
                                { icon: Sparkles, title: t('Hoạt động 24/7'), desc: t('Hỗ trợ kỹ thuật liên tục') },
                            ].map(({ icon: Icon, title, desc }, i) => (
                                <div key={i} className="flex items-center gap-3.5 p-3.5 rounded-2xl" style={{background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', backdropFilter: 'blur(8px)'}}>
                                    <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0" style={{background: 'rgba(255,255,255,0.15)'}}>
                                        <Icon className="w-4 h-4 text-white" />
                                    </div>
                                    <div>
                                        <p className="text-white text-sm font-semibold">{title}</p>
                                        <p className="text-white/55 text-sm">{desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Bottom testimonial */}
                    <div className="p-4 rounded-2xl" style={{background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.15)'}}>
                        <p className="text-white/85 text-sm leading-relaxed italic">
                            {t('"SmartLocker giúp chuyến công tác của tôi nhẹ nhàng hơn rất nhiều. Mở tủ trong tích tắc!"')}
                        </p>
                        <div className="flex items-center gap-2.5 mt-3">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white" style={{background: '#60a5fa'}}>
                                TM
                            </div>
                            <div>
                                <p className="text-white/80 text-sm font-semibold">{t('Trần Minh Đức')}</p>
                                <p className="text-white/45 text-sm">Freelance Designer</p>
                            </div>
                            <div className="ml-auto flex gap-0.5">
                                {[...Array(5)].map((_, i) => (
                                    <span key={i} className="text-yellow-300 text-xs">★</span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </aside>

            {/* RIGHT SIDE - Login Form */}
            <main className="w-full lg:w-[48%] flex flex-col bg-white dark:bg-[#0f172a]">
                {/* Top navigation bar */}
                <div className="flex items-center justify-between gap-2 px-4 sm:px-8 py-3.5 border-b border-gray-100 dark:border-slate-800">
                    <div className="flex items-center gap-3 min-w-0">
                        <a href="/" className="inline-flex items-center gap-1.5 min-h-10 text-sm font-semibold text-gray-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors group shrink-0">
                            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
                            <span>{t('Về trang chủ')}</span>
                        </a>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-0.5">
                            <LanguageSwitcher />
                            <ThemeSwitcher />
                        </div>
                        <span className="hidden sm:block h-4 w-px bg-gray-200 dark:bg-slate-700" aria-hidden="true" />
                        <div className="hidden sm:block text-sm text-gray-500 dark:text-slate-400">
                            {t('Chưa có tài khoản?')}{' '}
                            <button
                                type="button"
                                onClick={() => onNavigate('register')}
                                className="font-bold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
                            >
                                {t('Đăng ký ngay')}
                            </button>
                        </div>
                    </div>
                </div>

                {/* Form Container */}
                <div className="flex-1 flex items-center justify-center px-5 sm:px-8 py-8 sm:py-10">
                    <div className="w-full max-w-[400px]">
                        {/* Mobile Brand Header (shown when left aside is hidden) */}
                        <div className="flex items-center gap-2.5 mb-6 lg:hidden">
                            <img src="/logo-mark.svg?v=20261206" alt="SmartLocker" className="w-9 h-9 rounded-xl object-cover shadow-sm" />
                            <div>
                                <span className="text-base font-extrabold text-gray-900 dark:text-white tracking-tight">SmartLocker</span>
                                <p className="text-[11px] text-gray-500 dark:text-slate-400">{t('Tủ hành lý thông minh')}</p>
                            </div>
                        </div>

                        {/* Header */}
                        <div className="mb-7">
                            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight mb-2">
                                {t('Đăng nhập')}
                            </h2>
                            <p className="text-sm text-gray-500 dark:text-slate-400">
                                {t('Nhập thông tin tài khoản của bạn để tiếp tục')}
                            </p>
                        </div>

                        {/* Error Banner */}
                        {error && (
                            <div className="mb-5 p-3.5 rounded-xl bg-red-50 dark:bg-rose-950/40 border border-red-100 dark:border-rose-500/30 flex items-start gap-3">
                                <AlertCircle className="w-4 h-4 text-red-500 dark:text-rose-400 shrink-0 mt-0.5" />
                                <p className="text-sm text-red-600 dark:text-rose-300">{error}</p>
                            </div>
                        )}

                        {/* Social Login */}
                        <div className="grid grid-cols-1 gap-3 mb-6">
                            <button
                                type="button"
                                onClick={() => handleGoogleLogin()}
                                disabled={isLoading}
                                className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 hover:bg-gray-50 dark:hover:bg-slate-800 text-gray-700 dark:text-slate-200 text-sm font-semibold transition-all hover:border-gray-300 dark:hover:border-slate-600 hover:shadow-sm disabled:opacity-50 cursor-pointer"
                            >
                                <svg className="w-4.5 h-4.5" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                                </svg>
                                Google
                            </button>
                        </div>

                        {/* Divider */}
                        <div className="relative my-5">
                            <div className="absolute inset-0 flex items-center">
                                <div className="w-full border-t border-gray-100 dark:border-slate-800"></div>
                            </div>
                            <div className="relative flex justify-center">
                                <span className="bg-white dark:bg-[#0f172a] px-3 text-xs text-gray-500 dark:text-slate-400 uppercase tracking-widest font-semibold">
                                    {t('hoặc đăng nhập với email')}
                                </span>
                            </div>
                        </div>

                        {/* Login Form */}
                        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                            {/* Email */}
                            <div className="group">
                                <label htmlFor="email" className="block text-sm font-semibold text-gray-700 dark:text-slate-200 mb-1.5">
                                    {t('Địa chỉ Email')}
                                </label>
                                <input
                                    id="email"
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="nguyenvana@example.com"
                                    autoComplete="email"
                                    disabled={isLoading}
                                    className="w-full h-12 px-4 rounded-xl border-2 border-gray-100 dark:border-slate-700/80 bg-gray-50 dark:bg-slate-800/70 text-gray-900 dark:text-slate-100 text-sm placeholder:text-gray-500 dark:placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-4 focus:ring-blue-50 dark:focus:ring-blue-500/20 outline-none transition-all disabled:opacity-50"
                                />
                            </div>

                            {/* Password */}
                            <div>
                                <div className="flex items-center justify-between mb-1.5">
                                    <label htmlFor="password" className="block text-sm font-semibold text-gray-700 dark:text-slate-200">
                                        {t('Mật khẩu')}
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => onNavigate('forgot-password')}
                                        className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
                                    >
                                        {t('Quên mật khẩu?')}
                                    </button>
                                </div>
                                <div className="relative">
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        placeholder={t('Nhập mật khẩu...')}
                                        autoComplete="current-password"
                                        disabled={isLoading}
                                        className="w-full h-12 px-4 pr-12 rounded-xl border-2 border-gray-100 dark:border-slate-700/80 bg-gray-50 dark:bg-slate-800/70 text-gray-900 dark:text-slate-100 text-sm placeholder:text-gray-500 dark:placeholder:text-slate-400 focus:border-blue-500 focus:bg-white dark:focus:bg-slate-900 focus:ring-4 focus:ring-blue-50 dark:focus:ring-blue-500/20 outline-none transition-all disabled:opacity-50"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-500 dark:text-slate-400 hover:text-gray-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                                        aria-label={showPassword ? t('Ẩn mật khẩu') : t('Hiện mật khẩu')}
                                    >
                                        {showPassword ? <EyeOff className="w-4.5 h-4.5" /> : <Eye className="w-4.5 h-4.5" />}
                                    </button>
                                </div>
                            </div>

                            {/* Remember me */}
                            <div className="flex items-center gap-2.5">
                                <input
                                    id="rememberMe"
                                    type="checkbox"
                                    checked={rememberMe}
                                    onChange={(e) => setRememberMe(e.target.checked)}
                                    disabled={isLoading}
                                    className="w-4 h-4 rounded-md border-gray-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 cursor-pointer accent-blue-600"
                                />
                                <label htmlFor="rememberMe" className="text-sm text-gray-600 dark:text-slate-300 cursor-pointer select-none">
                                    {t('Ghi nhớ đăng nhập trong 30 ngày')}
                                </label>
                            </div>

                            {/* Submit */}
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full h-12 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2 cursor-pointer"
                                style={{
                                    background: isLoading ? '#93c5fd' : '#2563eb',
                                    color: 'white',
                                    boxShadow: isLoading ? 'none' : '0 4px 15px rgba(37, 99, 235, 0.35)',
                                }}
                            >
                                {isLoading ? (
                                    <>
                                        <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4l3-3-3-3v4a8 8 0 00-8 8h4z"></path>
                                        </svg>
                                        {t('Đang đăng nhập...')}
                                    </>
                                ) : (
                                    <>
                                        <span>{t('Đăng nhập')}</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </>
                                )}
                            </button>
                        </form>

                        {/* Mobile Sign-up link */}
                        <p className="mt-5 text-center text-sm text-gray-500 dark:text-slate-400 sm:hidden">
                            {t('Chưa có tài khoản?')}{' '}
                            <button
                                type="button"
                                onClick={() => onNavigate('register')}
                                className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                            >
                                {t('Đăng ký ngay')}
                            </button>
                        </p>

                        {/* Trust Footer */}
                        <p className="mt-6 text-center text-sm text-gray-500 dark:text-slate-400 leading-relaxed">
                            {t('Bằng việc đăng nhập, bạn đồng ý với')}{' '}
                            <a href="#support" onClick={(e) => { e.preventDefault(); openLegal('terms'); }} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">{t('Điều khoản dịch vụ')}</a>
                            {' '}{t('và')}{' '}
                            <a href="#support" onClick={(e) => { e.preventDefault(); openLegal('privacy'); }} className="text-blue-600 dark:text-blue-400 font-semibold hover:underline">{t('Chính sách bảo mật')}</a>
                        </p>
                    </div>
                </div>
            </main>
        </div>
    );
}
