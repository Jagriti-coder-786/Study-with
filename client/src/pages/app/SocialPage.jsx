import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Users, Trophy, Bell, UserPlus, Check, X } from 'lucide-react';
import { api } from '../../services/api';
import { useToastStore } from '../../stores/toastStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormField';
import { EmptyState } from '../../components/ui/EmptyState';

export function SocialPage() {
  const addToast = useToastStore((s) => s.addToast);
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');

  const friendsQuery = useQuery({
    queryKey: ['friends'],
    queryFn: async () => (await api.get('/friends')).data.data.friends,
  });

  const requestsQuery = useQuery({
    queryKey: ['friends', 'requests'],
    queryFn: async () => (await api.get('/friends/requests')).data.data,
  });

  const searchQuery = useQuery({
    queryKey: ['friends', 'search', search],
    enabled: search.trim().length >= 2,
    queryFn: async () =>
      (await api.get(`/friends/search?q=${encodeURIComponent(search.trim())}`)).data.data.users,
  });

  const leaderboardQuery = useQuery({
    queryKey: ['leaderboard'],
    queryFn: async () => (await api.get('/leaderboard?category=weekly_focus')).data.data.entries,
  });

  const notificationsQuery = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data,
  });

  const sendReqMutation = useMutation({
    mutationFn: async (recipientId) => api.post('/friends/requests', { recipientId }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends', 'requests'] });
      addToast({ type: 'success', title: 'Friend request sent' });
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Request failed',
        description: err.response?.data?.message,
      });
    },
  });

  const respondMutation = useMutation({
    mutationFn: async ({ id, action }) => api.patch(`/friends/requests/${id}/${action}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['friends'] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => api.patch('/notifications/read-all'),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  });

  const friends = friendsQuery.data || [];
  const incoming = requestsQuery.data?.incoming || [];
  const leaderboard = leaderboardQuery.data || [];
  const notifications = notificationsQuery.data?.notifications || [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Community & Notifications</h1>
        <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
          Connect with study friends, view the opt-in leaderboard, and manage notifications.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Find Friends & Requests */}
        <Card className="space-y-4">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Users className="h-4 w-4 text-sage-600" />
            Friends ({friends.length})
          </h2>

          <Input
            placeholder="Search students by username or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          {(searchQuery.data || []).length > 0 && (
            <div className="space-y-2 rounded-xl border border-border p-3 dark:border-border-dark">
              {searchQuery.data.map((u) => (
                <div key={u.id} className="flex items-center justify-between text-sm">
                  <span>
                    {u.fullName} (@{u.username})
                  </span>
                  <Button
                    variant="secondary"
                    className="px-2.5 py-1 text-xs"
                    onClick={() => sendReqMutation.mutate(u.id)}
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Add
                  </Button>
                </div>
              ))}
            </div>
          )}

          {incoming.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase text-ink-muted">Incoming Requests</p>
              {incoming.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-sm">
                  <span>{r.user.fullName}</span>
                  <div className="flex gap-1.5">
                    <Button
                      className="px-2.5 py-1 text-xs"
                      onClick={() => respondMutation.mutate({ id: r.id, action: 'accept' })}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-2.5 py-1 text-xs"
                      onClick={() => respondMutation.mutate({ id: r.id, action: 'reject' })}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {friends.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No friends yet"
              description="Search by username above to connect with study partners."
            />
          ) : (
            <div className="divide-y divide-border dark:divide-border-dark">
              {friends.map((f) => (
                <div key={f.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span>
                    {f.fullName} <span className="text-ink-muted">(@{f.username})</span>
                  </span>
                  <span className="text-xs font-medium text-sage-600">Lv.{f.level}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Leaderboard */}
        <Card>
          <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
            <Trophy className="h-4 w-4 text-sage-600" />
            Weekly Focus Leaderboard
          </h2>
          {leaderboard.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="Leaderboard is empty"
              description="Complete focus sessions to appear on the opt-in weekly leaderboard."
            />
          ) : (
            <div className="divide-y divide-border dark:divide-border-dark">
              {leaderboard.map((e) => (
                <div key={e.userId} className="flex items-center justify-between py-2.5 text-sm">
                  <span>
                    <strong>#{e.rank}</strong> {e.fullName}
                  </span>
                  <span className="font-medium tabular-nums text-sage-600">{e.minutes} min</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Notifications */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Bell className="h-4 w-4 text-sage-600" />
            Notifications
          </h2>
          {notifications.length > 0 && (
            <Button variant="secondary" onClick={() => markAllReadMutation.mutate()}>
              Mark all read
            </Button>
          )}
        </div>
        {notifications.length === 0 ? (
          <p className="text-sm text-ink-muted dark:text-ink-darkMuted">No notifications yet.</p>
        ) : (
          <div className="divide-y divide-border dark:divide-border-dark">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`flex items-center justify-between py-3 text-sm ${
                  n.read ? 'opacity-65' : ''
                }`}
              >
                <div>
                  <p className="font-medium">{n.title}</p>
                  <p className="text-xs text-ink-muted dark:text-ink-darkMuted">{n.message}</p>
                </div>
                <span className="text-xs text-ink-muted">
                  {new Date(n.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
