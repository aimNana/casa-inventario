import React, { useState } from 'react';
import {
  Bell,
  BookOpen,
  Cloud,
  CloudOff,
  Download,
  FileText,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sun,
  Upload
} from 'lucide-react';
import { SyncStatus } from '../services/firestoreSync';
import { ThemePreference } from '../storage/localStore';
import { CasaMiaBackup, parseBackupFileText } from '../utils/backup';

interface SettingsViewProps {
  householdLabel: string;
  user: {
    displayName: string | null;
    email: string | null;
    photoURL: string | null;
  } | null;
  localOnlyMode: boolean;
  syncStatus: SyncStatus;
  themePreference: ThemePreference;
  stats: {
    locations: number;
    items: number;
    shopping: number;
    barcodes: number;
    lowStockMonitored: number;
  };
  onChangeTheme: (pref: ThemePreference) => void;
  onOpenMinStockManager: () => void;
  onOpenTutorial: () => void;
  onExportBackup: () => void;
  onImportBackup: (backup: CasaMiaBackup, mode: 'replace' | 'merge') => void;
  canInstallPwa: boolean;
  onInstallPwa: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onResetDemo: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  householdLabel,
  user,
  localOnlyMode,
  syncStatus,
  themePreference,
  stats,
  onChangeTheme,
  onOpenMinStockManager,
  onOpenTutorial,
  onExportBackup,
  onImportBackup,
  canInstallPwa,
  onInstallPwa,
  onSignIn,
  onSignOut,
  onResetDemo
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingBackup, setPendingBackup] = useState<CasaMiaBackup | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);

  const syncLabel =
    localOnlyMode || !user
      ? 'Solo locale (questo telefono)'
      : syncStatus === 'pending'
        ? 'Modifiche in attesa di rete...'
        : syncStatus === 'offline'
          ? 'Offline (salvato sul telefono)'
          : 'Sincronizzato in tempo reale';

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBackupError(null);
    try {
      const text = await file.text();
      const parsed = parseBackupFileText(text);
      setPendingBackup(parsed);
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : 'Impossibile leggere il backup.'
      );
      setPendingBackup(null);
    }
  };

  return (
    <div className="settings-view">
      <header className="top-header">
        <div>
          <span className="eyebrow">{householdLabel}</span>
          <h1 className="page-title">Opzioni</h1>
        </div>
      </header>

      {/* Account & Sync */}
      <section className="settings-card">
        <div className="settings-sync-row">
          <div className="settings-sync-badge">
            {localOnlyMode || !user || syncStatus === 'offline' ? (
              <CloudOff size={18} />
            ) : syncStatus === 'pending' ? (
              <RefreshCw size={18} className="spin-icon" />
            ) : (
              <Cloud size={18} />
            )}
            <span>{syncLabel}</span>
          </div>
        </div>

        {user ? (
          <div className="account-row">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName ?? 'Profilo'}
                className="account-avatar"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="account-avatar account-avatar--fallback">
                {(user.email ?? 'U')[0].toUpperCase()}
              </div>
            )}
            <div className="account-info">
              <strong>{user.displayName ?? 'Account Google'}</strong>
              <span>{user.email}</span>
            </div>
            <button type="button" className="pill-action" onClick={onSignOut}>
              <LogOut size={15} />
              Esci
            </button>
          </div>
        ) : (
          <div className="account-row">
            <div className="account-info">
              <strong>Modalità solo locale attiva</strong>
              <span>Accedi con Google per condividere i dati tra due telefoni.</span>
            </div>
            <button type="button" className="pill-action pill-action--primary" onClick={onSignIn}>
              <LogIn size={15} />
              Accedi
            </button>
          </div>
        )}
      </section>

      {/* Install PWA Prompt (shown when supported by browser/Android) */}
      {canInstallPwa && (
        <section className="settings-card">
          <h2 className="section-heading">Installa su telefono</h2>
          <p className="settings-subtext">
            Aggiungi Casamia alla schermata Home per aprirla a tutto schermo come una vera app.
          </p>
          <button type="button" className="btn btn--primary" onClick={onInstallPwa}>
            <Smartphone size={17} />
            Installa app su questo dispositivo
          </button>
        </section>
      )}

      {/* Low-stock bulk manager */}
      <section className="settings-card">
        <h2 className="section-heading">Avvisi scorta minima</h2>
        <p className="settings-subtext">
          Scegli rapidamente per quali prodotti ricevere un avviso in Home quando scendono sotto la soglia ({stats.lowStockMonitored} {stats.lowStockMonitored === 1 ? 'attivo' : 'attivi'}).
        </p>
        <button type="button" className="btn btn--secondary" onClick={onOpenMinStockManager}>
          <Bell size={17} />
          Gestisci scorte minime
        </button>
      </section>

      {/* Help & Guide */}
      <section className="settings-card">
        <h2 className="section-heading">Guida e aiuto</h2>
        <p className="settings-subtext">
          Rivedi le schermate introduttive dell&apos;app oppure apri il manuale utente illustrato.
        </p>
        <div className="backup-actions-row">
          <button
            type="button"
            className="btn btn--secondary btn--sm btn--grow"
            onClick={onOpenTutorial}
          >
            <BookOpen size={16} />
            Guida rapida
          </button>
          <a
            href="./manuale-casamia.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn--secondary btn--sm btn--grow"
          >
            <FileText size={16} />
            Manuale PDF
          </a>
        </div>
      </section>

      {/* Theme Selector */}
      <section className="settings-card">
        <h2 className="section-heading">Aspetto e modalità oscura</h2>
        <div
          className="theme-slider"
          role="radiogroup"
          aria-label="Modalità aspetto"
        >
          <div
            className="theme-slider-thumb"
            style={{
              transform: `translateX(${
                themePreference === 'auto'
                  ? '0%'
                  : themePreference === 'light'
                    ? '100%'
                    : '200%'
              })`
            }}
            aria-hidden="true"
          />
          <button
            type="button"
            role="radio"
            aria-checked={themePreference === 'auto'}
            className={`theme-slider-btn ${
              themePreference === 'auto' ? 'theme-slider-btn--active' : ''
            }`}
            onClick={() => onChangeTheme('auto')}
          >
            <Monitor size={15} />
            <span>Auto</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={themePreference === 'light'}
            className={`theme-slider-btn ${
              themePreference === 'light' ? 'theme-slider-btn--active' : ''
            }`}
            onClick={() => onChangeTheme('light')}
          >
            <Sun size={15} />
            <span>Chiara</span>
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={themePreference === 'dark'}
            className={`theme-slider-btn ${
              themePreference === 'dark' ? 'theme-slider-btn--active' : ''
            }`}
            onClick={() => onChangeTheme('dark')}
          >
            <Moon size={15} />
            <span>Scura</span>
          </button>
        </div>
      </section>

      {/* Backup Export & Import */}
      <section className="settings-card">
        <h2 className="section-heading">Backup esportabile e reimportabile</h2>
        <p className="settings-subtext">
          Salva una copia completa di luoghi, prodotti, foto, scadenze, lista spesa e codici a
          barre in un file <code>.json</code>.
        </p>

        <div className="backup-actions-row">
          <button
            type="button"
            className="btn btn--primary btn--sm btn--grow"
            onClick={onExportBackup}
          >
            <Download size={16} />
            Esporta backup
          </button>

          <label className="btn btn--secondary btn--sm btn--grow backup-import-label">
            <Upload size={16} />
            <span>Importa backup</span>
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => void handleFileSelect(e)}
              hidden
            />
          </label>
        </div>

        {backupError && <p className="auth-error-box">{backupError}</p>}

        {pendingBackup && (
          <div className="backup-confirm-box">
            <p>
              Trovato backup del{' '}
              <strong>
                {new Date(pendingBackup.exportedAt).toLocaleDateString('it-IT')}
              </strong>
              : {pendingBackup.locations.length} luoghi, {pendingBackup.items.length} prodotti,{' '}
              {pendingBackup.shoppingList.length} in lista spesa.
            </p>
            <div className="backup-confirm-buttons">
              <button
                type="button"
                className="btn btn--primary btn--sm btn--grow"
                onClick={() => {
                  onImportBackup(pendingBackup, 'merge');
                  setPendingBackup(null);
                }}
              >
                Unisci ai dati attuali
              </button>
              <button
                type="button"
                className="btn btn--danger btn--sm btn--grow"
                onClick={() => {
                  onImportBackup(pendingBackup, 'replace');
                  setPendingBackup(null);
                }}
              >
                Sostituisci tutto
              </button>
            </div>
            <button
              type="button"
              className="text-link-btn"
              onClick={() => setPendingBackup(null)}
            >
              Annulla importazione
            </button>
          </div>
        )}
      </section>

      {/* Household Summary */}
      <section className="settings-card">
        <h2 className="section-heading">Riepilogo casa</h2>
        <div className="stats-grid">
          <div className="stat-box">
            <strong>{stats.locations}</strong>
            <span>Luoghi</span>
          </div>
          <div className="stat-box">
            <strong>{stats.items}</strong>
            <span>Prodotti</span>
          </div>
          <div className="stat-box">
            <strong>{stats.shopping}</strong>
            <span>Da riprendere</span>
          </div>
          <div className="stat-box">
            <strong>{stats.barcodes}</strong>
            <span>Codici salvati</span>
          </div>
        </div>
        <p className="settings-note">
          <ShieldCheck size={15} />
          Solo i due account Google autorizzati nelle regole Firebase possono leggere e modificare
          questa casa.
        </p>
      </section>

      {/* Reset Demo (visible only in local dev server) */}
      {import.meta.env.DEV && (
        <section className="settings-card">
          <h2 className="section-heading">Manutenzione</h2>
          {!confirmReset ? (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={16} />
              Ripristina dati iniziali di esempio
            </button>
          ) : (
            <div className="reset-confirm-row">
              <button
                type="button"
                className="btn btn--danger btn--grow"
                onClick={() => {
                  setConfirmReset(false);
                  onResetDemo();
                }}
              >
                Sì, sostituisci tutto con l&apos;esempio
              </button>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => setConfirmReset(false)}
              >
                Annulla
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
