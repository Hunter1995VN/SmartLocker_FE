import { openLegal, openSupport } from '../../utils/contact';
import { useT } from '../../i18n';

interface CustomerFooterProps {
    onNavigate?: (page: string, data?: any) => void;
    className?: string;
}

/**
 * Shared minimal footer for all authenticated/booking Traveler pages.
 * Uses semantic surface/border tokens for seamless Light and Dark theme consistency.
 */
export default function CustomerFooter({ onNavigate, className = 'mt-12' }: CustomerFooterProps) {
    const t = useT();

    return (
        <footer className={`w-full bg-surface-container-lowest border-t border-outline-soft ${className}`}>
            <div className="w-full max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4 text-center md:text-left">
                <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3">
                    <div className="inline-flex items-center gap-2">
                        <img src="/logo-mark.svg?v=20261206" alt="SmartLocker" className="w-5 h-5 rounded-md object-cover shrink-0" />
                        <span className="text-sm font-bold text-primary tracking-tight">SmartLocker</span>
                    </div>
                    <span className="hidden sm:inline text-outline-variant" aria-hidden="true">•</span>
                    <p className="text-xs sm:text-sm text-on-surface-variant">
                        © {new Date().getFullYear()} {t('SmartLocker. Bản quyền thuộc về SmartLocker.')}
                    </p>
                </div>

                <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-on-surface-variant">
                    {onNavigate && (
                        <a
                            href="/?view=reviews"
                            onClick={(e) => {
                                e.preventDefault();
                                onNavigate('home', { reviewLanding: true });
                            }}
                            className="link-target hover:text-primary transition-colors"
                        >
                            {t('Đánh giá khách hàng')}
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => openLegal('privacy')}
                        className="link-target hover:text-primary transition-colors cursor-pointer"
                    >
                        {t('Chính sách bảo mật')}
                    </button>
                    <button
                        type="button"
                        onClick={() => openLegal('terms')}
                        className="link-target hover:text-primary transition-colors cursor-pointer"
                    >
                        {t('Điều khoản dịch vụ')}
                    </button>
                    <button
                        type="button"
                        onClick={openSupport}
                        className="link-target hover:text-primary transition-colors cursor-pointer"
                    >
                        {t('Hỗ trợ')}
                    </button>
                    <span className="hidden lg:inline text-outline-variant" aria-hidden="true">•</span>
                    <span className="hidden lg:inline font-semibold text-primary">Hotline: 1900 1234</span>
                </nav>
            </div>
        </footer>
    );
}
