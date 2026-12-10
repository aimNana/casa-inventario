export type FurnitureKind =
  | 'fridge'
  | 'freezer'
  | 'pantry'
  | 'cabinet'
  | 'bathroom'
  | 'drawers'
  | 'box';

export interface Compartment {
  id: string;
  name: string;
  order: number;
}

export interface Location {
  id: string;
  name: string;
  kind: FurnitureKind;
  color: string;
  compartments: Compartment[];
  createdAt: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  quantity: number;
  unit?: string;
  locationId: string;
  compartmentId: string;
  barcode?: string;
  expiryDate?: string;
  photoDataUrl?: string;
  updatedAt: number;
}

export interface ShoppingItem {
  id: string;
  name: string;
  unit?: string;
  quantityToBuy: number;
  source: 'inventory' | 'manual';
  originLocationId?: string;
  originCompartmentId?: string;
  originLocationName?: string;
  originCompartmentName?: string;
  barcode?: string;
  addedAt: number;
}

export interface FurnitureMeta {
  kind: FurnitureKind;
  label: string;
  compartmentTerm: 'Ripiano' | 'Cassetto' | 'Scomparto';
  defaultCompartments: number;
  defaultColor: string;
}

export const FURNITURE_OPTIONS: FurnitureMeta[] = [
  {
    kind: 'fridge',
    label: 'Frigo',
    compartmentTerm: 'Ripiano',
    defaultCompartments: 4,
    defaultColor: '#4A90A4'
  },
  {
    kind: 'freezer',
    label: 'Freezer',
    compartmentTerm: 'Cassetto',
    defaultCompartments: 3,
    defaultColor: '#5B8FB9'
  },
  {
    kind: 'pantry',
    label: 'Dispensa',
    compartmentTerm: 'Ripiano',
    defaultCompartments: 4,
    defaultColor: '#C87D55'
  },
  {
    kind: 'cabinet',
    label: 'Armadietto',
    compartmentTerm: 'Ripiano',
    defaultCompartments: 3,
    defaultColor: '#6D8B74'
  },
  {
    kind: 'bathroom',
    label: 'Mobile bagno',
    compartmentTerm: 'Ripiano',
    defaultCompartments: 3,
    defaultColor: '#5E8C8A'
  },
  {
    kind: 'drawers',
    label: 'Cassettiera',
    compartmentTerm: 'Cassetto',
    defaultCompartments: 4,
    defaultColor: '#9A7B5C'
  },
  {
    kind: 'box',
    label: 'Scatola / Altro',
    compartmentTerm: 'Scomparto',
    defaultCompartments: 2,
    defaultColor: '#8A7E72'
  }
];

export const LOCATION_COLORS = [
  '#4A90A4',
  '#5B8FB9',
  '#2F6F5E',
  '#6D8B74',
  '#C87D55',
  '#D49A45',
  '#B85C5C',
  '#7D6B91'
];

export const QUICK_UNITS = ['', 'pz', 'conf', 'L', 'g', 'kg'] as const;

export function getFurnitureMeta(kind: FurnitureKind): FurnitureMeta {
  return FURNITURE_OPTIONS.find((opt) => opt.kind === kind) ?? FURNITURE_OPTIONS[0];
}
