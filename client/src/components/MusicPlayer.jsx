import { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Shuffle,
  Repeat,
  Heart,
  Upload,
  Music,
} from 'lucide-react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';

const GENRES = ['All', 'Lo-fi', 'Piano', 'Instrumental', 'Ambient', 'Nature', 'Focus'];

export function MusicPlayer() {
  const audioRef = useRef(null);
  const [tracks, setTracks] = useState([]);
  const [genre, setGenre] = useState('All');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);

  const filteredTracks =
    genre === 'All' ? tracks : tracks.filter((t) => t.genre === genre);
  const currentTrack = filteredTracks[currentIndex] || null;

  useEffect(() => {
    return () => {
      tracks.forEach((t) => {
        if (t.url?.startsWith('blob:')) URL.revokeObjectURL(t.url);
      });
    };
  }, [tracks]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = muted ? 0 : volume;
    }
  }, [volume, muted]);

  const handleFilePick = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added = files.map((file, i) => ({
      id: `${Date.now()}-${i}`,
      title: file.name.replace(/\.[^/.]+$/, ''),
      genre: genre === 'All' ? 'Lo-fi' : genre,
      url: URL.createObjectURL(file),
      favorite: false,
    }));
    setTracks((prev) => [...prev, ...added]);
    e.target.value = '';
  };

  const togglePlay = () => {
    if (!audioRef.current || !currentTrack) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleNext = () => {
    if (filteredTracks.length === 0) return;
    if (shuffle) {
      setCurrentIndex(Math.floor(Math.random() * filteredTracks.length));
    } else {
      setCurrentIndex((prev) => (prev + 1) % filteredTracks.length);
    }
    setIsPlaying(true);
  };

  const handlePrev = () => {
    if (filteredTracks.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + filteredTracks.length) % filteredTracks.length);
    setIsPlaying(true);
  };

  const toggleFavorite = (id) => {
    setTracks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, favorite: !t.favorite } : t))
    );
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Music className="h-4 w-4 text-sage-600" />
          <h2 className="text-base font-semibold">Study Music Player</h2>
        </div>

        <label className="btn-secondary cursor-pointer px-3 py-1.5 text-xs">
          <Upload className="h-3.5 w-3.5" />
          Add Local MP3
          <input
            type="file"
            accept="audio/*"
            multiple
            onChange={handleFilePick}
            className="hidden"
          />
        </label>
      </div>

      {/* Genre Pills */}
      <div className="flex flex-wrap gap-1.5">
        {GENRES.map((g) => (
          <button
            key={g}
            onClick={() => {
              setGenre(g);
              setCurrentIndex(0);
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium ${
              genre === g
                ? 'bg-sage-600 text-white'
                : 'bg-surface-muted text-ink-muted dark:bg-surface-darkMuted dark:text-ink-darkMuted'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {currentTrack ? (
        <div className="space-y-3 rounded-xl bg-surface-muted p-4 dark:bg-surface-darkMuted">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">{currentTrack.title}</p>
              <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
                {currentTrack.genre} • Local Audio
              </p>
            </div>
            <button
              onClick={() => toggleFavorite(currentTrack.id)}
              aria-label="Toggle favorite"
              className={currentTrack.favorite ? 'text-sage-600' : 'text-ink-muted'}
            >
              <Heart className={`h-4 w-4 ${currentTrack.favorite ? 'fill-current' : ''}`} />
            </button>
          </div>

          <input
            type="range"
            aria-label="Seek track"
            min={0}
            max={duration || 100}
            value={progress}
            onChange={(e) => {
              const val = Number(e.target.value);
              setProgress(val);
              if (audioRef.current) audioRef.current.currentTime = val;
            }}
            className="w-full accent-sage-600"
          />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShuffle((s) => !s)}
                aria-label="Shuffle"
                className={`rounded-lg p-1.5 ${shuffle ? 'text-sage-600' : 'text-ink-muted'}`}
              >
                <Shuffle className="h-4 w-4" />
              </button>
              <button onClick={handlePrev} aria-label="Previous track" className="p-1.5">
                <SkipBack className="h-4 w-4" />
              </button>
              <Button onClick={togglePlay} className="px-3 py-1.5 text-xs">
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              </Button>
              <button onClick={handleNext} aria-label="Next track" className="p-1.5">
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                onClick={() => setRepeat((r) => !r)}
                aria-label="Repeat"
                className={`rounded-lg p-1.5 ${repeat ? 'text-sage-600' : 'text-ink-muted'}`}
              >
                <Repeat className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button onClick={() => setMuted((m) => !m)} aria-label="Mute music">
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                aria-label="Music volume"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="w-20 accent-sage-600"
              />
            </div>
          </div>

          <audio
            ref={audioRef}
            src={currentTrack.url}
            loop={repeat}
            onTimeUpdate={() => setProgress(audioRef.current?.currentTime || 0)}
            onLoadedMetadata={() => setDuration(audioRef.current?.duration || 0)}
            onEnded={handleNext}
          />
        </div>
      ) : (
        <p className="text-xs text-ink-muted dark:text-ink-darkMuted">
          Add local MP3/audio files to build your personal study playlist (kept 100% private on your device).
        </p>
      )}
    </Card>
  );
}
