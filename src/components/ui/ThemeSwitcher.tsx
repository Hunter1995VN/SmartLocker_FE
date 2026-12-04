import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useT } from '../../i18n';

interface ThemeSwitcherProps {
  className?: string;
}

/** Minimal single-button Light / Dark theme toggle for headers and auth bars. */
export default function ThemeSwitcher({ className = 'inline-flex' }: ThemeSwitcherProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const t = useT();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      aria-pressed={isDark}
      aria-label={isDark ? t('Chế độ sáng') : t('Chế độ tối')}
      title={isDark ? t('Chế độ sáng') : t('Chế độ tối')}
      className={`h-8 w-8 items-center justify-center rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800/80 transition-colors cursor-pointer ${className}`}
    >
      {isDark ? (
        <Sun className="w-[17px] h-[17px] text-amber-400" strokeWidth={2} />
      ) : (
        <Moon className="w-[17px] h-[17px]" strokeWidth={1.9} />
      )}
    </button>
  );
}
