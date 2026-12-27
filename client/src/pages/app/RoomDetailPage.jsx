import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Play, Pause, Check, Send, LogOut, KeyRound, Trash2, Users } from 'lucide-react';
import { api } from '../../services/api';
import { getSocket } from '../../services/socket';
import { useAuthStore } from '../../stores/authStore';
import { useToastStore } from '../../stores/toastStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/FormField';

function formatClock(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function RoomDetailPage() {
  const { id: roomId } = useParams();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const addToast = useToastStore((s) => s.addToast);

  const [members, setMembers] = useState([]);
  const [messages, setMessages] = useState([]);
  const [timer, setTimer] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [myStatus, setMyStatus] = useState('Focusing');
  const [nowMs, setNowMs] = useState(Date.now());
  const [inviteCode, setInviteCode] = useState('');

  const roomQuery = useQuery({
    queryKey: ['room', roomId],
    queryFn: async () => (await api.get(`/rooms/${roomId}`)).data.data.room,
  });

  useEffect(() => {
    api
      .get(`/rooms/${roomId}/messages`)
      .then((res) => setMessages(res.data.data.messages || []))
      .catch(() => {});
  }, [roomId]);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    socket.emit('room:join', { roomId });

    const onJoined = (payload) => {
      if (payload.roomId !== roomId) return;
      setMembers(payload.members || []);
      setTimer(payload.timer || null);
    };
    const onMembers = (payload) => {
      if (payload.roomId === roomId) setMembers(payload.members || []);
    };
    const onMessage = (payload) => {
      if (payload.roomId === roomId) {
        setMessages((prev) => [...prev, payload.message]);
      }
    };
    const onTimerUpdate = (payload) => {
      if (payload.roomId === roomId) setTimer(payload.timer || null);
    };
    const onError = (payload) => {
      addToast({ type: 'error', title: 'Room notice', description: payload.message });
    };

    socket.on('room:joined', onJoined);
    socket.on('room:members:update', onMembers);
    socket.on('room:message:new', onMessage);
    socket.on('room:timer:update', onTimerUpdate);
    socket.on('room:error', onError);

    return () => {
      socket.emit('room:leave', { roomId });
      socket.off('room:joined', onJoined);
      socket.off('room:members:update', onMembers);
      socket.off('room:message:new', onMessage);
      socket.off('room:timer:update', onTimerUpdate);
      socket.off('room:error', onError);
    };
  }, [roomId, addToast]);

  useEffect(() => {
    if (!timer || timer.status !== 'running') return;
    const id = setInterval(() => setNowMs(Date.now()), 500);
    return () => clearInterval(id);
  }, [timer]);

  const computeRemaining = () => {
    if (!timer) return 25 * 60;
    const startMs = new Date(timer.startedAt).getTime();
    const refMs = timer.status === 'paused' && timer.pausedAt ? new Date(timer.pausedAt).getTime() : nowMs;
    const elapsed = Math.max(0, Math.floor((refMs - startMs) / 1000) - (timer.pausedDurationSeconds || 0));
    return Math.max(0, (timer.plannedDurationSeconds || 1500) - elapsed);
  };

  const room = roomQuery.data;
  const canControlTimer = room?.myRole === 'owner' || room?.myRole === 'moderator';

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const socket = getSocket();
    socket?.emit('room:message:send', { roomId, content: chatInput.trim() });
    setChatInput('');
  };

  const handleLeave = async () => {
    await api.post(`/rooms/${roomId}/leave`);
    navigate('/app/rooms');
  };

  const handleCreateInvite = async () => {
    try {
      const res = await api.post(`/rooms/${roomId}/invitations`, {});
      setInviteCode(res.data.data.invitation.code);
      addToast({ type: 'success', title: 'Invitation code generated' });
    } catch (err) {
      addToast({
        type: 'error',
        title: 'Could not create invitation',
        description: err.response?.data?.message,
      });
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{room?.name || 'Study Room'}</h1>
          <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
            {room?.description || 'Synchronized focus room'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canControlTimer && (
            <Button variant="secondary" onClick={handleCreateInvite}>
              <KeyRound className="h-4 w-4" />
              Invite Code
            </Button>
          )}
          <Button variant="secondary" onClick={handleLeave}>
            <LogOut className="h-4 w-4" />
            Leave Room
          </Button>
        </div>
      </div>

      {inviteCode && (
        <Card className="flex items-center justify-between bg-sage-50 dark:bg-sage-700/20">
          <span className="text-sm font-medium">
            Share this invitation code: <strong className="tracking-wider">{inviteCode}</strong>
          </span>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Shared Timer */}
        <Card className="flex flex-col items-center justify-center text-center lg:col-span-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-sage-600 dark:text-sage-300">
            Shared Room Timer {timer ? `(${timer.status})` : '(Idle)'}
          </p>
          <p className="mt-3 text-6xl font-bold tabular-nums tracking-tight">
            {formatClock(computeRemaining())}
          </p>

          {canControlTimer && (
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              {!timer && (
                <Button
                  onClick={() =>
                    getSocket()?.emit('room:timer:start', {
                      roomId,
                      sessionType: 'focus',
                      plannedDurationSeconds: 1500,
                    })
                  }
                >
                  <Play className="h-4 w-4" />
                  Start 25m Focus
                </Button>
              )}
              {timer?.status === 'running' && (
                <Button
                  variant="secondary"
                  onClick={() => getSocket()?.emit('room:timer:pause', { roomId })}
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </Button>
              )}
              {timer?.status === 'paused' && (
                <Button onClick={() => getSocket()?.emit('room:timer:resume', { roomId })}>
                  <Play className="h-4 w-4" />
                  Resume
                </Button>
              )}
              {timer && (
                <Button onClick={() => getSocket()?.emit('room:timer:complete', { roomId })}>
                  <Check className="h-4 w-4" />
                  Complete
                </Button>
              )}
            </div>
          )}
        </Card>

        {/* Participants */}
        <Card>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Users className="h-4 w-4 text-sage-600" />
              Participants ({members.length})
            </h2>
            <select
              aria-label="My status"
              className="input-base w-32 py-1 text-xs"
              value={myStatus}
              onChange={(e) => {
                setMyStatus(e.target.value);
                getSocket()?.emit('room:status:update', { roomId, status: e.target.value });
              }}
            >
              <option value="Focusing">Focusing</option>
              <option value="On Break">On Break</option>
              <option value="Away">Away</option>
            </select>
          </div>
          <div className="space-y-2.5">
            {members.map((m) => (
              <div key={m.userId} className="flex items-center justify-between text-sm">
                <span className="font-medium">{m.fullName}</span>
                <span className="rounded-full bg-sage-50 px-2 py-0.5 text-xs text-sage-700 dark:bg-sage-700/20 dark:text-sage-200">
                  {m.status}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Real-Time Chat */}
      <Card>
        <h2 className="mb-3 text-base font-semibold">Room Chat</h2>
        <div className="mb-4 max-h-64 space-y-2 overflow-y-auto rounded-xl bg-surface-muted p-3 dark:bg-surface-darkMuted">
          {messages.map((m) => (
            <div key={m.id} className="flex items-start justify-between gap-2 text-sm">
              <div>
                <span className="font-semibold">{m.sender?.fullName}: </span>
                <span>{m.content}</span>
              </div>
              {(m.sender?.id === user?.id || canControlTimer) && (
                <button
                  onClick={async () => {
                    await api.delete(`/rooms/${roomId}/messages/${m.id}`);
                    setMessages((prev) => prev.filter((x) => x.id !== m.id));
                  }}
                  aria-label="Delete message"
                  className="text-ink-muted hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
        <form onSubmit={handleSendMessage} className="flex gap-2">
          <Input
            placeholder="Send a message..."
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
          />
          <Button type="submit">
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </Card>
    </div>
  );
}
