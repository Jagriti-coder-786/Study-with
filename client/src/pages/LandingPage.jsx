import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  Flame,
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

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] },
  }),
};

export function LandingPage() {
  const { theme, toggleTheme } = useThemeStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-canvas text-ink dark:bg-canvas-dark dark:text-ink-dark">
      {/* Subtle Animated Ambient Background Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[560px] overflow-hidden"
      >
        <motion.div
          animate={{ y: [0, -14, 0], opacity: [0.85, 1, 0.85] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="mx-auto h-full max-w-5xl bg-[radial-gradient(ellipse_at_top,rgba(83,130,98,0.18),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(116,161,129,0.16),transparent_65%)]"
        />
      </div>

      {/* 1. Responsive Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-canvas/85 backdrop-blur-md dark:border-border-dark/70 dark:bg-canvas-dark/85">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sage-600 font-semibold text-white shadow-soft">
              R
            </div>
            <span className="font-['Cormorant_Garamond',serif] text-2xl font-medium tracking-[0.08em]">
              rienvastudy
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm text-ink-muted dark:text-ink-darkMuted md:flex">
            {[
              { href: '#features', label: 'Features' },
              { href: '#how-it-works', label: 'How It Works' },
              { href: '#previews', label: 'Previews' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="relative py-1 transition-colors hover:text-ink dark:hover:text-ink-dark after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:bg-sage-500 after:transition-all after:duration-200 hover:after:w-full"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="hidden items-center gap-3 md:flex">
            <button
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-xl border border-border p-2 text-ink-muted transition-colors hover:bg-surface-muted dark:border-border-dark dark:text-ink-darkMuted dark:hover:bg-surface-darkMuted"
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
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1 text-ink-muted dark:text-ink-darkMuted">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1 text-ink-muted dark:text-ink-darkMuted">
                How It Works
              </a>
              <a href="#previews" onClick={() => setMobileMenuOpen(false)} className="py-1 text-ink-muted dark:text-ink-darkMuted">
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

      <main className="relative z-10 mx-auto max-w-6xl px-6">
        {/* Hero Section with Staggered Framer Motion */}
        <section className="pb-16 pt-16 text-center sm:pt-24">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={0}>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sage-200 bg-sage-50/90 px-4 py-1.5 text-xs font-medium text-sage-700 shadow-card dark:border-sage-700/40 dark:bg-sage-700/20 dark:text-sage-300">
              <Sparkles className="h-3.5 w-3.5" />
              Focus Together. Grow Together.
            </span>
          </motion.div>

          <motion.h1
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={1}
            className="mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl"
          >
            A calm, distraction-free space to do your best studying.
          </motion.h1>

          <motion.p
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={2}
            className="mx-auto mt-5 max-w-2xl text-base text-ink-muted dark:text-ink-darkMuted sm:text-lg"
          >
            Plan your subjects, stay accountable in live virtual study rooms, and build lasting
            study streaks with real-time analytics—designed for students who value deep focus.
          </motion.p>

          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            custom={3}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link to="/register" className="btn-primary px-6 py-3 text-base shadow-soft">
                Start Studying
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Link to="/app/rooms" className="btn-secondary px-6 py-3 text-base">
                Explore Rooms
              </Link>
            </motion.div>
          </motion.div>

          {/* Interactive Workspace Preview */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.35 }}
            className="mx-auto mt-14 max-w-4xl rounded-2xl border border-border bg-surface/90 p-5 text-left shadow-soft dark:border-border-dark dark:bg-surface-dark/90 sm:p-6"
          >
            <div className="flex items-center justify-between border-b border-border pb-3 dark:border-border-dark">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-sage-500" />
                <span className="text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                  Workspace Preview • Live Study Session
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-sage-50 px-2.5 py-0.5 text-xs font-medium text-sage-700 dark:bg-sage-700/20 dark:text-sage-300">
                <Flame className="h-3 w-3" /> 7-day streak
              </span>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl bg-surface-muted p-4 dark:bg-surface-darkMuted">
                <p className="text-xs text-ink-muted dark:text-ink-darkMuted">Focus Timer</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">25:00</p>
                <p className="mt-1 text-xs text-sage-600 dark:text-sage-300">Pomodoro • Active</p>
              </div>
              <div className="rounded-xl bg-surface-muted p-4 dark:bg-surface-darkMuted">
                <p className="text-xs text-ink-muted dark:text-ink-darkMuted">Quiet Library #04</p>
                <p className="mt-1 text-sm font-semibold">12 students focusing</p>
                <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">Synchronized room timer</p>
              </div>
              <div className="rounded-xl bg-surface-muted p-4 dark:bg-surface-darkMuted">
                <p className="text-xs text-ink-muted dark:text-ink-darkMuted">Weekly Focus</p>
                <p className="mt-1 text-3xl font-bold tabular-nums">18.5h</p>
                <p className="mt-1 text-xs text-sage-600 dark:text-sage-300">Real MongoDB analytics</p>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Feature Showcase */}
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
            {features.map((item, idx) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.07 }}
                whileHover={{ y: -3 }}
              >
                <Card className="flex h-full flex-col gap-3 transition-shadow hover:shadow-soft">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sage-50 text-sage-600 dark:bg-sage-700/20 dark:text-sage-300">
                    <item.icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold">{item.title}</h3>
                  <p className="text-sm text-ink-muted dark:text-ink-darkMuted">{item.description}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="border-t border-border py-16 dark:border-border-dark">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">How It Works</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {steps.map((s, idx) => (
              <motion.div
                key={s.step}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
              >
                <Card className="h-full">
                  <span className="text-xs font-semibold tracking-wider text-sage-600 dark:text-sage-300">
                    STEP {s.step}
                  </span>
                  <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
                  <p className="mt-2 text-sm text-ink-muted dark:text-ink-darkMuted">{s.description}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Previews */}
        <section id="previews" className="border-t border-border py-16 dark:border-border-dark">
          <div className="mb-10 text-center">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Designed for calm focus</h2>
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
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
                    <span>Ruhi — Organic Chemistry (42m)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-sage-600" />
                    <span>Liam — Essay Draft (18m)</span>
                  </div>
                </div>
              </div>
            </Card>
            <Card>
              <span className="text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                Weekly Productivity Preview
              </span>
              <div className="mt-4 rounded-xl bg-surface-muted p-4 dark:bg-surface-darkMuted">
                <div className="flex h-20 items-end gap-2">
                  {[40, 65, 50, 85, 70, 90, 60].map((h, i) => (
                    <div
                      key={i}
                      style={{ height: `${h}%` }}
                      className="flex-1 rounded-t-md bg-sage-500/80 dark:bg-sage-400/70"
                    />
                  ))}
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* Final CTA */}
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
