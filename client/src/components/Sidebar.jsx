export default function Sidebar({ isOpen, onClose, loggedIn, onConnect, onDisconnect, mode, onModeChange }) {
  return (
    <>
      <div className={isOpen ? 'sidebar-backdrop open' : 'sidebar-backdrop'} onClick={onClose} />

      <aside className={isOpen ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-section">
          {loggedIn ? (
            <button className="sidebar-button danger" onClick={onDisconnect}>
              Desconectar
            </button>
          ) : (
            <button className="sidebar-button primary" onClick={onConnect}>
              Conectar
            </button>
          )}
        </div>

        <div className="sidebar-section">
          <p className="sidebar-label">Modo</p>
          <div className="mode-options">
            <button
              className={mode === 'lyrics' ? 'mode-option selected' : 'mode-option'}
              onClick={() => onModeChange('lyrics')}
            >
              Letra
            </button>
            <button
              className={mode === 'lyrics-translation' ? 'mode-option selected' : 'mode-option'}
              onClick={() => onModeChange('lyrics-translation')}
            >
              Letra y Traducción
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
