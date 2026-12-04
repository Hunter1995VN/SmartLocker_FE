import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useT } from '../../i18n';

interface ThemeSwitcherProps {
  className?: string;
}

/** Segmented Light / Dark mode toggle matching LanguageSwitcher aesthetics. */
export default function ThemeSwitcher({ className = 'inline-flex' }: ThemeSwitcherProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useT();

  return (
    <div
      role="group"
      aria-label={t('Chuyển giao diện sáng / tối')}
      className={`items-center rounded-xl border border-outline-soft bg-white dark:bg-slate-800/90 dark:border-slate-700 p-0.5 ${className}`}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-pressed={resolvedTheme === 'light'}
        aria-label={t('Chế độ sáng')}
        title={t('Chế độ sáng')}
        className={`h-7 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
          resolvedTheme === 'light'
            ? 'bg-amber-50 text-amber-600 shadow-xs'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
        }`}
      >
        <Sun className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-pressed={resolvedTheme === 'dark'}
        aria-label={t('Chế độ tối')}
        title={t('Chế độ tối')}
        className={`h-7 w-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
          resolvedTheme === 'dark'
            ? 'bg-primary-container text-white shadow-xs'
            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100'
        }`}
      >
        <Moon className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
