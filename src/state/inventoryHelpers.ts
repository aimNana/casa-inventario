import { createId } from '../data/defaultLocations';
import { InventoryItem, Location, ShoppingItem } from '../types/inventory';

export function findCompartmentNames(
  locations: Location[],
  locationId?: string,
  compartmentId?: string
): { locationName?: string; compartmentName?: string } {
  const loc = locations.find((l) => l.id === locationId);
  const comp = loc?.compartments.find((c) => c.id === compartmentId);
  return {
    locationName: loc?.name,
    compartmentName: comp?.name
  };
}

export function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

export function roundQty(value: number): number {
  return Math.round(value * 100) / 100;
}

export function getQuantityStep(unit?: string): number {
  const normalized = unit?.trim().toLowerCase();
  if (normalized === 'g' || normalized === 'kg') {
    return 0.5;
  }
  return 1;
}

export function isLowStock(item: Pick<InventoryItem, 'quantity' | 'minQuantity'>): boolean {
  return (
    typeof item.minQuantity === 'number' &&
    item.minQuantity > 0 &&
    item.quantity <= item.minQuantity
  );
}

export interface ExpiryStatus {
  level: 'expired' | 'soon' | 'ok';
  daysLeft: number;
  label: string;
}

export function getExpiryStatus(expiryDate?: string): ExpiryStatus | null {
  if (!expiryDate) return null;
  const match = expiryDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;

  const target = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays < 0) {
    return {
      level: 'expired',
      daysLeft: diffDays,
      label: diffDays === -1 ? 'Scaduto ieri' : `Scaduto da ${Math.abs(diffDays)} gg`
    };
  }
  if (diffDays === 0) {
    return { level: 'soon', daysLeft: 0, label: 'Scade oggi' };
  }
  if (diffDays === 1) {
    return { level: 'soon', daysLeft: 1, label: 'Scade domani' };
  }
  if (diffDays <= 4) {
    return { level: 'soon', daysLeft: diffDays, label: `Scade tra ${diffDays} gg` };
  }

  return {
    level: 'ok',
    daysLeft: diffDays,
    label: `Scad. ${match[3]}/${match[2]}`
  };
}

export function createStarterItems(locations: Location[]): InventoryItem[] {
  const findTarget = (locNameHint: string, compIndex: number) => {
    const loc =
      locations.find((l) => l.name.toLowerCase().includes(locNameHint)) ?? locations[0];
    if (!loc) return null;
    const sortedComps = [...loc.compartments].sort((a, b) => a.order - b.order);
    const comp = sortedComps[Math.min(compIndex, sortedComps.length - 1)] ?? sortedComps[0];
    if (!comp) return null;
    return { locationId: loc.id, compartmentId: comp.id };
  };

  const now = Date.now();
  const candidates: Array<{
    locHint: string;
    compIdx: number;
    name: string;
    quantity: number;
    unit?: string;
  }> = [
    { locHint: 'frigo', compIdx: 0, name: 'Latte intero', quantity: 2, unit: 'L' },
    { locHint: 'frigo', compIdx: 1, name: 'Uova fresche', quantity: 6, unit: 'pz' },
    { locHint: 'frigo', compIdx: 1, name: 'Mozzarella', quantity: 1, unit: 'conf' },
    { locHint: 'frigo', compIdx: 3, name: 'Carote', quantity: 1, unit: 'conf' },
    { locHint: 'freezer', compIdx: 1, name: 'Piselli surgelati', quantity: 2, unit: 'conf' },
    { locHint: 'dispensa', compIdx: 1, name: 'Spaghetti', quantity: 3, unit: 'conf' },
    { locHint: 'dispensa', compIdx: 1, name: 'Passata di pomodoro', quantity: 4, unit: 'pz' },
    { locHint: 'bagno', compIdx: 2, name: 'Carta igienica', quantity: 1, unit: 'conf' }
  ];

  const seeded: InventoryItem[] = [];
  candidates.forEach((entry, idx) => {
    const target = findTarget(entry.locHint, entry.compIdx);
    if (!target) return;
    seeded.push({
      id: createId('item'),
      name: entry.name,
      quantity: entry.quantity,
      unit: entry.unit,
      locationId: target.locationId,
      compartmentId: target.compartmentId,
      updatedAt: now + idx
    });
  });

  return seeded;
}

export function createStarterShopping(locations: Location[]): ShoppingItem[] {
  const frigo = locations.find((l) => l.name.toLowerCase().includes('frigo')) ?? locations[0];
  const comp = frigo
    ? [...frigo.compartments].sort((a, b) => a.order - b.order)[1] ?? frigo.compartments[0]
    : undefined;

  const list: ShoppingItem[] = [];
  if (frigo && comp) {
    list.push({
      id: createId('shop'),
      name: 'Yogurt greco',
      unit: 'conf',
      quantityToBuy: 1,
      source: 'inventory',
      originLocationId: frigo.id,
      originCompartmentId: comp.id,
      originLocationName: frigo.name,
      originCompartmentName: comp.name,
      addedAt: Date.now()
    });
  }

  list.push({
    id: createId('shop'),
    name: 'Carta forno',
    quantityToBuy: 1,
    source: 'manual',
    addedAt: Date.now() + 1
  });

  return list;
}
