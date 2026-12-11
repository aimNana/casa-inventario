import {
  collection,
  deleteDoc,
  doc,
  getDocsFromServer,
  increment,
  limit,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  writeBatch
} from 'firebase/firestore';
import { InventoryItem, Location, ShoppingItem } from '../types/inventory';
import { BarcodeProductInfo } from './barcodeLookup';
import { db } from './firebase';

export interface HouseholdDescriptor {
  id: string;
  label: string;
}

const customHouseholdId = import.meta.env.VITE_HOUSEHOLD_ID?.trim();
const customHouseholdLabel =
  import.meta.env.VITE_HOUSEHOLD_LABEL?.trim() || 'Casa Mia';

export const HOUSEHOLDS: HouseholdDescriptor[] = customHouseholdId
  ? [{ id: customHouseholdId, label: customHouseholdLabel }]
  : [
      { id: 'casa-nostra', label: 'Casa MiLo' },
      { id: 'bricconcella', label: 'Casa Bricconcella' }
    ];

const HOUSEHOLD_CACHE_KEY = 'casamia_household_map_v1';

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

const locationsCol = (householdId: string) =>
  collection(db, 'households', householdId, 'locations');
const itemsCol = (householdId: string) =>
  collection(db, 'households', householdId, 'items');
const shoppingCol = (householdId: string) =>
  collection(db, 'households', householdId, 'shopping');
const catalogCol = (householdId: string) =>
  collection(db, 'households', householdId, 'catalog');

export function getCachedHousehold(email: string | null | undefined): HouseholdDescriptor | null {
  if (!email) return null;
  try {
    const raw = localStorage.getItem(HOUSEHOLD_CACHE_KEY);
    if (!raw) return null;
    const map = JSON.parse(raw) as Record<string, HouseholdDescriptor['id']>;
    const cachedId = map[email.toLowerCase()];
    return HOUSEHOLDS.find((h) => h.id === cachedId) ?? null;
  } catch {
    return null;
  }
}

function setCachedHousehold(email: string, id: HouseholdDescriptor['id']): void {
  try {
    const raw = localStorage.getItem(HOUSEHOLD_CACHE_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string>) : {};
    map[email.toLowerCase()] = id;
    localStorage.setItem(HOUSEHOLD_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

export function clearCachedHousehold(email?: string | null): void {
  if (!email) return;
  try {
    const raw = localStorage.getItem(HOUSEHOLD_CACHE_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, string>;
    delete map[email.toLowerCase()];
    localStorage.setItem(HOUSEHOLD_CACHE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}

/**
 * Resolves which isolated household the signed-in user belongs to
 * by probing Firestore security rules (no emails hardcoded in client code).
 */
export async function resolveUserHousehold(
  email: string | null | undefined
): Promise<HouseholdDescriptor | null> {
  if (!email) return null;
  const cached = getCachedHousehold(email);

  // If offline and cached, return cached household immediately
  if (cached && typeof navigator !== 'undefined' && navigator.onLine === false) {
    return cached;
  }

  for (const household of HOUSEHOLDS) {
    try {
      await getDocsFromServer(query(locationsCol(household.id), limit(1)));
      setCachedHousehold(email, household.id);
      return household;
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'permission-denied') {
        continue;
      }
      // Network error while offline/flaky: fall back to cached household if present
      if (cached) {
        return cached;
      }
    }
  }

  return null;
}

export async function seedCloudIfEmpty(
  householdId: string,
  data: {
    locations: Location[];
    items: InventoryItem[];
    shoppingList: ShoppingItem[];
    catalog: Record<string, BarcodeProductInfo>;
  }
): Promise<boolean> {
  try {
    const serverLocations = await getDocsFromServer(locationsCol(householdId));
    if (!serverLocations.empty) {
      return false;
    }
    const serverItems = await getDocsFromServer(itemsCol(householdId));
    if (!serverItems.empty) {
      return false;
    }

    const batch = writeBatch(db);
    data.locations.forEach((loc) => {
      batch.set(doc(locationsCol(householdId), loc.id), stripUndefined(loc));
    });
    data.items.forEach((item) => {
      batch.set(doc(itemsCol(householdId), item.id), stripUndefined(item));
    });
    data.shoppingList.forEach((entry) => {
      batch.set(doc(shoppingCol(householdId), entry.id), stripUndefined(entry));
    });
    Object.values(data.catalog).forEach((info) => {
      batch.set(doc(catalogCol(householdId), info.barcode), stripUndefined(info));
    });

    await batch.commit();
    return true;
  } catch {
    return false;
  }
}

export function subscribeHousehold(
  householdId: string,
  handlers: {
    onLocations: (locations: Location[]) => void;
    onItems: (items: InventoryItem[]) => void;
    onShopping: (shopping: ShoppingItem[]) => void;
    onCatalog: (catalog: Record<string, BarcodeProductInfo>) => void;
    onSyncStatus: (status: SyncStatus) => void;
    onPermissionDenied: () => void;
  }
): () => void {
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
    locationsCol(householdId),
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
    itemsCol(householdId),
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
    shoppingCol(householdId),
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
    catalogCol(householdId),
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

export async function cloudSaveLocation(
  householdId: string,
  location: Location
): Promise<void> {
  await setDoc(doc(locationsCol(householdId), location.id), stripUndefined(location));
}

export async function cloudDeleteLocation(
  householdId: string,
  locationId: string,
  itemIdsToDelete: string[]
): Promise<void> {
  const batch = writeBatch(db);
  batch.delete(doc(locationsCol(householdId), locationId));
  itemIdsToDelete.forEach((id) => batch.delete(doc(itemsCol(householdId), id)));
  await batch.commit();
}

export async function cloudSaveItem(
  householdId: string,
  item: InventoryItem
): Promise<void> {
  await setDoc(doc(itemsCol(householdId), item.id), stripUndefined(item));
}

export async function cloudAdjustItemDelta(
  householdId: string,
  itemId: string,
  delta: number
): Promise<void> {
  await updateDoc(doc(itemsCol(householdId), itemId), {
    quantity: increment(delta),
    updatedAt: Date.now()
  });
}

export async function cloudDeleteItem(
  householdId: string,
  itemId: string
): Promise<void> {
  await deleteDoc(doc(itemsCol(householdId), itemId));
}

export async function cloudSaveShopping(
  householdId: string,
  entry: ShoppingItem
): Promise<void> {
  await setDoc(doc(shoppingCol(householdId), entry.id), stripUndefined(entry));
}

export async function cloudAdjustShoppingDelta(
  householdId: string,
  shoppingId: string,
  delta: number
): Promise<void> {
  await updateDoc(doc(shoppingCol(householdId), shoppingId), {
    quantityToBuy: increment(delta)
  });
}

export async function cloudDeleteShopping(
  householdId: string,
  shoppingId: string
): Promise<void> {
  await deleteDoc(doc(shoppingCol(householdId), shoppingId));
}

export async function cloudSaveCatalogEntry(
  householdId: string,
  entry: BarcodeProductInfo
): Promise<void> {
  await setDoc(doc(catalogCol(householdId), entry.barcode), stripUndefined(entry));
}

export async function cloudReplaceAllData(
  householdId: string,
  data: {
    locations: Location[];
    items: InventoryItem[];
    shoppingList: ShoppingItem[];
    catalog?: Record<string, BarcodeProductInfo>;
  }
): Promise<void> {
  const [oldLocs, oldItems, oldShop] = await Promise.all([
    getDocsFromServer(locationsCol(householdId)),
    getDocsFromServer(itemsCol(householdId)),
    getDocsFromServer(shoppingCol(householdId))
  ]);

  const batch = writeBatch(db);
  oldLocs.docs.forEach((d) => batch.delete(d.ref));
  oldItems.docs.forEach((d) => batch.delete(d.ref));
  oldShop.docs.forEach((d) => batch.delete(d.ref));

  data.locations.forEach((loc) =>
    batch.set(doc(locationsCol(householdId), loc.id), stripUndefined(loc))
  );
  data.items.forEach((item) =>
    batch.set(doc(itemsCol(householdId), item.id), stripUndefined(item))
  );
  data.shoppingList.forEach((s) =>
    batch.set(doc(shoppingCol(householdId), s.id), stripUndefined(s))
  );
  if (data.catalog) {
    Object.values(data.catalog).forEach((entry) =>
      batch.set(doc(catalogCol(householdId), entry.barcode), stripUndefined(entry))
    );
  }

  await batch.commit();
}
