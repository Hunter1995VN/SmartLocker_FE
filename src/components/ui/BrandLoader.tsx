import { useT } from '../../i18n';

interface BrandLoaderProps {
    /** Status label displayed next to the animated dots. Defaults to translated "Đang tải...". */
    label?: string;
    /** Renders a full-viewport centered loader when true; otherwise fits its parent container. */
    fullScreen?: boolean;
    className?: string;
}

/**
 * Branded SmartLocker loader with concentric geometric rings, central lock emblem,
 * and staggered loading dots. Designed for route Suspense fallbacks and full-page loads.
 */
export default function BrandLoader({
    label,
    fullScreen = false,
    className = '',
}: BrandLoaderProps) {
    const t = useT();
    const displayLabel = label ?? t('Đang tải...');

    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex flex-col items-center justify-center gap-3.5 select-none ${
                fullScreen ? 'min-h-screen bg-surface-bright px-6' : 'py-14 px-4'
            } ${className}`}
        >
            {/* Concentric emblem (strictly centered 80x80 viewBox) */}
            <div className="relative w-20 h-20 flex items-center justify-center shrink-0">
                {/* Subtle static dashed outer ring */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 80 80"
                    className="absolute inset-0 w-20 h-20 animate-[spin_14s_linear_infinite] motion-reduce:animate-none"
                >
                    <circle
                        cx="40"
                        cy="40"
                        r="36"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.25"
                        strokeDasharray="3 6"
                        className="text-primary/30"
                    />
                </svg>

                {/* Inner smooth orbital arc + aligned dot (exact r=30 -> cx=70, cy=40) */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 80 80"
                    className="absolute inset-0 w-20 h-20 animate-[spin_1.8s_linear_infinite] motion-reduce:animate-none"
                >
                    <circle
                        cx="40"
                        cy="40"
                        r="30"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.75"
                        strokeDasharray="52 136.5"
                        strokeLinecap="round"
                        className="text-primary/75"
                    />
                    <circle cx="70" cy="40" r="2.75" className="fill-primary" />
                </svg>

                {/* Central circular badge with SmartLocker brand logo */}
                <div className="relative w-11 h-11 rounded-2xl bg-white dark:bg-slate-900 border border-primary/20 flex items-center justify-center shadow-xs overflow-hidden p-0.5">
                    <img src="/logo-mark.svg?v=20261206" alt="SmartLocker" className="w-full h-full rounded-xl object-cover" />
                </div>
            </div>

            {/* Label + 4 staggered dots */}
            <div className="flex items-center gap-2 text-sm font-semibold text-on-surface">
                <span>{displayLabel}</span>
                <span aria-hidden="true" className="inline-flex items-center gap-1 pt-0.5">
                    {[0, 150, 300, 450].map((delay) => (
                        <span
                            key={delay}
                            className="w-1.5 h-1.5 rounded-full bg-primary/75 animate-pulse motion-reduce:animate-none"
                            style={{ animationDelay: `${delay}ms`, animationDuration: '1.2s' }}
                        />
                    ))}
                </span>
            </div>
        </div>
    );
}
