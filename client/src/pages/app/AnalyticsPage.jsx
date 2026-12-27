import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3, Flame, Trophy, Award, CheckCircle2, Lock } from 'lucide-react';
import { api } from '../../services/api';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { EmptyState } from '../../components/ui/EmptyState';

export function AnalyticsPage() {
  const [range, setRange] = useState('7d');

  const overviewQuery = useQuery({
    queryKey: ['analytics', 'overview', range],
    queryFn: async () => (await api.get(`/analytics/overview?range=${range}`)).data.data,
  });

  const focusQuery = useQuery({
    queryKey: ['analytics', 'focus', range],
    queryFn: async () => (await api.get(`/analytics/focus?range=${range}`)).data.data.days,
  });

  const subjectsQuery = useQuery({
    queryKey: ['analytics', 'subjects', range],
    queryFn: async () => (await api.get(`/analytics/subjects?range=${range}`)).data.data.subjects,
  });

  const xpQuery = useQuery({
    queryKey: ['xp', 'summary'],
    queryFn: async () => (await api.get('/xp/summary')).data.data,
  });

  const achievementsQuery = useQuery({
    queryKey: ['achievements', 'me'],
    queryFn: async () => (await api.get('/achievements/me')).data.data.achievements,
  });

  const overview = overviewQuery.data;
  const days = focusQuery.data || [];
  const subjects = subjectsQuery.data || [];
  const xp = xpQuery.data;
  const achievements = achievementsQuery.data || [];
  const maxMin = Math.max(30, ...days.map((d) => d.minutes));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics & Achievements</h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            Real-time insights computed from your completed focus sessions.
          </p>
        </div>
        <div className="flex gap-1.5">
          {[
            { id: 'today', label: 'Today' },
            { id: '7d', label: '7 Days' },
            { id: '30d', label: '30 Days' },
            { id: '90d', label: '90 Days' },
          ].map((r) => (
            <button
              key={r.id}
              onClick={() => setRange(r.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
                range === r.id
                  ? 'bg-sage-600 text-white'
                  : 'bg-surface-muted text-ink-muted dark:bg-surface-darkMuted dark:text-ink-darkMuted'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Overview Metrics */}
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
              <span className="text-xs text-ink-muted dark:text-ink-darkMuted">Focused Hours</span>
              <p className="mt-2 text-2xl font-bold tabular-nums">{overview?.totalHours ?? 0} hrs</p>
            </Card>
            <Card>
              <span className="text-xs text-ink-muted dark:text-ink-darkMuted">
                Completed Sessions
              </span>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {overview?.totalSessions ?? 0}
              </p>
            </Card>
            <Card>
              <div className="flex items-center justify-between text-xs text-ink-muted dark:text-ink-darkMuted">
                <span>Current / Longest Streak</span>
                <Flame className="h-4 w-4 text-sage-600" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                {overview?.currentStreak ?? 0} / {overview?.longestStreak ?? 0} d
              </p>
            </Card>
            <Card>
              <div className="flex items-center justify-between text-xs text-ink-muted dark:text-ink-darkMuted">
                <span>Level & XP</span>
                <Trophy className="h-4 w-4 text-sage-600" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums">
                Lv.{xp?.level ?? 1} ({xp?.xp ?? 0} XP)
              </p>
            </Card>
          </>
        )}
      </div>

      {/* Daily Focus Chart & Subject Distribution */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <h2 className="mb-4 text-base font-semibold">Daily Focus Time</h2>
          {days.length === 0 ? (
            <EmptyState
              icon={BarChart3}
              title="No focus data in this range"
              description="Complete a focus session to see your daily study chart."
            />
          ) : (
            <div className="flex h-44 items-end gap-2 pt-4">
              {days.map((d) => (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1.5">
                  <span className="text-[10px] tabular-nums text-ink-muted">{d.minutes}m</span>
                  <div className="flex h-28 w-full items-end rounded-md bg-surface-muted p-1 dark:bg-surface-darkMuted">
                    <div
                      style={{ height: `${Math.max(5, Math.round((d.minutes / maxMin) * 100))}%` }}
                      className="w-full rounded bg-sage-600/85 dark:bg-sage-400/80"
                    />
                  </div>
                  <span className="text-[10px] text-ink-muted">{d.date.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-base font-semibold">Subject Distribution</h2>
          {subjects.length === 0 ? (
            <p className="text-sm text-ink-muted dark:text-ink-darkMuted">
              No subject-linked sessions in this period.
            </p>
          ) : (
            <div className="space-y-3">
              {subjects.map((s) => (
                <div key={s.name} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: s.color }}
                    />
                    <span>{s.name}</span>
                  </div>
                  <span className="font-medium tabular-nums">{s.minutes} min</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Achievement Gallery */}
      <Card>
        <div className="mb-4 flex items-center gap-2">
          <Award className="h-5 w-5 text-sage-600" />
          <h2 className="text-base font-semibold">Achievements</h2>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {achievements.map((a) => (
            <div
              key={a.code}
              className={`rounded-xl border p-4 ${
                a.unlocked
                  ? 'border-sage-300 bg-sage-50/70 dark:border-sage-700 dark:bg-sage-700/20'
                  : 'border-border opacity-70 dark:border-border-dark'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{a.title}</span>
                {a.unlocked ? (
                  <CheckCircle2 className="h-4 w-4 text-sage-600" />
                ) : (
                  <Lock className="h-4 w-4 text-ink-muted" />
                )}
              </div>
              <p className="mt-1 text-xs text-ink-muted dark:text-ink-darkMuted">{a.description}</p>
              <p className="mt-2 text-xs font-medium text-sage-600 dark:text-sage-300">
                +{a.xpReward} XP
              </p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
