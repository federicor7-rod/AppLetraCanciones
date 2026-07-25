export default function LoginScreen({ error }) {
  return (
    <div className="login-screen">
      <h1>Letras Canciones</h1>
      <p>Conectá tu cuenta de Spotify para ver la letra en modo karaoke de lo que estés escuchando.</p>
      {error && <p className="error-message">Hubo un problema al conectar: {error}</p>}
      <a className="login-button" href="/login">
        Conectar con Spotify
      </a>
    </div>
  );
}
