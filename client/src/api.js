export async function getAuthStatus() {
  const res = await fetch('/api/auth-status');
  return res.json();
}

export async function getNowPlaying() {
  const res = await fetch('/api/now-playing');
  if (res.status === 401) return { loggedOut: true };
  if (!res.ok) throw new Error('now-playing request failed');
  return res.json();
}

export async function getLyrics({ artist, title, album, durationMs }) {
  const params = new URLSearchParams({ artist, title });
  if (album) params.set('album', album);
  if (durationMs) params.set('durationMs', String(durationMs));
  const res = await fetch(`/api/lyrics?${params.toString()}`);
  if (!res.ok) throw new Error('lyrics request failed');
  return res.json();
}

export async function logout() {
  const res = await fetch('/api/logout', { method: 'POST' });
  return res.json();
}
