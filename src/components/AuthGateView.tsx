import React from 'react';
import { Home, LogIn, ShieldAlert, Smartphone } from 'lucide-react';

interface AuthGateViewProps {
  mode: 'signed-out' | 'unauthorized';
  userEmail?: string | null;
  authBusy: boolean;
  errorMessage?: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onUseLocalOnly: () => void;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  mode,
  userEmail,
  authBusy,
  errorMessage,
  onGoogleSignIn,
  onSignOut,
  onUseLocalOnly
}) => {
  return (
    <div className="auth-gate-shell">
      <div className="auth-gate-card">
        <div className="auth-logo-badge">
          {mode === 'unauthorized' ? <ShieldAlert size={34} /> : <Home size={34} />}
        </div>

        {mode === 'unauthorized' ? (
          <>
            <h1>Accesso non autorizzato</h1>
            <p>
              Hai effettuato l&apos;accesso con <strong>{userEmail ?? 'questo account'}</strong>,
              che non è tra le due email autorizzate per questa casa privata.
            </p>
            <p className="auth-hint">
              Controlla di aver scelto l&apos;account Google giusto oppure verifica le regole su
              Firebase Console (email tutte in minuscolo).
            </p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={onSignOut}
              disabled={authBusy}
            >
              Cambia account Google
            </button>
          </>
        ) : (
          <>
            <h1>Casa Mia</h1>
            <p>
              Accedi con il tuo account Google per sincronizzare inventario, ripiani e lista della
              spesa tra entrambi i telefoni, anche offline.
            </p>

            {errorMessage && <p className="auth-error-box">{errorMessage}</p>}

            <button
              type="button"
              className="btn btn--primary"
              onClick={onGoogleSignIn}
              disabled={authBusy}
            >
              <LogIn size={18} />
              {authBusy ? 'Accesso in corso...' : 'Accedi con Google'}
            </button>

            <button
              type="button"
              className="text-link-btn auth-local-btn"
              onClick={onUseLocalOnly}
            >
              <Smartphone size={14} />
              Continua solo su questo dispositivo (senza sync)
            </button>
          </>
        )}
      </div>
    </div>
  );
};
