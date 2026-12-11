import { createStarterLocations } from '../data/defaultLocations';
import { createStarterItems, createStarterShopping } from '../state/inventoryHelpers';
import { InventoryItem, Location, ShoppingItem } from '../types/inventory';

const LOCATIONS_STORAGE_KEY = 'casamia_locations_v1';
const ITEMS_STORAGE_KEY = 'casamia_items_v1';
const SHOPPING_STORAGE_KEY = 'casamia_shopping_v1';
const THEME_STORAGE_KEY = 'casamia_theme_v1';
const TUTORIAL_SEEN_KEY = 'casamia_onboarding_seen_v1';
const WHATS_NEW_SEEN_KEY = 'casamia_whats_new_version_v1';
const INSTALL_DISMISSED_KEY = 'casamia_install_dismissed_v1';

export type ThemePreference = 'auto' | 'light' | 'dark';

export function loadThemePreference(): ThemePreference {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'auto') {
      return raw;
    }
    return 'auto';
  } catch {
    return 'auto';
  }
}

export function saveThemePreference(pref: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Ignore storage errors
  }
}

export function loadTutorialSeen(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveTutorialSeen(): void {
  try {
    localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

export function loadSeenNewsVersion(): string | null {
  try {
    return localStorage.getItem(WHATS_NEW_SEEN_KEY);
  } catch {
    return null;
  }
}

export function saveSeenNewsVersion(version: string): void {
  try {
    localStorage.setItem(WHATS_NEW_SEEN_KEY, version);
  } catch {
    // Ignore storage errors
  }
}

export function loadInstallDismissed(): boolean {
  try {
    return localStorage.getItem(INSTALL_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveInstallDismissed(): void {
  try {
    localStorage.setItem(INSTALL_DISMISSED_KEY, '1');
  } catch {
    // Ignore storage errors
  }
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function loadLocations(): Location[] {
  const parsed = readJson<Location[]>(LOCATIONS_STORAGE_KEY);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  const starter = createStarterLocations();
  saveLocations(starter);
  return starter;
}

export function saveLocations(locations: Location[]): void {
  writeJson(LOCATIONS_STORAGE_KEY, locations);
}

export function loadItems(locations: Location[]): InventoryItem[] {
  const parsed = readJson<InventoryItem[]>(ITEMS_STORAGE_KEY);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  const starter = createStarterItems(locations);
  saveItems(starter);
  return starter;
}

export function saveItems(items: InventoryItem[]): void {
  writeJson(ITEMS_STORAGE_KEY, items);
}

export function loadShoppingList(locations: Location[]): ShoppingItem[] {
  const parsed = readJson<ShoppingItem[]>(SHOPPING_STORAGE_KEY);
  if (Array.isArray(parsed)) {
    return parsed;
  }
  const starter = createStarterShopping(locations);
  saveShoppingList(starter);
  return starter;
}

export function saveShoppingList(list: ShoppingItem[]): void {
  writeJson(SHOPPING_STORAGE_KEY, list);
}

export function resetAllDemoData(): {
  locations: Location[];
  items: InventoryItem[];
  shoppingList: ShoppingItem[];
} {
  const locations = createStarterLocations();
  const items = createStarterItems(locations);
  const shoppingList = createStarterShopping(locations);
  saveLocations(locations);
  saveItems(items);
  saveShoppingList(shoppingList);
  return { locations, items, shoppingList };
}
