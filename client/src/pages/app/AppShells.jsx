import { LayoutDashboard, Clock, Users, CalendarDays, BarChart3, Settings } from 'lucide-react';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';

function PageShell({ icon, title, phase, description }) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">{description}</p>
      </div>
      <Card>
        <EmptyState
          icon={icon}
          title={`${title} — Coming in ${phase}`}
          description="This is a Phase 1 layout shell. Real database-backed functionality will be implemented in the scheduled phase."
        />
      </Card>
    </div>
  );
}

export function DashboardPage() {
  return (
    <PageShell
      icon={LayoutDashboard}
      title="Dashboard"
      phase="Phase 2"
      description="Your daily study summary, streaks, and quick-start timer."
    />
  );
}

export function FocusPage() {
  return (
    <PageShell
      icon={Clock}
      title="Focus Timer"
      phase="Phase 3"
      description="Pomodoro, custom timers, stopwatch, and focus mode."
    />
  );
}

export function StudyRoomsPage() {
  return (
    <PageShell
      icon={Users}
      title="Virtual Study Rooms"
      phase="Phase 4"
      description="Public and private study rooms with synchronized timers and chat."
    />
  );
}

export function PlannerPage() {
  return (
    <PageShell
      icon={CalendarDays}
      title="Study Planner"
      phase="Phase 3"
      description="Manage subjects, tasks, due dates, and exam countdowns."
    />
  );
}

export function AnalyticsPage() {
  return (
    <PageShell
      icon={BarChart3}
      title="Analytics"
      phase="Phase 5"
      description="Daily, weekly, and monthly productivity insights."
    />
  );
}

export function SettingsPage() {
  return (
    <PageShell
      icon={Settings}
      title="Settings"
      phase="Phase 2 & 6"
      description="Profile, account security, ambience, and theme preferences."
    />
  );
}
