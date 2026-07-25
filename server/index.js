import 'dotenv/config';
import express from 'express';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import {
  createAuthorizeUrl,
  isValidState,
  exchangeCodeForTokens,
  getCurrentlyPlaying,
  isLoggedIn,
  logout,
} from './spotify.js';
import { fetchLyrics } from './lyrics.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8888;
const CLIENT_URL = process.env.CLIENT_URL || 'http://127.0.0.1:5173';

const app = express();

app.get('/api/auth-status', (_req, res) => {
  res.json({ loggedIn: isLoggedIn() });
});

app.get('/login', (_req, res) => {
  res.redirect(createAuthorizeUrl());
});

app.get('/callback', async (req, res) => {
  const { code, state, error } = req.query;

  if (error) return res.redirect(`${CLIENT_URL}/?error=${encodeURIComponent(error)}`);
  if (!isValidState(state)) return res.redirect(`${CLIENT_URL}/?error=invalid_state`);

  try {
    await exchangeCodeForTokens(code);
    res.redirect(CLIENT_URL);
  } catch (err) {
    console.error(err);
    res.redirect(`${CLIENT_URL}/?error=token_exchange_failed`);
  }
});

app.post('/api/logout', (_req, res) => {
  logout();
  res.json({ ok: true });
});

app.get('/api/now-playing', async (_req, res) => {
  try {
    const data = await getCurrentlyPlaying();
    res.json(data);
  } catch (err) {
    if (err.message === 'NOT_LOGGED_IN') return res.status(401).json({ error: 'NOT_LOGGED_IN' });
    console.error(err);
    res.status(502).json({ error: 'SPOTIFY_ERROR' });
  }
});

app.get('/api/lyrics', async (req, res) => {
  const { artist, title, album, durationMs } = req.query;
  if (!artist || !title) return res.status(400).json({ error: 'MISSING_PARAMS' });

  try {
    const data = await fetchLyrics({
      artist,
      title,
      album,
      durationSec: durationMs ? Number(durationMs) / 1000 : undefined,
    });
    res.json(data);
  } catch (err) {
    console.error(err);
    res.status(502).json({ error: 'LYRICS_ERROR' });
  }
});

// En producción, servir el build del frontend
const clientDist = join(__dirname, '..', 'client', 'dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/(.*)/, (_req, res) => res.sendFile(join(clientDist, 'index.html')));
}

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://127.0.0.1:${PORT}`);
});
