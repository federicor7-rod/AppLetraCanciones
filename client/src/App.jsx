import { useEffect, useRef, useState } from 'react';
import LoginScreen from './components/LoginScreen.jsx';
import KaraokeView from './components/KaraokeView.jsx';
import Sidebar from './components/Sidebar.jsx';
import { getAuthStatus, getNowPlaying, getLyrics, logout } from './api.js';

const POLL_INTERVAL_MS = 2000;

export default function App() {
  const [loggedIn, setLoggedIn] = useState(null);
  const [authError, setAuthError] = useState(null);
  const [nowPlaying, setNowPlaying] = useState(null);
  const [receivedAt, setReceivedAt] = useState(0);
  const [lyrics, setLyrics] = useState(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mode, setMode] = useState('lyrics');
  const currentTrackId = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get('error');
    if (err) {
      setAuthError(err);
      window.history.replaceState({}, '', window.location.pathname);
    }
    getAuthStatus().then((s) => setLoggedIn(s.loggedIn));
  }, []);

  useEffect(() => {
    if (!loggedIn) return undefined;

    let cancelled = false;

    async function poll() {
      try {
        const data = await getNowPlaying();
        if (cancelled) return;

        if (data.loggedOut) {
          setLoggedIn(false);
          return;
        }

        if (!data.track) {
          setNowPlaying(null);
          currentTrackId.current = null;
          setLyrics(null);
          return;
        }

        setNowPlaying(data);
        setReceivedAt(Date.now());

        if (data.track.id !== currentTrackId.current) {
          currentTrackId.current = data.track.id;
          setLyrics(null);
          setLyricsLoading(true);
          try {
            const lyricsData = await getLyrics({
              artist: data.track.artist,
              title: data.track.title,
              album: data.track.album,
              durationMs: data.track.durationMs,
            });
            if (!cancelled) setLyrics(lyricsData);
          } finally {
            if (!cancelled) setLyricsLoading(false);
          }
        }
      } catch (err) {
        console.error(err);
      }
    }

    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [loggedIn]);

  if (loggedIn === null) {
    return <div className="app-loading">Cargando…</div>;
  }

  return (
    <div className="app">
      <header className="app-header">
        <button
          className="menu-button"
          aria-label="Abrir menú"
          onClick={() => setSidebarOpen(true)}
        >
          <span />
          <span />
          <span />
        </button>
        <span className="app-title">Letras Canciones</span>
      </header>

      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        loggedIn={loggedIn}
        onConnect={() => {
          window.location.href = '/login';
        }}
        onDisconnect={async () => {
          await logout();
          setLoggedIn(false);
          setSidebarOpen(false);
        }}
        mode={mode}
        onModeChange={(m) => {
          setMode(m);
          setSidebarOpen(false);
        }}
      />

      {!loggedIn ? (
        <LoginScreen error={authError} />
      ) : (
        <KaraokeView
          track={nowPlaying?.track ?? null}
          isPlaying={nowPlaying?.isPlaying ?? false}
          receivedAt={receivedAt}
          lyrics={lyrics}
          lyricsLoading={lyricsLoading}
        />
      )}
    </div>
  );
}
