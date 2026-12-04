import { Lock } from 'lucide-react';
import { useT } from '../../i18n';

interface BrandLoaderProps {
    /** Status label displayed next to the animated dots. Defaults to translated "Đang tải...". */
    label?: string;
    /** Renders a full-viewport centered loader when true; otherwise fits its parent container. */
    fullScreen?: boolean;
    className?: string;
}

/**
 * Branded SmartLocker loader with an orbiting dashed ring, central lock emblem,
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
            className={`flex flex-col items-center justify-center gap-4 select-none ${
                fullScreen ? 'min-h-screen bg-surface-bright px-6' : 'py-16 px-4'
            } ${className}`}
        >
            {/* Orbiting emblem */}
            <div className="relative w-20 h-20 flex items-center justify-center">
                {/* Soft radial glow */}
                <div
                    aria-hidden="true"
                    className="absolute inset-1 rounded-full bg-primary/10 blur-md animate-pulse motion-reduce:animate-none"
                />

                {/* Outer rotating dashed ring with orbital dot */}
                <svg
                    aria-hidden="true"
                    viewBox="0 0 80 80"
                    className="w-20 h-20 animate-[spin_5s_linear_infinite] motion-reduce:animate-none"
                >
                    <circle
                        cx="40"
                        cy="40"
                        r="35"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray="6 6"
                        className="text-primary/35"
                    />
                    <circle
                        cx="40"
                        cy="40"
                        r="29"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeDasharray="36 146"
                        strokeLinecap="round"
                        className="text-primary/70"
                    />
                    <circle cx="71" cy="40" r="3.5" className="fill-primary" />
                    <circle cx="9" cy="40" r="2" className="fill-primary/50" />
                </svg>

                {/* Inner rounded badge with SmartLocker Lock icon */}
                <div className="absolute w-11 h-11 rounded-2xl bg-primary/12 border border-primary/30 shadow-xs flex items-center justify-center backdrop-blur-xs">
                    <Lock className="w-5 h-5 text-primary" strokeWidth={2.2} />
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
