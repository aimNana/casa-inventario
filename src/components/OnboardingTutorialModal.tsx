import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowRightLeft,
  Bell,
  CloudOff,
  LayoutGrid,
  QrCode,
  ShoppingBasket,
  X
} from 'lucide-react';

interface OnboardingTutorialModalProps {
  householdLabel: string;
  onFinish: () => void;
}

interface TutorialSlide {
  id: string;
  badge: string;
  title: string;
  description: string;
  tip: string;
  accent: 'blue' | 'pink' | 'purple' | 'mint';
  renderArt: () => React.ReactNode;
}

const SLIDES: TutorialSlide[] = [
  {
    id: 'luoghi',
    badge: '1 di 4 · I tuoi luoghi',
    title: 'La casa divisa in ripiani',
    description:
      'Apri Frigo, Freezer, Dispensa o creane di nuovi: ogni ripiano ti mostra subito quanti prodotti contiene senza doverlo aprire.',
    tip: 'Tocca un ripiano per aggiungere al volo dalla barra in basso.',
    accent: 'blue',
    renderArt: () => (
      <div className="tutorial-art tutorial-art--blue" aria-hidden="true">
        <div className="tutorial-mini-card">
          <LayoutGrid size={22} />
          <div>
            <strong>Frigo · Ripiano alto</strong>
            <span>2 prodotti · Latte ×2 · Burro ×1</span>
          </div>
        </div>
        <div className="tutorial-mini-card tutorial-mini-card--sub">
          <span className="tutorial-mini-dot tutorial-mini-dot--orange" />
          <div>
            <strong>Dispensa · Scorte</strong>
            <span>4 ripiani personalizzabili</span>
          </div>
        </div>
      </div>
    )
  },
  {
    id: 'aggiungi',
    badge: '2 di 4 · Inserimento rapido',
    title: 'Riempi casa in pochi minuti',
    description:
      'Premi il tasto + al centro per scansionare i codici a barre (anche in modalità raffica), incollare una lista intera o usare i prodotti Comuni.',
    tip: 'Se un codice non viene trovato, scrivi il nome una volta sola: la volta dopo lo riconoscono entrambi i telefoni.',
    accent: 'pink',
    renderArt: () => (
      <div className="tutorial-art tutorial-art--pink" aria-hidden="true">
        <div className="tutorial-pills-showcase">
          <span className="tutorial-demo-pill tutorial-demo-pill--primary">
            <QrCode size={15} /> Scanner + Raffica
          </span>
          <span className="tutorial-demo-pill">Lista veloce (più righe)</span>
          <span className="tutorial-demo-pill">Comuni in 1 tap</span>
        </div>
      </div>
    )
  },
  {
    id: 'spesa-sposta',
    badge: '3 di 4 · Spesa, scorte e sposta',
    title: 'Da zero alla lista in un tap',
    description:
      'Quando scendi a 0 con − il prodotto passa da solo in Da riprendere ricordando dov’era. Con ⇄ sposti un barattolo aperto dalla dispensa al frigo.',
    tip: 'Puoi anche attivare una scorta minima su un prodotto per ricevere un avviso in Home prima che finisca.',
    accent: 'purple',
    renderArt: () => (
      <div className="tutorial-art tutorial-art--purple" aria-hidden="true">
        <div className="tutorial-gesture-row">
          <span className="tutorial-chip-action">
            <ShoppingBasket size={14} /> − sull&apos;ultimo → Spesa
          </span>
          <span className="tutorial-chip-action">
            <ArrowRightLeft size={14} /> Sposta solo 1
          </span>
          <span className="tutorial-chip-action">
            <Bell size={14} /> Avvisi scorta
          </span>
        </div>
      </div>
    )
  },
  {
    id: 'offline',
    badge: '4 di 4 · Sempre sincronizzata',
    title: 'Funziona anche senza campo',
    description:
      'In cantina o al supermercato senza internet puoi controllare, spuntare e modificare tutto: appena torna la rete le modifiche si allineano da sole.',
    tip: 'Il gesto Indietro del telefono torna su di un livello e chiede conferma prima di uscire.',
    accent: 'mint',
    renderArt: () => (
      <div className="tutorial-art tutorial-art--mint" aria-hidden="true">
        <div className="tutorial-mini-card">
          <CloudOff size={22} />
          <div>
            <strong>Offline → Sincronizzato</strong>
            <span>Salvataggio locale + cloud automatico</span>
          </div>
        </div>
      </div>
    )
  }
];

export const OnboardingTutorialModal: React.FC<OnboardingTutorialModalProps> = ({
  householdLabel,
  onFinish
}) => {
  const [stepIndex, setStepIndex] = useState(0);
  const touchStartXRef = useRef<number | null>(null);

  const current = SLIDES[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === SLIDES.length - 1;

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX !== 'number') return;
    const dx = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (dx < -45 && !isLast) {
      setStepIndex((i) => i + 1);
    } else if (dx > 45 && !isFirst) {
      setStepIndex((i) => i - 1);
    }
  };

  return (
    <div
      className="sheet-backdrop sheet-backdrop--center"
      role="dialog"
      aria-modal="true"
      aria-label="Guida rapida iniziale di Casamia"
    >
      <div
        className="tutorial-card"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="tutorial-top-row">
          <span className="tutorial-kicker">Benvenuti in {householdLabel}</span>
          <button
            type="button"
            className="tutorial-skip-btn"
            onClick={onFinish}
            aria-label="Salta tutorial"
          >
            Salta <X size={14} />
          </button>
        </div>

        <span className="tutorial-badge">{current.badge}</span>
        <h2 className="tutorial-title">{current.title}</h2>
        <p className="tutorial-desc">{current.description}</p>

        {current.renderArt()}

        <p className="tutorial-tip">{current.tip}</p>

        <div className="tutorial-dots" role="tablist" aria-label="Pagine tutorial">
          {SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={idx === stepIndex}
              aria-label={`Scheda ${idx + 1}`}
              className={`tutorial-dot ${idx === stepIndex ? 'tutorial-dot--active' : ''}`}
              onClick={() => setStepIndex(idx)}
            />
          ))}
        </div>

        <div className="tutorial-actions">
          {!isFirst && (
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
            >
              <ArrowLeft size={16} />
              Indietro
            </button>
          )}
          <button
            type="button"
            className="btn btn--primary btn--gradient btn--grow"
            onClick={() => {
              if (isLast) {
                onFinish();
              } else {
                setStepIndex((i) => i + 1);
              }
            }}
          >
            <span>{isLast ? 'Inizia ad usare Casamia' : 'Avanti'}</span>
            {!isLast && <ArrowRight size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
};
