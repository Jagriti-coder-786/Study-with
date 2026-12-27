import { useState } from 'react';
import { ExternalLink, Music2, ChevronDown, ChevronUp } from 'lucide-react';
import { useLocation } from 'react-router-dom';

function toSpotifyEmbedUrl(input) {
  try {
    const url = new URL(input.trim());
    if (!url.hostname.includes('spotify.com')) return null;
    const parts = url.pathname.split('/').filter(Boolean);
    if (parts.length >= 2 && ['track', 'playlist', 'album'].includes(parts[0])) {
      return `https://open.spotify.com/embed/${parts[0]}/${parts[1]}?utm_source=generator&theme=0`;
    }
  } catch {
    return null;
  }
  return null;
}

const DEFAULT_PLAYLIST =
  'https://open.spotify.com/embed/playlist/37i9dQZF1DX8Uebhn9wzrS?utm_source=generator&theme=0';

export function SpotifyMiniPlayer() {
  const { pathname } = useLocation();
  const [embedUrl, setEmbedUrl] = useState(DEFAULT_PLAYLIST);
  const [customUrl, setCustomUrl] = useState('');
  const [minimized, setMinimized] = useState(false);

  // Show on Landing Page and Focus Timer; keep mounted everywhere so playback never resets
  const isVisibleRoute = pathname === '/' || pathname === '/app/focus';

  return (
    <div
      className={`spotify-player-container fixed bottom-4 left-4 z-40 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-black/75 p-2.5 text-white shadow-soft backdrop-blur-xl transition-all ${
        isVisibleRoute ? '' : 'pointer-events-none hidden'
      }`}
    >
      <div className="mb-1.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
          <Music2 className="h-3.5 w-3.5" />
          <span>Spotify</span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={embedUrl.replace('/embed/', '/')}
            target="_blank"
            rel="noreferrer"
            aria-label="Open in Spotify"
            className="text-white/70 hover:text-white"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? 'Expand Spotify player' : 'Minimize Spotify player'}
            className="text-white/70 hover:text-white"
          >
            {minimized ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      <div className={minimized ? 'hidden' : 'space-y-2'}>
        <iframe
          title="Spotify Player"
          src={embedUrl}
          width="100%"
          height="152"
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="rounded-xl border-0"
        />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const next = toSpotifyEmbedUrl(customUrl);
            if (next) {
              setEmbedUrl(next);
              setCustomUrl('');
            }
          }}
          className="flex gap-1.5"
        >
          <input
            type="url"
            placeholder="Paste Spotify track/playlist URL..."
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            className="w-full rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] text-white placeholder:text-white/50 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-emerald-500/80 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-emerald-500"
          >
            Load
          </button>
        </form>
      </div>
    </div>
  );
}
