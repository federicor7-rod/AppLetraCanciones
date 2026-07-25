import { useState, useEffect } from 'react';

const LINES_BEFORE = 2;
const LINES_AFTER = 4;

function useElapsedMs(track, isPlaying, receivedAt) {
  const [, forceTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => forceTick((n) => n + 1), 200);
    return () => clearInterval(id);
  }, []);

  if (!track) return 0;
  if (!isPlaying) return track.progressMs;
  return track.progressMs + (Date.now() - receivedAt);
}

function findActiveIndex(lines, elapsedMs) {
  let idx = -1;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].timeMs <= elapsedMs) idx = i;
    else break;
  }
  return idx;
}

const FALLBACK_LINE_DURATION_MS = 4000;

// LRCLIB sólo da un timestamp por línea, no por palabra. Para simular el
// efecto karaoke palabra-por-palabra, repartimos el tiempo entre esta línea
// y la siguiente proporcionalmente a la longitud de cada palabra.
function getWordTimings(line, nextLineTimeMs) {
  const words = line.text.split(' ').filter(Boolean);
  if (words.length === 0) return [];

  const duration = Math.max(
    Math.min((nextLineTimeMs ?? line.timeMs + FALLBACK_LINE_DURATION_MS) - line.timeMs, 12000),
    500,
  );
  const weights = words.map((w) => w.length + 1);
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let cumulative = 0;
  return words.map((word, i) => {
    const startMs = line.timeMs + (cumulative / totalWeight) * duration;
    cumulative += weights[i];
    return { word, startMs };
  });
}

function LyricLineWords({ line, nextLineTimeMs, elapsedMs }) {
  const timings = getWordTimings(line, nextLineTimeMs);
  let activeWordIndex = -1;
  for (let i = 0; i < timings.length; i++) {
    if (timings[i].startMs <= elapsedMs) activeWordIndex = i;
    else break;
  }

  return timings.map(({ word }, i) => (
    <span
      key={i}
      className={i < activeWordIndex ? 'word sung' : i === activeWordIndex ? 'word active' : 'word upcoming'}
    >
      {word}{' '}
    </span>
  ));
}

export default function KaraokeView({ track, isPlaying, receivedAt, lyrics, lyricsLoading }) {
  const elapsedMs = useElapsedMs(track, isPlaying, receivedAt);
  const hasSynced = lyrics?.found && lyrics.synced && lyrics.lines.length > 0;
  const activeIndex = hasSynced ? findActiveIndex(lyrics.lines, elapsedMs) : -1;

  const anchorIndex = Math.max(activeIndex, 0);
  const windowStart = Math.max(0, anchorIndex - LINES_BEFORE);
  const windowEnd = hasSynced ? Math.min(lyrics.lines.length, anchorIndex + LINES_AFTER + 1) : 0;
  const visibleLines = hasSynced ? lyrics.lines.slice(windowStart, windowEnd) : [];

  if (!track) {
    return (
      <div className="karaoke-view empty-state">
        <p>No hay nada sonando en Spotify ahora mismo.</p>
        <p className="hint">Poné play en alguna canción y esto se actualiza solo.</p>
      </div>
    );
  }

  return (
    <div className="karaoke-view">
      <div className="now-playing-header">
        {track.albumArt && <img src={track.albumArt} alt={track.album} className="album-art" />}
        <div className="track-meta">
          <h2>{track.title}</h2>
          <p>{track.artist}</p>
        </div>
      </div>

      <div className="lyrics-panel">
        {lyricsLoading && <p className="hint">Buscando letra…</p>}

        {!lyricsLoading && lyrics && !lyrics.found && (
          <p className="hint">No se encontró letra para esta canción.</p>
        )}

        {!lyricsLoading && hasSynced && (
          <div className="lyrics-lines">
            {visibleLines.map((line, j) => {
              const i = windowStart + j;
              let stateClass = 'upcoming';
              if (i < activeIndex) stateClass = 'past';
              if (i === activeIndex) stateClass = 'active';
              return (
                <p key={`${line.timeMs}-${i}`} className={`lyric-line ${stateClass}`}>
                  {i === activeIndex ? (
                    <LyricLineWords
                      line={line}
                      nextLineTimeMs={lyrics.lines[i + 1]?.timeMs}
                      elapsedMs={elapsedMs}
                    />
                  ) : (
                    line.text || ' '
                  )}
                </p>
              );
            })}
          </div>
        )}

        {!lyricsLoading && lyrics?.found && !hasSynced && lyrics.plainLyrics && (
          <pre className="plain-lyrics">{lyrics.plainLyrics}</pre>
        )}
      </div>
    </div>
  );
}
