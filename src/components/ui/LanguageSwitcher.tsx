import { Globe } from 'lucide-react';
import { useLanguage } from '../../i18n';

/** Minimal single-button VI / EN language toggle for headers and auth bars. */
export default function LanguageSwitcher({ className = 'inline-flex' }: { className?: string }) {
    const { lang, setLang } = useLanguage();
    const nextLang = lang === 'VI' ? 'EN' : 'VI';
    const title = lang === 'VI' ? 'Switch to English' : 'Chuyển sang Tiếng Việt';

    return (
        <button
            type="button"
            lang={lang === 'VI' ? 'vi' : 'en'}
            aria-label={title}
            title={title}
            onClick={() => setLang(nextLang)}
            className={`h-8 px-2.5 items-center gap-1.5 rounded-lg text-xs font-semibold tracking-wide text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/80 transition-colors cursor-pointer ${className}`}
        >
            <Globe className="w-4 h-4 shrink-0" strokeWidth={1.8} />
            <span className="text-on-surface dark:text-slate-100">{lang}</span>
        </button>
    );
}
