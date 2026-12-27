import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Clock,
  Users,
  BarChart3,
  Sun,
  Moon,
  Menu,
  X,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useThemeStore } from '../stores/themeStore';
import { Card } from '../components/ui/Card';

const features = [
  {
    icon: Clock,
    title: 'Precision Focus Timer',
    description: 'Pomodoro, custom timers, and stopwatch with tab-accurate timestamps.',
  },
  {
    icon: Users,
    title: 'Virtual Study Rooms',
    description: 'Join public rooms or create private spaces with synchronized timers and chat.',
  },
  {
    icon: BookOpen,
    title: 'Study Planner',
    description: 'Organize subjects, tasks, daily/weekly goals, and exam countdowns.',
  },
  {
    icon: BarChart3,
    title: 'Real Analytics',
    description: 'Track study streaks, subject distribution, and productivity trends.',
  },
];

const steps = [
  {
    step: '01',
    title: 'Set your study plan',
    description: 'Add your subjects, daily focus goal, and upcoming exam dates.',
  },
  {
    step: '02',
    title: 'Enter a focus session',
    description: 'Study solo with Pomodoro or join a live room with peers.',
  },
  {
    step: '03',
    title: 'Track your consistency',
    description: 'Review real session history, streaks, and subject-wise progress.',
  },
];

const illustrativeTestimonials = [
  {
    quote:
      'Having a quiet room with a shared timer keeps me accountable during late-night exam prep.',
    author: 'Aarav M.',
    role: 'Computer Science Student',
  },
  {
    quote:
      'The clean layout and sage-green palette feel calm—no clutter, just my tasks and timer.',
    author: 'Elena R.',
    role: 'Medical Student',
  },
  {
    quote:
      'Tracking hours per subject showed me exactly where my study time was actually going.',
    author: 'Marcus T.',
    role: 'Engineering Undergraduate',
  },
];

export function LandingPage() {
  const { theme, toggleTheme } = useThemeStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-canvas text-ink dark:bg-canvas-dark dark:text-ink-dark">
      {/* 1. Responsive Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-canvas/90 backdrop-blur-sm dark:border-border-dark/70 dark:bg-canvas-dark/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-600 font-semibold text-white">
              S
            </div>
            <span className="text-lg font-semibold tracking-tight">Study With Me</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-ink-muted dark:text-ink-darkMuted md:flex">
            <a href="#features" className="hover:text-ink dark:hover:text-ink-dark">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-ink dark:hover:text-ink-dark">
              How It Works
            </a>
            <a href="#previews" className="hover:text-ink dark:hover:text-ink-dark">
              Previews
            </a>
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-border p-2 text-ink-muted hover:bg-surface-muted dark:border-border-dark dark:text-ink-darkMuted dark:hover:bg-surface-darkMuted"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <Link to="/login" className="btn-secondary">
              Sign in
            </Link>
            <Link to="/register" className="btn-primary">
              Start Studying
            </Link>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-border p-2 text-ink-muted dark:border-border-dark dark:text-ink-darkMuted"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="rounded-xl border border-border p-2 text-ink-muted dark:border-border-dark dark:text-ink-darkMuted"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-border bg-surface px-6 py-4 dark:border-border-dark dark:bg-surface-dark md:hidden">
            <div className="flex flex-col gap-3 text-sm">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-ink-muted dark:text-ink-darkMuted"
              >
                Features
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-ink-muted dark:text-ink-darkMuted"
              >
                How It Works
              </a>
              <a
                href="#previews"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 text-ink-muted dark:text-ink-darkMuted"
              >
                Previews
              </a>
              <div className="mt-2 flex flex-col gap-2">
                <Link to="/login" className="btn-secondary w-full">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary w-full">
                  Start Studying
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* 2, 3, 4. Hero Section */}
        <section className="pb-16 pt-16 text-center sm:pt-24">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sage-50 px-3.5 py-1 text-xs font-medium text-sage-700 dark:bg-sage-700/20 dark:text-sage-300">
            <Sparkles className="h-3.5 w-3.5" />
            Focus Together. Grow Together.
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            A calm, distraction-free space to do your best studying.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-base text-ink-muted dark:text-ink-darkMuted sm:text-lg">
            Plan your subjects, stay accountable in live virtual study rooms, and build lasting
            study streaks with real-time analytics—designed for students who value deep focus.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link to="/register" className="btn-primary px-6 py-3 text-base">
              Start Studying
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/app/rooms" className="btn-secondary px-6 py-3 text-base">
              Explore Rooms
            </Link>
          </div>
        </section>

        {/* 5. Feature Showcase */}
        <section id="features" className="py-16">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Everything you need for consistent study
            </h2>
            <p className="mt-2 text-sm text-ink-muted dark:text-ink-darkMuted">
              Built to remove friction between sitting down and getting into flow.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((item) => (
              <Card key={item.title} className="flex flex-col gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-50 text-sage-600 dark:bg-sage-700/20 dark:text-sage-300">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p className="text-sm text-ink-muted dark:text-ink-darkMuted">{item.description}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* 6. How It Works */}
        <section id="how-it-works" className="border-t border-border py-16 dark:border-border-dark">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">How It Works</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <Card key={s.step}>
                <span className="text-xs font-semibold tracking-wider text-sage-600 dark:text-sage-300">
                  STEP {s.step}
                </span>
                <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm text-ink-muted dark:text-ink-darkMuted">
                  {s.description}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* 7, 8, 9. Visual Previews */}
        <section id="previews" className="border-t border-border py-16 dark:border-border-dark">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Designed for calm focus
            </h2>
            <p className="mt-2 text-sm text-ink-muted dark:text-ink-darkMuted">
              Visual previews of the Study With Me workspace.
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="flex flex-col justify-between">
              <div>
                <span className="text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                  Focus Timer Preview
                </span>
                <div className="mt-4 rounded-xl bg-surface-muted p-6 text-center dark:bg-surface-darkMuted">
                  <p className="text-xs font-medium uppercase tracking-wider text-sage-600 dark:text-sage-300">
                    Pomodoro • Organic Chemistry
                  </p>
                  <p className="mt-2 text-4xl font-bold tabular-nums tracking-tight">25:00</p>
                  <div className="mt-4 flex justify-center gap-2">
                    <span className="rounded-lg bg-sage-600 px-3 py-1.5 text-xs font-medium text-white">
                      Start Focus
                    </span>
                    <span className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium dark:border-border-dark">
                      5m Break
                    </span>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-ink-muted dark:text-ink-darkMuted">
                Timestamp-accurate across inactive browser tabs.
              </p>
            </Card>

            <Card className="flex flex-col justify-between">
              <div>
                <span className="text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                  Virtual Study Room Preview
                </span>
                <div className="mt-4 space-y-3 rounded-xl bg-surface-muted p-4 dark:bg-surface-darkMuted">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">Quiet Library #04</span>
                    <span className="rounded-full bg-sage-100 px-2 py-0.5 text-xs font-medium text-sage-700 dark:bg-sage-700/30 dark:text-sage-200">
                      12 studying
                    </span>
                  </div>
                  <div className="space-y-1.5 text-xs text-ink-muted dark:text-ink-darkMuted">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-sage-600" />
                      <span>Maya — Linear Algebra (42m)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-sage-600" />
                      <span>Liam — Essay Draft (18m)</span>
                    </div>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-ink-muted dark:text-ink-darkMuted">
                Server-synchronized room timer and moderated chat.
              </p>
            </Card>

            <Card className="flex flex-col justify-between">
              <div>
                <span className="text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                  Productivity Analytics Preview
                </span>
                <div className="mt-4 rounded-xl bg-surface-muted p-4 dark:bg-surface-darkMuted">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs text-ink-muted dark:text-ink-darkMuted">
                      Weekly Focus
                    </span>
                    <span className="text-sm font-semibold text-sage-600 dark:text-sage-300">
                      18.5 hrs
                    </span>
                  </div>
                  <div className="mt-4 flex h-20 items-end gap-2">
                    {[40, 65, 50, 85, 70, 90, 60].map((h, i) => (
                      <div
                        key={i}
                        style={{ height: `${h}%` }}
                        className="flex-1 rounded-t-md bg-sage-500/80 dark:bg-sage-400/70"
                      />
                    ))}
                  </div>
                </div>
              </div>
              <p className="mt-4 text-xs text-ink-muted dark:text-ink-darkMuted">
                Every chart is computed from your persisted MongoDB sessions.
              </p>
            </Card>
          </div>
        </section>

        {/* 10. Illustrative Testimonials */}
        <section className="border-t border-border py-16 dark:border-border-dark">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Built for focused students
            </h2>
            <p className="mt-2 text-xs text-ink-muted dark:text-ink-darkMuted">
              Illustrative examples of student workflows (placeholder until live user reviews).
            </p>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {illustrativeTestimonials.map((t) => (
              <Card key={t.author} className="flex flex-col justify-between gap-4">
                <p className="text-sm leading-relaxed text-ink-muted dark:text-ink-darkMuted">
                  “{t.quote}”
                </p>
                <div>
                  <p className="text-sm font-semibold">{t.author}</p>
                  <p className="text-xs text-ink-muted dark:text-ink-darkMuted">{t.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* 11. Final CTA */}
        <section className="my-12 rounded-2xl border border-border bg-surface p-10 text-center shadow-card dark:border-border-dark dark:bg-surface-dark">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to build a calmer study routine?
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-ink-muted dark:text-ink-darkMuted">
            Create your free account and start your first focus session in seconds.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn-primary px-6 py-3">
              Start Studying
            </Link>
            <Link to="/app/rooms" className="btn-secondary px-6 py-3">
              Explore Rooms
            </Link>
          </div>
        </section>
      </main>

      {/* 12. Footer */}
      <footer className="border-t border-border py-8 text-center text-xs text-ink-muted dark:border-border-dark dark:text-ink-darkMuted">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 sm:flex-row">
          <span>© {new Date().getFullYear()} Study With Me — Focus Together. Grow Together.</span>
          <div className="flex gap-5">
            <Link to="/login" className="hover:text-ink dark:hover:text-ink-dark">
              Sign in
            </Link>
            <Link to="/register" className="hover:text-ink dark:hover:text-ink-dark">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
