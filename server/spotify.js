import { randomBytes } from 'node:crypto';
import { saveRefreshToken, loadRefreshToken, clearRefreshToken } from './tokenStore.js';

const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const CURRENTLY_PLAYING_URL = 'https://api.spotify.com/v1/me/player/currently-playing';
const SCOPES = ['user-read-currently-playing', 'user-read-playback-state'].join(' ');

let pendingState = null;
let cachedAccessToken = null;
let cachedAccessTokenExpiresAt = 0; // epoch ms

function basicAuthHeader() {
  const raw = `${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`;
  return `Basic ${Buffer.from(raw).toString('base64')}`;
}

export function createAuthorizeUrl() {
  pendingState = randomBytes(16).toString('hex');
  const params = new URLSearchParams({
    client_id: process.env.SPOTIFY_CLIENT_ID,
    response_type: 'code',
    redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
    scope: SCOPES,
    state: pendingState,
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

export function isValidState(state) {
  return Boolean(state) && state === pendingState;
}

export async function exchangeCodeForTokens(code) {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: basicAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (!res.ok) {
    throw new Error(`Spotify token exchange failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  saveRefreshToken(data.refresh_token);
  cachedAccessToken = data.access_token;
  cachedAccessTokenExpiresAt = Date.now() + data.expires_in * 1000 - 10_000;
  return data;
}

async function refreshAccessToken() {
  const refreshToken = loadRefreshToken();
  if (!refreshToken) throw new Error('NOT_LOGGED_IN');

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: {
      Authorization: basicAuthHeader(),
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body,
  });

  if (res.status === 400 || res.status === 401) {
    clearRefreshToken();
    throw new Error('NOT_LOGGED_IN');
  }
  if (!res.ok) {
    throw new Error(`Spotify token refresh failed: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  cachedAccessToken = data.access_token;
  cachedAccessTokenExpiresAt = Date.now() + data.expires_in * 1000 - 10_000;
  if (data.refresh_token) saveRefreshToken(data.refresh_token);
  return cachedAccessToken;
}

async function getValidAccessToken() {
  if (cachedAccessToken && Date.now() < cachedAccessTokenExpiresAt) {
    return cachedAccessToken;
  }
  return refreshAccessToken();
}

export function isLoggedIn() {
  return Boolean(loadRefreshToken());
}

export function logout() {
  clearRefreshToken();
  cachedAccessToken = null;
  cachedAccessTokenExpiresAt = 0;
}

export async function getCurrentlyPlaying() {
  const accessToken = await getValidAccessToken();
  const res = await fetch(CURRENTLY_PLAYING_URL, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (res.status === 204) return { isPlaying: false, track: null };
  if (res.status === 401) throw new Error('NOT_LOGGED_IN');
  if (!res.ok) throw new Error(`Spotify now-playing failed: ${res.status} ${await res.text()}`);

  const data = await res.json();
  if (!data || !data.item) return { isPlaying: false, track: null };

  return {
    isPlaying: data.is_playing,
    serverTime: Date.now(),
    track: {
      id: data.item.id,
      title: data.item.name,
      artist: data.item.artists.map((a) => a.name).join(', '),
      album: data.item.album?.name ?? '',
      albumArt: data.item.album?.images?.[0]?.url ?? null,
      durationMs: data.item.duration_ms,
      progressMs: data.progress_ms,
    },
  };
}
