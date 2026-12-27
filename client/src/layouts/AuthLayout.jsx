import { Link } from 'react-router-dom';
import { Sun, Moon } from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';

export function AuthLayout({ title, subtitle, children }) {
  const { theme, toggleTheme } = useThemeStore();

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink dark:bg-canvas-dark dark:text-ink-dark">
      <header className="flex items-center justify-between px-6 py-5">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-600 font-semibold text-white">
            S
          </div>
          <span className="text-lg font-semibold tracking-tight">Study With Me</span>
        </Link>
        <button
          onClick={toggleTheme}
          aria-label="Toggle theme"
          className="rounded-xl border border-border p-2 text-ink-muted hover:bg-surface-muted dark:border-border-dark dark:text-ink-darkMuted dark:hover:bg-surface-darkMuted"
        >
          {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
        </button>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-10">
        <div className="card-base w-full max-w-md p-7 shadow-soft">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && (
              <p className="mt-1.5 text-sm text-ink-muted dark:text-ink-darkMuted">{subtitle}</p>
            )}
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
