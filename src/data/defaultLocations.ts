import { Compartment, FurnitureKind, getFurnitureMeta, Location } from '../types/inventory';

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function buildDefaultCompartments(kind: FurnitureKind, count: number): Compartment[] {
  const meta = getFurnitureMeta(kind);
  return Array.from({ length: Math.max(1, count) }, (_, index) => ({
    id: createId('comp'),
    name: `${meta.compartmentTerm} ${index + 1}`,
    order: index
  }));
}

export function createStarterLocations(): Location[] {
  const now = Date.now();
  return [
    {
      id: createId('loc'),
      name: 'Frigo',
      kind: 'fridge',
      color: '#2563EB',
      createdAt: now,
      compartments: [
        { id: createId('comp'), name: 'Ripiano alto', order: 0 },
        { id: createId('comp'), name: 'Ripiano centrale', order: 1 },
        { id: createId('comp'), name: 'Ripiano basso', order: 2 },
        { id: createId('comp'), name: 'Cassetto verdure', order: 3 }
      ]
    },
    {
      id: createId('loc'),
      name: 'Freezer',
      kind: 'freezer',
      color: '#0284C7',
      createdAt: now + 1,
      compartments: [
        { id: createId('comp'), name: 'Cassetto 1 (Ghiaccio e pane)', order: 0 },
        { id: createId('comp'), name: 'Cassetto 2 (Verdure)', order: 1 },
        { id: createId('comp'), name: 'Cassetto 3 (Carne e pesce)', order: 2 }
      ]
    },
    {
      id: createId('loc'),
      name: 'Dispensa',
      kind: 'pantry',
      color: '#EA580C',
      createdAt: now + 2,
      compartments: [
        { id: createId('comp'), name: 'Ripiano 1 (Colazione)', order: 0 },
        { id: createId('comp'), name: 'Ripiano 2 (Pasta e sughi)', order: 1 },
        { id: createId('comp'), name: 'Ripiano 3 (Scatolame)', order: 2 },
        { id: createId('comp'), name: 'Ripiano 4 (Scorte)', order: 3 }
      ]
    },
    {
      id: createId('loc'),
      name: 'Armadietto bagno',
      kind: 'bathroom',
      color: '#0D9488',
      createdAt: now + 3,
      compartments: [
        { id: createId('comp'), name: 'Ripiano alto (Farmaci)', order: 0 },
        { id: createId('comp'), name: 'Ripiano medio (Igiene)', order: 1 },
        { id: createId('comp'), name: 'Ripiano basso (Carta e detersivi)', order: 2 }
      ]
    }
  ];
}
