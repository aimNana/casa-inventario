import React from 'react';
import { ArrowRightLeft, Bell, Home, Sparkles, X } from 'lucide-react';
import { WHATS_NEW_ITEMS, WhatsNewEntry } from '../data/whatsNew';

interface WhatsNewModalProps {
  onClose: () => void;
}

const renderEntryIcon = (icon: WhatsNewEntry['icon']) => {
  switch (icon) {
    case 'bell':
      return <Bell size={18} />;
    case 'move':
      return <ArrowRightLeft size={18} />;
    case 'home':
      return <Home size={18} />;
  }
};

export const WhatsNewModal: React.FC<WhatsNewModalProps> = ({ onClose }) => {
  return (
    <div
      className="sheet-backdrop sheet-backdrop--center"
      role="dialog"
      aria-modal="true"
      aria-label="Novità in Casamia"
    >
      <div className="tutorial-card whats-new-card">
        <div className="tutorial-top-row">
          <span className="whats-new-pill">
            <Sparkles size={13} /> Novità
          </span>
          <button
            type="button"
            className="tutorial-skip-btn"
            onClick={onClose}
            aria-label="Chiudi novità"
          >
            <X size={14} />
          </button>
        </div>

        <h2 className="tutorial-title">Cosa c&apos;è di nuovo in Casamia</h2>
        <p className="whats-new-lead">
          Ecco le ultime migliorie pronte da usare subito:
        </p>

        <div className="whats-new-list">
          {WHATS_NEW_ITEMS.map((entry) => (
            <div key={entry.id} className="whats-new-row">
              <div className={`whats-new-icon whats-new-icon--${entry.accent}`}>
                {renderEntryIcon(entry.icon)}
              </div>
              <div className="whats-new-body">
                <strong>{entry.title}</strong>
                <p>{entry.description}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="tutorial-actions">
          <button
            type="button"
            className="btn btn--primary btn--gradient btn--grow"
            onClick={onClose}
          >
            Ho capito
          </button>
        </div>
      </div>
    </div>
  );
};
