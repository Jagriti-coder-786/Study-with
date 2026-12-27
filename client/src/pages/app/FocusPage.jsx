import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Play, Pause, RotateCcw, Check, X, Maximize2, Minimize2, Clock, Volume2, VolumeX } from 'lucide-react';
import { api } from '../../services/api';
import { ambienceEngine } from '../../utils/ambience';
import { MusicPlayer } from '../../components/MusicPlayer';
import { useToastStore } from '../../stores/toastStore';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/EmptyState';

const SCENES = [
  {
    id: 'misty_mountains',
    label: 'Misty Mountains',
    video: '/wallpapers/misty-mountains.mp4',
    image: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1920&q=80',
    bg: 'bg-gradient-to-br from-[#1b262c] via-[#26383f] to-[#12181b]',
  },
  {
    id: 'rain_window',
    label: 'Forest Rain',
    video: '/wallpapers/forest-rain.mp4',
    image: 'https://images.unsplash.com/photo-1515694346937-94d85e41e6f0?auto=format&fit=crop&w=1920&q=80',
    bg: 'bg-gradient-to-br from-[#182226] via-[#243238] to-[#101618]',
  },
  {
    id: 'lush_forest',
    label: 'Lush Green Forest',
    video: '/wallpapers/lush-forest.mp4',
    image: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=1920&q=80',
    bg: 'bg-gradient-to-br from-[#16241c] via-[#22382b] to-[#0f1712]',
  },
  {
    id: 'mountain_lake',
    label: 'Calm Mountain Lake',
    video: '/wallpapers/mountain-lake.mp4',
    image: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1920&q=80',
    bg: 'bg-gradient-to-br from-[#1c2529] via-[#2d3b42] to-[#11171a]',
  },
  {
    id: 'foggy_valley',
    label: 'Foggy Valley',
    video: '/wallpapers/foggy-valley.mp4',
    image: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1920&q=80',
    bg: 'bg-gradient-to-br from-[#101311] via-[#191E1B] to-[#0b0d0c]',
  },
];

const MODES = [
  { id: 'pomodoro', label: 'Pomodoro', defaultSec: 25 * 60 },
  { id: 'custom', label: 'Custom', defaultSec: 45 * 60 },
  { id: 'stopwatch', label: 'Stopwatch', defaultSec: 0 },
  { id: 'short_break', label: 'Short Break', defaultSec: 5 * 60 },
  { id: 'long_break', label: 'Long Break', defaultSec: 15 * 60 },
];

function formatClock(totalSeconds) {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function playCompletionChime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523.25, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.8);
  } catch {
    // AudioContext blocked or unsupported
  }
}

export function FocusPage() {
  const addToast = useToastStore((s) => s.addToast);
  const queryClient = useQueryClient();

  const [mode, setMode] = useState('pomodoro');
  const [customMinutes, setCustomMinutes] = useState(45);
  const [subjectId, setSubjectId] = useState('');
  const [taskId, setTaskId] = useState('');
  const [notes, setNotes] = useState('');
  const [focusMode, setFocusMode] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [spotifyFullscreen, setSpotifyFullscreen] = useState(false);
  const [sceneId, setSceneId] = useState(() => localStorage.getItem('swm-focus-scene') || 'misty_mountains');
  const [nowMs, setNowMs] = useState(Date.now());
  const [ambienceSound, setAmbienceSound] = useState('rain');
  const [ambiencePlaying, setAmbiencePlaying] = useState(false);
  const [ambienceVolume, setAmbienceVolume] = useState(0.3);

  const activeQuery = useQuery({
    queryKey: ['sessions', 'active'],
    queryFn: async () => (await api.get('/sessions/active')).data.data.session,
  });

  const historyQuery = useQuery({
    queryKey: ['sessions', 'history'],
    queryFn: async () => (await api.get('/sessions/history')).data.data.sessions,
  });

  const subjectsQuery = useQuery({
    queryKey: ['subjects'],
    queryFn: async () => (await api.get('/subjects')).data.data.subjects,
  });

  const tasksQuery = useQuery({
    queryKey: ['tasks', 'pending'],
    queryFn: async () => (await api.get('/tasks?status=pending')).data.data.tasks,
  });

  const activeSession = activeQuery.data;

  // Timestamp-based tick (only drives UI re-render; math uses Date.now())
  useEffect(() => {
    if (!activeSession || activeSession.status !== 'running') return;
    const id = setInterval(() => setNowMs(Date.now()), 500);
    return () => clearInterval(id);
  }, [activeSession]);

  const computeElapsedSeconds = useCallback(
    (session) => {
      if (!session) return 0;
      const startMs = new Date(session.startedAt).getTime();
      const refMs =
        session.status === 'paused' && session.pauseHistory?.length
          ? new Date(session.pauseHistory[session.pauseHistory.length - 1].pausedAt).getTime()
          : nowMs;
      const totalSec = Math.max(0, Math.floor((refMs - startMs) / 1000));
      return Math.max(0, totalSec - (session.pausedDurationSeconds || 0));
    },
    [nowMs]
  );

  const startMutation = useMutation({
    mutationFn: async () => {
      const plannedDurationSeconds =
        mode === 'custom'
          ? customMinutes * 60
          : MODES.find((m) => m.id === mode)?.defaultSec ?? 1500;
      return (
        await api.post('/sessions/start', {
          timerMode: mode,
          plannedDurationSeconds,
          subjectId: subjectId || null,
          taskId: taskId || null,
          notes,
        })
      ).data.data.session;
    },
    onSuccess: () => {
      const currentIdx = SCENES.findIndex((s) => s.id === sceneId);
      const nextScene = SCENES[(currentIdx + 1) % SCENES.length];
      setSceneId(nextScene.id);
      localStorage.setItem('swm-focus-scene', nextScene.id);
      setFocusMode(true);
      queryClient.invalidateQueries({ queryKey: ['sessions', 'active'] });
      if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().catch(() => {});
      }
    },
    onError: (err) => {
      addToast({
        type: 'error',
        title: 'Could not start session',
        description: err.response?.data?.message || 'Please try again',
      });
    },
  });

  const pauseMutation = useMutation({
    mutationFn: async (id) => (await api.post(`/sessions/${id}/pause`)).data.data.session,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sessions', 'active'] }),
  });

  const resumeMutation = useMutation({
    mutationFn: async (id) => (await api.post(`/sessions/${id}/resume`)).data.data.session,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['sessions', 'active'] }),
  });

  const completeMutation = useMutation({
    mutationFn: async (id) => (await api.post(`/sessions/${id}/complete`, { notes })).data.data.session,
    onSuccess: () => {
      playCompletionChime();
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('Study With Me', { body: 'Focus session completed!' });
      }
      addToast({ type: 'success', title: 'Session completed!' });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id) => (await api.post(`/sessions/${id}/cancel`)).data.data.session,
    onSuccess: () => {
      addToast({ type: 'info', title: 'Session cancelled' });
      queryClient.invalidateQueries({ queryKey: ['sessions'] });
    },
  });

  // Auto-rotate wallpaper every 45s (randomized, never repeating previous scene)
  useEffect(() => {
    if (!focusMode) return;
    const id = setInterval(() => {
      setSceneId((prev) => {
        const candidates = SCENES.filter((s) => s.id !== prev);
        const next = candidates[Math.floor(Math.random() * candidates.length)].id;
        localStorage.setItem('swm-focus-scene', next);
        return next;
      });
    }, 45000);
    return () => clearInterval(id);
  }, [focusMode]);

  // Detect Spotify iframe fullscreen so Pomodoro hides cleanly while continuing in background
  useEffect(() => {
    const onFsChange = () => {
      const fsEl = document.fullscreenElement;
      const isSpotifyFs = Boolean(
        fsEl && (fsEl.tagName === 'IFRAME' || fsEl.closest?.('.spotify-player-container'))
      );
      setSpotifyFullscreen(isSpotifyFs);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Keyboard shortcuts: ESC reveals controls in Focus Mode; F hides them
  useEffect(() => {
    const onKey = (e) => {
      if (!focusMode) return;
      if (e.key === 'Escape') {
        setShowControls(true);
      } else if (
        (e.key === 'f' || e.key === 'F') &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)
      ) {
        setShowControls(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusMode]);

  const elapsed = computeElapsedSeconds(activeSession);
  const displaySeconds = activeSession
    ? activeSession.timerMode === 'stopwatch'
      ? elapsed
      : Math.max(0, (activeSession.plannedDurationSeconds || 0) - elapsed)
    : mode === 'custom'
    ? customMinutes * 60
    : MODES.find((m) => m.id === mode)?.defaultSec ?? 1500;

  const activeScene = SCENES.find((s) => s.id === sceneId) || SCENES[0];

  const exitFocusMode = () => {
    setFocusMode(false);
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const nextScene = () => {
    const idx = SCENES.findIndex((s) => s.id === sceneId);
    const next = SCENES[(idx + 1) % SCENES.length].id;
    setSceneId(next);
    localStorage.setItem('swm-focus-scene', next);
  };

  return (
    <div
      className={
        focusMode
          ? `fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-white ${activeScene.bg}`
          : 'mx-auto max-w-5xl space-y-6'
      }
    >
      {focusMode && !spotifyFullscreen && (
        <>
          <span className="fixed bottom-[5.5%] left-[5%] z-50 select-none whitespace-nowrap font-['Cormorant_Garamond',serif] text-xl font-medium tracking-[0.10em] text-[#F8F5EE]/70 [text-shadow:0_2px_10px_rgba(0,0,0,0.25)] sm:text-[30px]">
            rienvastudy
          </span>
          <video
            key={activeScene.id}
            src={activeScene.video}
            poster={activeScene.image}
            autoPlay
            loop
            muted
            playsInline
            className="fixed inset-0 -z-10 h-full w-full object-cover transition-opacity duration-700"
          />
          <div className="fixed inset-0 -z-10 bg-black/25" />
        </>
      )}
      {!focusMode && (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Focus Timer</h1>
            <p className="mt-1 text-sm text-ink-muted dark:text-ink-darkMuted">
              Timestamp-accurate sessions persisted to MongoDB.
            </p>
          </div>
          <Button variant="secondary" onClick={() => setFocusMode(true)}>
            <Maximize2 className="h-4 w-4" />
            Focus Mode
          </Button>
        </div>
      )}

      <div
        className={
          focusMode
            ? 'w-full text-center text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.65)]'
            : 'card-base relative overflow-hidden p-6 text-center transition-all duration-200 hover:border-sage-300/70 hover:shadow-soft dark:hover:border-sage-700/60'
        }
      >
        {focusMode && showControls && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Select focus scene"
              value={sceneId}
              onChange={(e) => {
                setSceneId(e.target.value);
                localStorage.setItem('swm-focus-scene', e.target.value);
              }}
              className="rounded-xl border border-white/20 bg-black/40 px-3 py-1.5 text-xs text-white focus:outline-none"
            >
              {SCENES.map((s) => (
                <option key={s.id} value={s.id} className="bg-[#191E1B] text-white">
                  {s.label}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <Button variant="secondary" onClick={nextScene} className="px-3 py-1.5 text-xs">
                Next Wallpaper
              </Button>
              <Button variant="secondary" onClick={exitFocusMode} className="px-3 py-1.5 text-xs">
                <Minimize2 className="h-3.5 w-3.5" />
                Exit Focus
              </Button>
            </div>
          </div>
        )}

        {/* Mode Selector */}
        {!activeSession && (
          <div className="mb-6 flex flex-wrap justify-center gap-2">
            {MODES.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition-colors ${
                  mode === m.id
                    ? 'bg-sage-600 text-white'
                    : 'bg-surface-muted text-ink-muted hover:text-ink dark:bg-surface-darkMuted dark:text-ink-darkMuted'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        )}

        {!activeSession && mode === 'custom' && (
          <div className="mb-4 flex items-center justify-center gap-2 text-sm">
            <label htmlFor="custom-mins" className="text-ink-muted dark:text-ink-darkMuted">
              Minutes:
            </label>
            <input
              id="custom-mins"
              type="number"
              min={1}
              max={240}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(Math.max(1, Number(e.target.value) || 1))}
              className="input-base w-24 text-center"
            />
          </div>
        )}

        {/* Clock Display */}
        {focusMode ? (
          !spotifyFullscreen && (
            <>
              <div className="flex w-full items-center justify-center py-4">
                <p className="flex flex-row flex-nowrap items-center justify-center whitespace-nowrap select-none text-[clamp(64px,7vw,110px)] font-semibold leading-none tracking-[0.10em] text-white tabular-nums [text-shadow:0_2px_15px_rgba(0,0,0,0.2)]">
                  {formatClock(displaySeconds).split('').join(' ')}
                </p>
              </div>
              <button
                type="button"
                onClick={exitFocusMode}
                className="fixed bottom-4 right-4 z-50 rounded-full bg-black/20 px-3 py-1 text-xs font-medium text-white/75 backdrop-blur-sm transition hover:bg-black/40 hover:text-white"
              >
                Exit
              </button>
            </>
          )
        ) : (
          <div className="flex flex-col items-center py-6">
            <div className="relative flex h-56 w-56 items-center justify-center">
              <svg
                className="h-full w-full -rotate-90 drop-shadow-[0_0_16px_rgba(163,228,184,0.35)]"
                viewBox="0 0 120 120"
              >
                <defs>
                  <linearGradient id="timerMintGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#A3E4B8" />
                    <stop offset="100%" stopColor="#538262" />
                  </linearGradient>
                </defs>
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="4"
                  className="text-surface-muted dark:text-surface-darkMuted"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="54"
                  fill="none"
                  stroke="url(#timerMintGrad)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  strokeDasharray={339.292}
                  strokeDashoffset={
                    activeSession && activeSession.plannedDurationSeconds > 0
                      ? 339.292 * (1 - displaySeconds / activeSession.plannedDurationSeconds)
                      : 0
                  }
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-sage-300">
                  {activeSession ? activeSession.timerMode.replace('_', ' ') : mode.replace('_', ' ')}
                </p>
                <p className="mt-1 text-5xl font-bold tabular-nums tracking-tight">
                  {formatClock(displaySeconds)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Subject & Task Selectors */}
        {!activeSession && !focusMode && (
          <div className="mx-auto mb-6 grid max-w-lg gap-3 sm:grid-cols-2">
            <select
              aria-label="Select subject"
              className="input-base"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
            >
              <option value="">No subject</option>
              {(subjectsQuery.data || []).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Select task"
              className="input-base"
              value={taskId}
              onChange={(e) => setTaskId(e.target.value)}
            >
              <option value="">No linked task</option>
              {(tasksQuery.data || []).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Controls (hidden in Focus Mode unless ESC pressed) */}
        <div
          className={`flex flex-wrap items-center justify-center gap-3 ${
            focusMode && !showControls ? 'pointer-events-none hidden' : ''
          }`}
        >
          {!activeSession ? (
            <Button
              onClick={() => {
                document.documentElement.requestFullscreen?.().catch(() => {});
                if (!ambiencePlaying) {
                  ambienceEngine.start(ambienceSound, ambienceVolume);
                  setAmbiencePlaying(true);
                }
                startMutation.mutate();
              }}
              disabled={startMutation.isPending}
              className="px-6 py-3"
            >
              <Play className="h-4 w-4" />
              Start Session
            </Button>
          ) : (
            <>
              {activeSession.status === 'running' ? (
                <Button
                  variant="secondary"
                  onClick={() => pauseMutation.mutate(activeSession.id)}
                  disabled={pauseMutation.isPending}
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </Button>
              ) : (
                <Button
                  onClick={() => {
                    setFocusMode(true);
                    document.documentElement.requestFullscreen?.().catch(() => {});
                    if (!ambiencePlaying) {
                      ambienceEngine.start(ambienceSound, ambienceVolume);
                      setAmbiencePlaying(true);
                    }
                    resumeMutation.mutate(activeSession.id);
                  }}
                  disabled={resumeMutation.isPending}
                >
                  <Play className="h-4 w-4" />
                  Resume
                </Button>
              )}

              <Button
                onClick={() => {
                  exitFocusMode();
                  completeMutation.mutate(activeSession.id);
                }}
                disabled={completeMutation.isPending}
              >
                <Check className="h-4 w-4" />
                Complete
              </Button>

              <Button
                variant="secondary"
                onClick={() => {
                  exitFocusMode();
                  cancelMutation.mutate(activeSession.id);
                }}
                disabled={cancelMutation.isPending}
              >
                <X className="h-4 w-4" />
                Cancel
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Study Atmosphere (hidden in Focus Mode unless ESC pressed; never unmounted) */}
      <div
        className={
          focusMode
            ? showControls
              ? 'mt-8 flex flex-wrap items-center justify-center gap-3 text-white/90 drop-shadow-[0_2px_8px_rgba(0,0,0,0.65)]'
              : 'pointer-events-none hidden'
            : 'card-base relative flex flex-wrap items-center justify-between gap-4 overflow-hidden p-6 transition-all duration-200 hover:border-sage-300/70 hover:shadow-soft dark:hover:border-sage-700/60'
        }
      >
          <div className="flex items-center gap-3">
            <Volume2 className="h-4 w-4 text-sage-600" />
            <span className="text-sm font-semibold">Study Atmosphere</span>
            <select
              aria-label="Ambience sound"
              className="input-base w-36 py-1.5 text-xs"
              value={ambienceSound}
              onChange={(e) => {
                setAmbienceSound(e.target.value);
                if (ambiencePlaying) ambienceEngine.start(e.target.value, ambienceVolume);
              }}
            >
              <option value="rain">Rain</option>
              <option value="cafe">Café Ambience</option>
              <option value="library">Quiet Library</option>
              <option value="white_noise">White Noise</option>
            </select>
          </div>
          <div className="flex items-center gap-3">
            <input
              aria-label="Ambience volume"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={ambienceVolume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setAmbienceVolume(v);
                ambienceEngine.setVolume(v);
              }}
              className="w-24 accent-sage-600"
            />
            <Button
              variant="secondary"
              onClick={() => {
                if (ambiencePlaying) {
                  ambienceEngine.stop();
                  setAmbiencePlaying(false);
                } else {
                  ambienceEngine.start(ambienceSound, ambienceVolume);
                  setAmbiencePlaying(true);
                }
              }}
            >
              {ambiencePlaying ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              {ambiencePlaying ? 'Mute' : 'Play'}
            </Button>
          </div>
        </div>

      {/* Study Music Player (hidden in Focus Mode so Study Atmosphere owns bottom-right) */}
      {!focusMode && <MusicPlayer />}

      {/* Session History */}
      {!focusMode && (
        <Card>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-semibold">Session History</h2>
            <RotateCcw className="h-4 w-4 text-ink-muted" />
          </div>
          {(historyQuery.data || []).length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No completed sessions yet"
              description="Start a focus timer above to record your first session."
            />
          ) : (
            <div className="divide-y divide-border dark:divide-border-dark">
              {(historyQuery.data || []).map((s) => (
                <div key={s.id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium capitalize">
                      {s.timerMode.replace('_', ' ')} ({s.status})
                    </p>
                    <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
                      {new Date(s.startedAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="rounded-full bg-sage-50 px-2.5 py-1 text-xs font-medium text-sage-700 dark:bg-sage-700/20 dark:text-sage-200">
                    {Math.round((s.focusedDurationSeconds || 0) / 60)} min
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
