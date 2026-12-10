export interface CommonGroup {
  label: string;
  items: Array<{ name: string; unit?: string }>;
}

export const COMMON_HOME_SUGGESTIONS: CommonGroup[] = [
  {
    label: 'Frigo',
    items: [
      { name: 'Latte', unit: 'L' },
      { name: 'Uova', unit: 'pz' },
      { name: 'Burro', unit: 'pz' },
      { name: 'Yogurt', unit: 'conf' },
      { name: 'Parmigiano', unit: 'pz' },
      { name: 'Mozzarella', unit: 'conf' },
      { name: 'Prosciutto cotto', unit: 'conf' },
      { name: 'Acqua', unit: 'pz' }
    ]
  },
  {
    label: 'Dispensa',
    items: [
      { name: 'Pasta', unit: 'conf' },
      { name: 'Riso', unit: 'conf' },
      { name: 'Passata di pomodoro', unit: 'pz' },
      { name: 'Olio extravergine', unit: 'L' },
      { name: 'Caffè', unit: 'conf' },
      { name: 'Sale', unit: 'pz' },
      { name: 'Zucchero', unit: 'pz' },
      { name: 'Tonno in scatola', unit: 'conf' },
      { name: 'Biscotti', unit: 'conf' },
      { name: 'Farina', unit: 'kg' }
    ]
  },
  {
    label: 'Freezer',
    items: [
      { name: 'Piselli surgelati', unit: 'conf' },
      { name: 'Spinaci surgelati', unit: 'conf' },
      { name: 'Pane congelato', unit: 'pz' },
      { name: 'Pizza surgelata', unit: 'pz' }
    ]
  },
  {
    label: 'Bagno & Casa',
    items: [
      { name: 'Carta igienica', unit: 'conf' },
      { name: 'Sapone mani', unit: 'pz' },
      { name: 'Dentifricio', unit: 'pz' },
      { name: 'Shampoo', unit: 'pz' },
      { name: 'Detersivo piatti', unit: 'pz' },
      { name: 'Detersivo lavatrice', unit: 'pz' },
      { name: 'Sacchetti spazzatura', unit: 'conf' }
    ]
  }
];

export interface ParsedBulkLine {
  name: string;
  quantity: number;
}

/**
 * Parses lines like:
 * - "Latte 2"
 * - "2 Uova"
 * - "Passata x3"
 * - "Spaghetti"
 */
export function parseBulkLines(rawText: string): ParsedBulkLine[] {
  return rawText
    .split(/\r?\n|,/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const trailingMatch = line.match(/^(.+?)\s+(?:x|×)?(\d+)$/i);
      if (trailingMatch) {
        return {
          name: trailingMatch[1].trim(),
          quantity: Math.max(1, Number.parseInt(trailingMatch[2], 10))
        };
      }

      const leadingMatch = line.match(/^(\d+)\s*(?:x|×)?\s+(.+)$/i);
      if (leadingMatch) {
        return {
          name: leadingMatch[2].trim(),
          quantity: Math.max(1, Number.parseInt(leadingMatch[1], 10))
        };
      }

      return { name: line, quantity: 1 };
    })
    .filter((entry) => entry.name.length > 0);
}
