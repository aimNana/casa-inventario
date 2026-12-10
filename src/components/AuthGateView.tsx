import React from 'react';
import { LogIn, ShieldAlert, Smartphone } from 'lucide-react';

interface AuthGateViewProps {
  mode: 'signed-out' | 'unauthorized';
  userEmail?: string | null;
  authBusy: boolean;
  errorMessage?: string | null;
  onGoogleSignIn: () => void;
  onSignOut: () => void;
  onUseLocalOnly: () => void;
}

const LoginHeroIllustration: React.FC = () => (
  <svg viewBox="0 0 180 120" className="auth-hero-svg" aria-hidden="true">
    <circle cx="62" cy="64" r="42" fill="#CBEAFE" opacity="0.78" />
    <circle cx="120" cy="60" r="38" fill="#FED7AA" opacity="0.78" />
    <circle cx="92" cy="36" r="24" fill="#E9D5FF" opacity="0.65" />
    <path d="M22 28 L25 34 L31 37 L25 40 L22 46 L19 40 L13 37 L19 34 Z" fill="#8B5CF6" />
    <path d="M156 26 L158 31 L163 33 L158 35 L156 40 L154 35 L149 33 L154 31 Z" fill="#EC4899" />
    <circle cx="152" cy="88" r="3.5" fill="#0D9488" />
    <circle cx="28" cy="92" r="3" fill="#F97316" />

    {/* Mini Fridge */}
    <rect x="40" y="24" width="44" height="72" rx="11" fill="#FFFFFF" stroke="#2563EB" strokeWidth="2.8" />
    <line x1="40" y1="47" x2="84" y2="47" stroke="#2563EB" strokeWidth="2.4" />
    <line x1="74" y1="33" x2="74" y2="40" stroke="#8B5CF6" strokeWidth="2.8" strokeLinecap="round" />
    <line x1="74" y1="56" x2="74" y2="69" stroke="#8B5CF6" strokeWidth="2.8" strokeLinecap="round" />
    <rect x="47" y="56" width="10" height="12" rx="3" fill="#BFDBFE" stroke="#2563EB" strokeWidth="1.8" />
    <circle cx="64" cy="62" r="4.5" fill="#FCA5A5" stroke="#EC4899" strokeWidth="1.8" />

    {/* Mini Pantry */}
    <rect x="92" y="28" width="48" height="68" rx="9" fill="#FFFFFF" stroke="#EA580C" strokeWidth="2.8" />
    <line x1="94" y1="51" x2="138" y2="51" stroke="#EA580C" strokeWidth="2.4" />
    <line x1="94" y1="73" x2="138" y2="73" stroke="#EA580C" strokeWidth="2.4" />
    <rect x="100" y="34" width="11" height="14" rx="3" fill="#FDE68A" stroke="#D97706" strokeWidth="1.8" />
    <rect x="116" y="37" width="14" height="11" rx="3" fill="#FBCFE8" stroke="#DB2777" strokeWidth="1.8" />
    <rect x="102" y="57" width="12" height="13" rx="3" fill="#A7F3D0" stroke="#059669" strokeWidth="1.8" />
    <circle cx="124" cy="63" r="5" fill="#FED7AA" stroke="#EA580C" strokeWidth="1.8" />
  </svg>
);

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
        {mode === 'unauthorized' ? (
          <div className="auth-logo-badge">
            <ShieldAlert size={34} />
          </div>
        ) : (
          <LoginHeroIllustration />
        )}

        {mode === 'unauthorized' ? (
          <>
            <h1>Accesso non autorizzato</h1>
            <p>
              Hai effettuato l&apos;accesso con <strong>{userEmail ?? 'questo account'}</strong>,
              che non è tra le email autorizzate per accedere all&apos;inventario.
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
            <h1>Cosa c&apos;è in Casa?</h1>
            <p>
              Tieni d&apos;occhio frigo, dispensa e lista spesa — sempre sincronizzati tra voi,
              anche offline.
            </p>

            {errorMessage && <p className="auth-error-box">{errorMessage}</p>}

            <button
              type="button"
              className="btn btn--primary btn--gradient"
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
