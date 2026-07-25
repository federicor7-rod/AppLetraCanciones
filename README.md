# Letras Canciones — Karaoke con Spotify

Muestra en tiempo real la letra sincronizada (estilo karaoke) de lo que estés escuchando en Spotify.

- Backend: Node/Express — maneja el login con Spotify y expone `/api/now-playing` y `/api/lyrics`.
- Frontend: React + Vite — hace polling de la canción actual y resalta la línea correspondiente.
- Letras: [LRCLIB](https://lrclib.net) (gratis, sin API key).

## 1. Crear la app en Spotify

1. Andá a https://developer.spotify.com/dashboard y logueate con tu cuenta de Spotify.
2. "Create app". Nombre y descripción los que quieras.
3. En **Redirect URIs** agregá exactamente: `http://127.0.0.1:8888/callback`
4. Guardá. Entrá a "Settings" de la app y copiá el **Client ID** y el **Client Secret**.

## 2. Configurar variables de entorno

```bash
cd server
cp .env.example .env
```

Editá `server/.env` y completá `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET` con los valores del paso 1.

## 3. Instalar dependencias

Desde la raíz del proyecto:

```bash
npm install
npm run install:all
```

## 4. Correr la app

```bash
npm run dev
```

Esto levanta el backend en `http://127.0.0.1:8888` y el frontend en `http://127.0.0.1:5173`.

Abrí `http://127.0.0.1:5173`, hacé clic en "Conectar con Spotify", autorizá la app, y listo. Poné play en Spotify y la letra va a aparecer sincronizada.

## Notas

- La sesión de Spotify (refresh token) queda guardada en `server/.data/tokens.json`, así que no hace falta loguearse cada vez que reiniciás el servidor.
- Si una canción no tiene letra sincronizada en LRCLIB, se muestra la letra simple sin resaltado, o un aviso si no se encuentra letra.
- Esta app está pensada para un solo usuario.

## 5. Publicar en Render (para probar desde el celular)

El repo incluye `render.yaml`, así que Render configura todo solo (build + start) al crear el servicio como "Blueprint".

1. **Subí el proyecto a GitHub** (si no lo hiciste todavía): creá un repo vacío en https://github.com/new y avisame para pushear, o hacelo vos mismo.
2. Andá a https://dashboard.render.com, logueate (podés usar tu cuenta de GitHub) y hacé clic en **New +** → **Blueprint**.
3. Elegí el repo `Letras Canciones` recién subido. Render va a leer `render.yaml` y proponer un servicio web llamado `letras-canciones` (plan Free).
4. Antes de crear el servicio, Render te va a pedir completar las variables de entorno marcadas como manuales:
   - `SPOTIFY_CLIENT_ID` y `SPOTIFY_CLIENT_SECRET`: los mismos valores de tu `server/.env`.
   - `SPOTIFY_REDIRECT_URI` y `CLIENT_URL`: dejalos vacíos por ahora, los completamos en el paso 6 (todavía no sabemos la URL pública).
5. Creá el servicio. Render va a buildear y deployar — al terminar te da una URL pública tipo `https://letras-canciones-xxxx.onrender.com`.
6. Con esa URL:
   - En el dashboard de Render, en **Environment**, completá:
     - `SPOTIFY_REDIRECT_URI` = `https://letras-canciones-xxxx.onrender.com/callback`
     - `CLIENT_URL` = `https://letras-canciones-xxxx.onrender.com`
   - En https://developer.spotify.com/dashboard → tu app → **Settings** → **Redirect URIs**, agregá esa misma URL de callback (podés dejar también la de `127.0.0.1` para seguir usando la app en local).
   - Guardá los cambios; Render va a reiniciar el servicio solo.
7. Abrí la URL de Render desde el celular, conectá con Spotify, y listo.

**Importante — plan gratuito de Render:**
- El servicio se "duerme" tras ~15 minutos sin tráfico y tarda unos segundos en despertar en la siguiente visita.
- Cada vez que se reinicia (por inactividad o por un nuevo deploy), se pierde `server/.data/tokens.json` porque el disco es efímero en el plan free. Vas a tener que volver a conectar con Spotify después de cada "sueño". Para uso personal esporádico esto no suele ser un problema; si te resulta molesto, se puede migrar el guardado del token a un servicio externo (ej. Upstash Redis) más adelante.
