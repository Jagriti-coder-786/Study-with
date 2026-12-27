import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LandingPage } from '../pages/LandingPage';
import { LoginPage } from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import { DashboardPage } from '../pages/app/DashboardPage';
import { FocusPage } from '../pages/app/FocusPage';
import { PlannerPage } from '../pages/app/PlannerPage';
import { AnalyticsPage } from '../pages/app/AnalyticsPage';
import { SocialPage } from '../pages/app/SocialPage';
import { StudyRoomsPage } from '../pages/app/StudyRoomsPage';
import { api } from '../services/api';

vi.mock('../services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

function renderWithProviders(ui) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Frontend Vitest Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: {} } });
  });

  it('renders LandingPage with tagline and CTAs', () => {
    renderWithProviders(<LandingPage />);
    expect(screen.getAllByText(/Focus Together\. Grow Together\./i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Start Studying/i).length).toBeGreaterThan(0);
  });

  it('validates LoginPage email and password', () => {
    renderWithProviders(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Sign in/i }));
    expect(screen.getByText(/Email is required/i)).toBeInTheDocument();
    expect(screen.getByText(/Password is required/i)).toBeInTheDocument();
  });

  it('validates RegisterPage fields', () => {
    renderWithProviders(<RegisterPage />);
    fireEvent.click(screen.getByRole('button', { name: /Create account/i }));
    expect(screen.getByText(/Full name must be at least 2 characters/i)).toBeInTheDocument();
  });

  it('renders DashboardPage zero-state when no sessions exist', async () => {
    api.get.mockImplementation((url) => {
      if (url.includes('/dashboard/overview')) {
        return Promise.resolve({
          data: {
            data: {
              todayHours: 0,
              todayMinutes: 0,
              completedSessions: 0,
              currentStreak: 0,
              dailyGoal: { dailyTargetMinutes: 120, progressPercent: 0 },
            },
          },
        });
      }
      if (url.includes('/dashboard/weekly')) {
        return Promise.resolve({ data: { data: { days: [] } } });
      }
      return Promise.resolve({ data: { data: { activities: [] } } });
    });

    renderWithProviders(<DashboardPage />);
    expect(await screen.findByText(/Your study journey starts here/i)).toBeInTheDocument();
  });

  it('renders FocusPage, PlannerPage, StudyRoomsPage, AnalyticsPage, and SocialPage', () => {
    const r1 = renderWithProviders(<FocusPage />);
    expect(screen.getByRole('heading', { name: /Focus Timer/i })).toBeInTheDocument();
    r1.unmount();

    const r2 = renderWithProviders(<PlannerPage />);
    expect(screen.getByRole('heading', { name: /Study Planner/i })).toBeInTheDocument();
    r2.unmount();

    const r3 = renderWithProviders(<StudyRoomsPage />);
    expect(screen.getByRole('heading', { name: /Virtual Study Rooms/i })).toBeInTheDocument();
    r3.unmount();

    const r4 = renderWithProviders(<AnalyticsPage />);
    expect(screen.getByRole('heading', { name: /Analytics & Achievements/i })).toBeInTheDocument();
    r4.unmount();

    renderWithProviders(<SocialPage />);
    expect(screen.getByRole('heading', { name: /Community & Notifications/i })).toBeInTheDocument();
  });
});
