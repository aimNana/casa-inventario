export const APP_NEWS_VERSION = '2026.12.1';

export interface WhatsNewEntry {
  id: string;
  icon: 'bell' | 'move' | 'home';
  accent: 'purple' | 'pink' | 'blue';
  title: string;
  description: string;
}

export const WHATS_NEW_ITEMS: WhatsNewEntry[] = [
  {
    id: 'min-stock',
    icon: 'bell',
    accent: 'purple',
    title: 'Scorte minime (solo avviso)',
    description:
      'Imposta una soglia su un prodotto o da Opzioni → Gestisci scorte minime: quando scende sotto soglia appare in Casa con il tasto + Spesa.'
  },
  {
    id: 'move-one',
    icon: 'move',
    accent: 'pink',
    title: 'Sposta 1 pezzo tra luoghi (⇄)',
    description:
      'Apri un barattolo dalla dispensa al frigo? Tocca ⇄ sul prodotto per spostare subito 1 solo pezzo lasciando la scorta dov’era.'
  },
  {
    id: 'home-tab',
    icon: 'home',
    accent: 'blue',
    title: 'Tasto Casa più rapido',
    description:
      'Quando sei dentro un luogo (es. Frigo), toccando Casa nella barra in basso torni direttamente alla schermata principale.'
  }
];
