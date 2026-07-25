const GET_URL = 'https://lrclib.net/api/get';
const SEARCH_URL = 'https://lrclib.net/api/search';
const LINE_RE = /\[(\d{2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

export function parseLRC(lrcText) {
  if (!lrcText) return [];
  const lines = [];
  for (const rawLine of lrcText.split('\n')) {
    const matches = [...rawLine.matchAll(LINE_RE)];
    if (matches.length === 0) continue;
    const text = rawLine.replace(LINE_RE, '').trim();
    for (const m of matches) {
      const minutes = Number(m[1]);
      const seconds = Number(m[2]);
      const fraction = m[3] ? Number(m[3].padEnd(3, '0')) : 0;
      const timeMs = minutes * 60_000 + seconds * 1000 + fraction;
      lines.push({ timeMs, text });
    }
  }
  return lines.sort((a, b) => a.timeMs - b.timeMs);
}

async function directGet({ artist, title, album, durationSec }) {
  const params = new URLSearchParams({ artist_name: artist, track_name: title });
  if (album) params.set('album_name', album);
  if (durationSec) params.set('duration', String(Math.round(durationSec)));

  const res = await fetch(`${GET_URL}?${params.toString()}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`LRCLIB get failed: ${res.status}`);
  return res.json();
}

async function searchFallback({ artist, title, durationSec }) {
  const params = new URLSearchParams({ artist_name: artist, track_name: title });
  const res = await fetch(`${SEARCH_URL}?${params.toString()}`);
  if (!res.ok) return null;
  const results = await res.json();
  if (!Array.isArray(results) || results.length === 0) return null;

  const withSynced = results.filter((r) => r.syncedLyrics);
  const candidates = withSynced.length > 0 ? withSynced : results;

  if (durationSec) {
    candidates.sort((a, b) => Math.abs(a.duration - durationSec) - Math.abs(b.duration - durationSec));
  }
  return candidates[0] ?? null;
}

export async function fetchLyrics({ artist, title, album, durationSec }) {
  let result = await directGet({ artist, title, album, durationSec });
  if (!result) result = await searchFallback({ artist, title, durationSec });
  if (!result) return { found: false };

  const synced = parseLRC(result.syncedLyrics);
  return {
    found: true,
    synced: synced.length > 0,
    lines: synced,
    plainLyrics: result.plainLyrics ?? null,
  };
}
