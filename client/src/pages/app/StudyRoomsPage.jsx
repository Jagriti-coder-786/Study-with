import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Users, Plus, KeyRound, Lock, ArrowRight } from 'lucide-react';
import { api } from '../../services/api';
import { useToastStore } from '../../stores/toastStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Modal } from '../../components/ui/Modal';
import { FormField, Input } from '../../components/ui/FormField';
import { EmptyState } from '../../components/ui/EmptyState';

export function StudyRoomsPage() {
  const navigate = useNavigate();
  const addToast = useToastStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [roomForm, setRoomForm] = useState({
    name: '',
    description: '',
    visibility: 'public',
    maxParticipants: 20,
    password: '',
    roomGoal: '',
  });

  const roomsQuery = useQuery({
    queryKey: ['rooms', search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      return (await api.get(`/rooms?${params.toString()}`)).data.data.rooms;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data) =>
      (
        await api.post('/rooms', {
          ...data,
          password: data.password.trim() || undefined,
        })
      ).data.data.room,
    onSuccess: (room) => {
      queryClient.invalidateQueries({ queryKey: ['rooms'] });
      setCreateOpen(false);
      addToast({ type: 'success', title: 'Study room created' });
      navigate(`/app/rooms/${room.id}`);
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Could not create room',
        description: err.response?.data?.message || 'Check your input',
      });
    },
  });

  const joinByInviteMutation = useMutation({
    mutationFn: async (code) =>
      (await api.post('/rooms/join-by-invitation', { code })).data.data.roomId,
    onSuccess: (roomId) => {
      setInviteOpen(false);
      setInviteCode('');
      navigate(`/app/rooms/${roomId}`);
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Invalid invitation',
        description: err.response?.data?.message || 'Could not join room',
      });
    },
  });

  const handleJoinPublic = async (room) => {
    try {
      let password;
      if (room.hasPassword) {
        password = window.prompt('Enter room password:');
        if (password === null) return;
      }
      await api.post(`/rooms/${room.id}/join`, { password });
      navigate(`/app/rooms/${room.id}`);
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Could not join room',
        description: err.response?.data?.message || 'Join failed',
      });
    }
  };

  const rooms = roomsQuery.data || [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Virtual Study Rooms</h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            Study alongside peers with synchronized timers and moderated chat.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setInviteOpen(true)}>
            <KeyRound className="h-4 w-4" />
            Join by Code
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            Create Room
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Input
          placeholder="Search public rooms..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-sm"
        />
      </div>

      {rooms.length === 0 ? (
        <Card>
          <EmptyState
            icon={Users}
            title="No public study rooms yet"
            description="Create a room to start studying with others, or join a private room with an invitation code."
            action={
              <Button onClick={() => setCreateOpen(true)}>
                <Plus className="h-4 w-4" />
                Create First Room
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rooms.map((room) => (
            <Card key={room.id} className="flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold">{room.name}</h2>
                  {room.hasPassword && <Lock className="h-4 w-4 shrink-0 text-ink-muted" />}
                </div>
                {room.description && (
                  <p className="mt-1.5 text-xs text-ink-muted dark:text-ink-darkMuted">
                    {room.description}
                  </p>
                )}
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-medium text-sage-600 dark:text-sage-300">
                  {room.memberCount} / {room.maxParticipants} members
                </span>
                <Button onClick={() => handleJoinPublic(room)} className="px-3 py-1.5 text-xs">
                  Join
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Create Room Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Study Room">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate(roomForm);
          }}
          className="space-y-4"
        >
          <FormField label="Room name" htmlFor="room-name">
            <Input
              id="room-name"
              required
              value={roomForm.name}
              onChange={(e) => setRoomForm({ ...roomForm, name: e.target.value })}
            />
          </FormField>
          <FormField label="Description" htmlFor="room-desc">
            <Input
              id="room-desc"
              value={roomForm.description}
              onChange={(e) => setRoomForm({ ...roomForm, description: e.target.value })}
            />
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Visibility" htmlFor="room-vis">
              <select
                id="room-vis"
                className="input-base"
                value={roomForm.visibility}
                onChange={(e) => setRoomForm({ ...roomForm, visibility: e.target.value })}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </FormField>
            <FormField label="Max participants" htmlFor="room-max">
              <Input
                id="room-max"
                type="number"
                min={2}
                max={100}
                value={roomForm.maxParticipants}
                onChange={(e) =>
                  setRoomForm({ ...roomForm, maxParticipants: Number(e.target.value) || 20 })
                }
              />
            </FormField>
          </div>
          <FormField label="Optional password" htmlFor="room-pw">
            <Input
              id="room-pw"
              type="password"
              placeholder="Leave blank for no password"
              value={roomForm.password}
              onChange={(e) => setRoomForm({ ...roomForm, password: e.target.value })}
            />
          </FormField>
          <Button type="submit" disabled={createMutation.isPending} className="w-full">
            Create & Enter Room
          </Button>
        </form>
      </Modal>

      {/* Join by Invitation Modal */}
      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Join by Invitation Code">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            joinByInviteMutation.mutate(inviteCode);
          }}
          className="space-y-4"
        >
          <FormField label="Invitation code" htmlFor="inv-code">
            <Input
              id="inv-code"
              required
              placeholder="e.g. A1B2C3D4E5F6"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
            />
          </FormField>
          <Button type="submit" disabled={joinByInviteMutation.isPending} className="w-full">
            Join Room
          </Button>
        </form>
      </Modal>
    </div>
  );
}
