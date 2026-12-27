import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { motion, animate } from 'framer-motion';
import { Clock, CheckCircle2, Flame, Target, CalendarDays, Users, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { useAuthStore } from '../../stores/authStore';
import { useToastStore } from '../../stores/toastStore';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { FormField, Input } from '../../components/ui/FormField';

function AnimatedNumber({ value, decimals = 0 }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const controls = animate(0, Number(value) || 0, {
      duration: 0.7,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [value]);
  return <>{decimals > 0 ? display.toFixed(decimals) : Math.round(display)}</>;
}

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const addToast = useToastStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [targetMinutes, setTargetMinutes] = useState('120');

  const overviewQuery = useQuery({
    queryKey: ['dashboard', 'overview'],
    queryFn: async () => (await api.get('/dashboard/overview')).data.data,
  });

  const weeklyQuery = useQuery({
    queryKey: ['dashboard', 'weekly'],
    queryFn: async () => (await api.get('/dashboard/weekly')).data.data,
  });

  const activityQuery = useQuery({
    queryKey: ['dashboard', 'recent-activity'],
    queryFn: async () => (await api.get('/dashboard/recent-activity')).data.data,
  });

  const updateGoalMutation = useMutation({
    mutationFn: async (minutes) => {
      const goalId = overviewQuery.data?.dailyGoal?.id;
      if (goalId) {
        return api.patch(`/goals/${goalId}`, { dailyTargetMinutes: Number(minutes) });
      }
      return api.post('/goals', { dailyTargetMinutes: Number(minutes) });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'overview'] });
      setGoalModalOpen(false);
      addToast({ type: 'success', title: 'Daily study goal updated' });
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Could not update goal',
        description: err.response?.data?.message || 'Please check your input',
      });
    },
  });

  const overview = overviewQuery.data;
  const days = weeklyQuery.data?.days || [];
  const activities = activityQuery.data?.activities || [];
  const maxMinutes = Math.max(60, ...days.map((d) => d.minutes));

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-6xl space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Welcome back,{' '}
            {(user?.fullName?.split(' ')[0] || 'Student').replace(/^./, (c) => c.toUpperCase())}
          </h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">{todayLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/app/focus" className="btn-primary">
            <Clock className="h-4 w-4" />
            Start focusing
          </Link>
          <Button
            variant="secondary"
            onClick={() => {
              setTargetMinutes(String(overview?.dailyGoal?.dailyTargetMinutes || 120));
              setGoalModalOpen(true);
            }}
          >
            <Target className="h-4 w-4" />
            Update goal
          </Button>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {overviewQuery.isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-4 w-24" />
              <Skeleton className="mt-3 h-8 w-16" />
            </Card>
          ))
        ) : (
          <>
            <Card>
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                <span>Today&apos;s Study</span>
                <Clock className="h-4 w-4 text-sage-600" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                <AnimatedNumber value={overview?.todayHours ?? 0} decimals={1} /> hrs
              </p>
              <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
                {overview?.todayMinutes ?? 0} minutes logged today
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                <span>Completed Sessions</span>
                <CheckCircle2 className="h-4 w-4 text-sage-600" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                <AnimatedNumber value={overview?.completedSessions ?? 0} />
              </p>
              <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
                All-time focus sessions
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                <span>Current Streak</span>
                <Flame className="h-4 w-4 text-sage-600" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                <AnimatedNumber value={overview?.currentStreak ?? 0} /> days
              </p>
              <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
                Consecutive UTC study days
              </p>
            </Card>

            <Card className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                  <Target className="h-4 w-4 text-sage-600" />
                  <span>Daily Goal</span>
                </div>
                <p className="mt-2 text-2xl font-bold tabular-nums">
                  <AnimatedNumber value={overview?.dailyGoal?.progressPercent ?? 0} />%
                </p>
              </div>
              <svg className="h-14 w-14 -rotate-90" viewBox="0 0 48 48">
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-surface-muted dark:text-surface-darkMuted"
                />
                <motion.circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={125.66}
                  initial={{ strokeDashoffset: 125.66 }}
                  animate={{
                    strokeDashoffset:
                      125.66 * (1 - (overview?.dailyGoal?.progressPercent ?? 0) / 100),
                  }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  className="text-sage-600 dark:text-sage-400"
                />
              </svg>
            </Card>
          </>
        )}
      </div>

      {/* Weekly Chart & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Weekly Study Hours</h2>
            <span className="text-xs text-ink-muted dark:text-ink-darkMuted">Last 7 days (UTC)</span>
          </div>
          {weeklyQuery.isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : (
            <div className="flex h-44 items-end gap-3 pt-4">
              {days.map((d) => {
                const heightPct = Math.round((d.minutes / maxMinutes) * 100);
                return (
                  <div key={d.date} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[11px] tabular-nums text-ink-muted dark:text-ink-darkMuted">
                      {d.hours}h
                    </span>
                    <div className="flex h-28 w-full items-end rounded-lg bg-surface-muted p-1 dark:bg-surface-darkMuted">
                      <motion.div
                        initial={{ height: '0%' }}
                        animate={{ height: `${Math.max(4, heightPct)}%` }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full rounded-md bg-sage-600/85 dark:bg-sage-400/80"
                      />
                    </div>
                    <span className="text-xs font-medium text-ink-muted dark:text-ink-darkMuted">
                      {d.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="flex flex-col justify-between">
          <div>
            <h2 className="text-base font-semibold">Quick Actions</h2>
            <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">
              Jump right into your study workflow.
            </p>
            <div className="mt-4 space-y-2.5">
              <Link
                to="/app/focus"
                className="flex items-center justify-between rounded-xl border border-border p-3 text-sm font-medium hover:bg-surface-muted dark:border-border-dark dark:hover:bg-surface-darkMuted"
              >
                <span className="flex items-center gap-2.5">
                  <Clock className="h-4 w-4 text-sage-600" />
                  Focus Timer
                </span>
                <ArrowRight className="h-4 w-4 text-ink-muted" />
              </Link>
              <Link
                to="/app/planner"
                className="flex items-center justify-between rounded-xl border border-border p-3 text-sm font-medium hover:bg-surface-muted dark:border-border-dark dark:hover:bg-surface-darkMuted"
              >
                <span className="flex items-center gap-2.5">
                  <CalendarDays className="h-4 w-4 text-sage-600" />
                  Open Planner
                </span>
                <ArrowRight className="h-4 w-4 text-ink-muted" />
              </Link>
              <Link
                to="/app/rooms"
                className="flex items-center justify-between rounded-xl border border-border p-3 text-sm font-medium hover:bg-surface-muted dark:border-border-dark dark:hover:bg-surface-darkMuted"
              >
                <span className="flex items-center gap-2.5">
                  <Users className="h-4 w-4 text-sage-600" />
                  Explore Study Rooms
                </span>
                <ArrowRight className="h-4 w-4 text-ink-muted" />
              </Link>
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Activity */}
      <Card>
        <h2 className="mb-4 text-base font-semibold">Recent Study Activity</h2>
        {activityQuery.isLoading ? (
          <Skeleton className="h-24 w-full" />
        ) : activities.length === 0 ? (
          <EmptyState
            icon={Clock}
            title="Your study journey starts here"
            description="Complete your first focus session to see your real study history and streaks here."
            action={
              <Link to="/app/focus" className="btn-primary">
                Start first session
              </Link>
            }
          />
        ) : (
          <div className="divide-y divide-border dark:divide-border-dark">
            {activities.map((a) => (
              <div key={a.id} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium capitalize">{a.sessionType} session</p>
                  <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
                    {new Date(a.startTime).toLocaleString()}
                  </p>
                </div>
                <span className="rounded-full bg-sage-50 px-2.5 py-1 text-xs font-medium text-sage-700 dark:bg-sage-700/20 dark:text-sage-200">
                  {a.durationMinutes} min
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={goalModalOpen} onClose={() => setGoalModalOpen(false)} title="Update Daily Goal">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateGoalMutation.mutate(targetMinutes);
          }}
          className="space-y-4"
        >
          <FormField label="Daily target (minutes)" htmlFor="goal-minutes">
            <Input
              id="goal-minutes"
              type="number"
              min={5}
              max={960}
              value={targetMinutes}
              onChange={(e) => setTargetMinutes(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setGoalModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateGoalMutation.isPending}>
              {updateGoalMutation.isPending ? 'Saving...' : 'Save goal'}
            </Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
}
