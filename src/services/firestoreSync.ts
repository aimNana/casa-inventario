import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  increment,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { InventoryItem, Location, ShoppingItem } from '../types/inventory';
import { BarcodeProductInfo } from './barcodeLookup';
import { db } from './firebase';

const HOUSEHOLD_ID = 'casa-nostra';

export type SyncStatus = 'synced' | 'pending' | 'offline';

function stripUndefined<T extends object>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      result[key] = value;
    }
  }
  return result;
}

const locationsCol = () => collection(db, 'households', HOUSEHOLD_ID, 'locations');
const itemsCol = () => collection(db, 'households', HOUSEHOLD_ID, 'items');
const shoppingCol = () => collection(db, 'households', HOUSEHOLD_ID, 'shopping');
const catalogCol = () => collection(db, 'households', HOUSEHOLD_ID, 'catalog');

export async function seedCloudIfEmpty(data: {
  locations: Location[];
  items: InventoryItem[];
  shoppingList: ShoppingItem[];
  catalog: Record<string, BarcodeProductInfo>;
}): Promise<boolean> {
  try {
    const serverLocations = await getDocsFromServer(locationsCol());
    if (!serverLocations.empty) {
      return false;
    }
    const serverItems = await getDocsFromServer(itemsCol());
    if (!serverItems.empty) {
      return false;
    }

    const batch = writeBatch(db);
    data.locations.forEach((loc) => {
      batch.set(doc(locationsCol(), loc.id), stripUndefined(loc));
    });
    data.items.forEach((item) => {
      batch.set(doc(itemsCol(), item.id), stripUndefined(item));
    });
    data.shoppingList.forEach((entry) => {
      batch.set(doc(shoppingCol(), entry.id), stripUndefined(entry));
    });
    Object.values(data.catalog).forEach((info) => {
      batch.set(doc(catalogCol(), info.barcode), stripUndefined(info));
    });

    await batch.commit();
    return true;
  } catch {
    return false;
  }
}

export function subscribeHousehold(handlers: {
  onLocations: (locations: Location[]) => void;
  onItems: (items: InventoryItem[]) => void;
  onShopping: (shopping: ShoppingItem[]) => void;
  onCatalog: (catalog: Record<string, BarcodeProductInfo>) => void;
  onSyncStatus: (status: SyncStatus) => void;
  onPermissionDenied: () => void;
}): () => void {
  const metaState = {
    locationsPending: false,
    itemsPending: false,
    shoppingPending: false,
    fromCache: false
  };

  const emitStatus = () => {
    const anyPending =
      metaState.locationsPending ||
      metaState.itemsPending ||
      metaState.shoppingPending;
    if (anyPending) {
      handlers.onSyncStatus('pending');
    } else if (metaState.fromCache && typeof navigator !== 'undefined' && !navigator.onLine) {
      handlers.onSyncStatus('offline');
    } else {
      handlers.onSyncStatus('synced');
    }
  };

  const handleError = (err: { code?: string }) => {
    if (err?.code === 'permission-denied') {
      handlers.onPermissionDenied();
    }
  };

  const unsubLoc = onSnapshot(
    locationsCol(),
    { includeMetadataChanges: true },
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as Location)
        .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
      handlers.onLocations(list);
      metaState.locationsPending = snap.metadata.hasPendingWrites;
      metaState.fromCache = snap.metadata.fromCache;
      emitStatus();
    },
    handleError
  );

  const unsubItems = onSnapshot(
    itemsCol(),
    { includeMetadataChanges: true },
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as InventoryItem)
        .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0));
      handlers.onItems(list);
      metaState.itemsPending = snap.metadata.hasPendingWrites;
      metaState.fromCache = snap.metadata.fromCache;
      emitStatus();
    },
    handleError
  );

  const unsubShop = onSnapshot(
    shoppingCol(),
    { includeMetadataChanges: true },
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as ShoppingItem)
        .sort((a, b) => (b.addedAt ?? 0) - (a.addedAt ?? 0));
      handlers.onShopping(list);
      metaState.shoppingPending = snap.metadata.hasPendingWrites;
      metaState.fromCache = snap.metadata.fromCache;
      emitStatus();
    },
    handleError
  );

  const unsubCat = onSnapshot(
    catalogCol(),
    (snap) => {
      const map: Record<string, BarcodeProductInfo> = {};
      snap.docs.forEach((d) => {
        const entry = d.data() as BarcodeProductInfo;
        if (entry?.barcode) {
          map[entry.barcode] = entry;
        }
      });
      handlers.onCatalog(map);
    },
    handleError
  );

  return () => {
    unsubLoc();
    unsubItems();
    unsubShop();
    unsubCat();
  };
}

export async function cloudSaveLocation(location: Location): Promise<void> {
  await setDoc(doc(locationsCol(), location.id), stripUndefined(location));
}

export async function cloudDeleteLocation(
  locationId: string,
  itemIdsToDelete: string[]
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(locationsCol(), locationId));
  itemIdsToDelete.forEach((id) => batch.delete(doc(itemsCol(), id)));
  await batch.commit();
}

export async function cloudSaveItem(item: InventoryItem): Promise<void> {
  await setDoc(doc(itemsCol(), item.id), stripUndefined(item));
}

export async function cloudAdjustItemDelta(
  itemId: string,
  delta: number
): Promise<void> {
  await updateDoc(doc(itemsCol(), itemId), {
    quantity: increment(delta),
    updatedAt: Date.now()
  });
}

export async function cloudDeleteItem(itemId: string): Promise<void> {
  await deleteDoc(doc(itemsCol(), itemId));
}

export async function cloudSaveShopping(entry: ShoppingItem): Promise<void> {
  await setDoc(doc(shoppingCol(), entry.id), stripUndefined(entry));
}

export async function cloudAdjustShoppingDelta(
  shoppingId: string,
  delta: number
): Promise<void> {
  await updateDoc(doc(shoppingCol(), shoppingId), {
    quantityToBuy: increment(delta)
  });
}

export async function cloudDeleteShopping(shoppingId: string): Promise<void> {
  await deleteDoc(doc(shoppingCol(), shoppingId));
}

export async function cloudSaveCatalogEntry(
  entry: BarcodeProductInfo
): Promise<void> {
  await setDoc(doc(catalogCol(), entry.barcode), stripUndefined(entry));
}

export async function cloudReplaceAllData(data: {
  locations: Location[];
  items: InventoryItem[];
  shoppingList: ShoppingItem[];
  catalog?: Record<string, BarcodeProductInfo>;
}): Promise<void> {
  const [oldLocs, oldItems, oldShop] = await Promise.all([
    getDocsFromServer(locationsCol()),
    getDocsFromServer(itemsCol()),
    getDocsFromServer(shoppingCol())
  ]);

  const batch = writeBatch(db);
  oldLocs.docs.forEach((d) => batch.delete(d.ref));
  oldItems.docs.forEach((d) => batch.delete(d.ref));
  oldShop.docs.forEach((d) => batch.delete(d.ref));

  data.locations.forEach((loc) =>
    batch.set(doc(locationsCol(), loc.id), stripUndefined(loc))
  );
  data.items.forEach((item) =>
    batch.set(doc(itemsCol(), item.id), stripUndefined(item))
  );
  data.shoppingList.forEach((s) =>
    batch.set(doc(shoppingCol(), s.id), stripUndefined(s))
  );
  if (data.catalog) {
    Object.values(data.catalog).forEach((entry) =>
      batch.set(doc(catalogCol(), entry.barcode), stripUndefined(entry))
    );
  }

  await batch.commit();
}
