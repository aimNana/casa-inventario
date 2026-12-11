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
  minQuantity?: number;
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
  inCart?: boolean;
  addedAt: number;
}

export interface FurnitureMeta {
  kind: FurnitureKind;
  label: string;
  compartmentTerm: 'Ripiano' | 'Cassetto' | 'Scomparto';
  defaultCompartments: number;
  defaultColor: string;
  slotBgLight: string;
  slotBgDark: string;
  borderLight: string;
  borderDark: string;
}

export const FURNITURE_OPTIONS: FurnitureMeta[] = [
  {
    kind: 'fridge',
    label: 'Frigo',
    compartmentTerm: 'Ripiano',
    defaultCompartments: 4,
    defaultColor: '#2563EB',
    slotBgLight: '#EFF6FF',
    slotBgDark: '#1A243B',
    borderLight: '#BFDBFE',
    borderDark: '#3B82F6'
  },
  {
    kind: 'freezer',
    label: 'Freezer',
    compartmentTerm: 'Cassetto',
    defaultCompartments: 3,
    defaultColor: '#0284C7',
    slotBgLight: '#ECFEFF',
    slotBgDark: '#142734',
    borderLight: '#A5F3FC',
    borderDark: '#06B6D4'
  },
  {
    kind: 'pantry',
    label: 'Dispensa',
    compartmentTerm: 'Ripiano',
    defaultCompartments: 4,
    defaultColor: '#EA580C',
    slotBgLight: '#FFF7ED',
    slotBgDark: '#2A1D18',
    borderLight: '#FED7AA',
    borderDark: '#F97316'
  },
  {
    kind: 'cabinet',
    label: 'Armadietto',
    compartmentTerm: 'Ripiano',
    defaultCompartments: 3,
    defaultColor: '#059669',
    slotBgLight: '#ECFDF5',
    slotBgDark: '#142722',
    borderLight: '#A7F3D0',
    borderDark: '#10B981'
  },
  {
    kind: 'bathroom',
    label: 'Mobile bagno',
    compartmentTerm: 'Ripiano',
    defaultCompartments: 3,
    defaultColor: '#0D9488',
    slotBgLight: '#F0FDFA',
    slotBgDark: '#14272A',
    borderLight: '#99F6E4',
    borderDark: '#14B8A6'
  },
  {
    kind: 'drawers',
    label: 'Cassettiera',
    compartmentTerm: 'Cassetto',
    defaultCompartments: 4,
    defaultColor: '#D97706',
    slotBgLight: '#FEFCE8',
    slotBgDark: '#282115',
    borderLight: '#FDE68A',
    borderDark: '#F59E0B'
  },
  {
    kind: 'box',
    label: 'Scatola / Altro',
    compartmentTerm: 'Scomparto',
    defaultCompartments: 2,
    defaultColor: '#DB2777',
    slotBgLight: '#FDF2F8',
    slotBgDark: '#2A1828',
    borderLight: '#FBCFE8',
    borderDark: '#EC4899'
  }
];

export const LOCATION_COLORS = [
  '#2563EB',
  '#0284C7',
  '#059669',
  '#0D9488',
  '#EA580C',
  '#D97706',
  '#DB2777',
  '#8B5CF6'
];

export const QUICK_UNITS = ['', 'pz', 'conf', 'L', 'g', 'kg'] as const;

export function getFurnitureMeta(kind: FurnitureKind): FurnitureMeta {
  return FURNITURE_OPTIONS.find((opt) => opt.kind === kind) ?? FURNITURE_OPTIONS[0];
}
