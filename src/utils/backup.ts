import { BarcodeProductInfo } from '../services/barcodeLookup';
import { InventoryItem, Location, ShoppingItem } from '../types/inventory';

export interface CasaMiaBackup {
  app: 'casa-mia';
  version: 1;
  exportedAt: string;
  locations: Location[];
  items: InventoryItem[];
  shoppingList: ShoppingItem[];
  catalog: Record<string, BarcodeProductInfo>;
}

export function buildBackupPayload(data: {
  locations: Location[];
  items: InventoryItem[];
  shoppingList: ShoppingItem[];
  catalog: Record<string, BarcodeProductInfo>;
}): CasaMiaBackup {
  return {
    app: 'casa-mia',
    version: 1,
    exportedAt: new Date().toISOString(),
    locations: data.locations,
    items: data.items,
    shoppingList: data.shoppingList,
    catalog: data.catalog
  };
}

export function downloadBackupFile(backup: CasaMiaBackup): void {
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const dateTag = new Date().toISOString().slice(0, 10);

  const link = document.createElement('a');
  link.href = url;
  link.download = `casa-mia-backup-${dateTag}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseBackupFileText(rawText: string): CasaMiaBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Il file selezionato non è un JSON valido.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Formato backup non riconosciuto.');
  }

  const candidate = parsed as Partial<CasaMiaBackup>;
  if (
    !Array.isArray(candidate.locations) ||
    !Array.isArray(candidate.items) ||
    !Array.isArray(candidate.shoppingList)
  ) {
    throw new Error(
      'Il file non contiene la struttura prevista (luoghi, prodotti e lista spesa).'
    );
  }

  return {
    app: 'casa-mia',
    version: 1,
    exportedAt:
      typeof candidate.exportedAt === 'string'
        ? candidate.exportedAt
        : new Date().toISOString(),
    locations: candidate.locations,
    items: candidate.items,
    shoppingList: candidate.shoppingList,
    catalog:
      candidate.catalog && typeof candidate.catalog === 'object'
        ? candidate.catalog
        : {}
  };
}
