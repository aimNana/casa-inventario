import React, { useEffect, useRef, useState } from 'react';
import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User
} from 'firebase/auth';
import {
  NavHomeIcon,
  NavScanIcon,
  NavSearchIcon,
  NavSettingsIcon,
  NavShoppingIcon
} from './components/NavIcons';
import { AuthGateView } from './components/AuthGateView';
import { DuplicateItemModal } from './components/DuplicateItemModal';
import { HomeView } from './components/HomeView';
import { ItemDraft, ItemEditorModal } from './components/ItemEditorModal';
import { LocationDetailView } from './components/LocationDetailView';
import { LocationEditorModal } from './components/LocationEditorModal';
import { MinStockManagerModal } from './components/MinStockManagerModal';
import { MoveItemModal } from './components/MoveItemModal';
import { OnboardingTutorialModal } from './components/OnboardingTutorialModal';
import { ScanAndQuickAddView } from './components/ScanAndQuickAddView';
import { SearchView } from './components/SearchView';
import { SettingsView } from './components/SettingsView';
import { ShoppingView } from './components/ShoppingView';
import { createId } from './data/defaultLocations';
import { APP_NEWS_VERSION } from './data/whatsNew';
import {
  BarcodeProductInfo,
  loadBarcodeCatalog,
  mergeCatalogIntoLocal
} from './services/barcodeLookup';
import { auth, googleProvider } from './services/firebase';
import {
  clearCachedHousehold,
  cloudAdjustItemDelta,
  cloudAdjustShoppingDelta,
  cloudDeleteItem,
  cloudDeleteLocation,
  cloudDeleteShopping,
  cloudReplaceAllData,
  cloudSaveCatalogEntry,
  cloudSaveItem,
  cloudSaveLocation,
  cloudSaveShopping,
  getCachedHousehold,
  HouseholdDescriptor,
  resolveUserHousehold,
  seedCloudIfEmpty,
  subscribeHousehold,
  SyncStatus
} from './services/firestoreSync';
import { findCompartmentNames, normalizeName, roundQty } from './state/inventoryHelpers';
import { WhatsNewModal } from './components/WhatsNewModal';
import {
  loadInstallDismissed,
  loadItems,
  loadLocations,
  loadSeenNewsVersion,
  loadShoppingList,
  loadThemePreference,
  loadTutorialSeen,
  resetAllDemoData,
  saveInstallDismissed,
  saveItems,
  saveLocations,
  saveSeenNewsVersion,
  saveShoppingList,
  saveThemePreference,
  saveTutorialSeen,
  ThemePreference
} from './storage/localStore';
import {
  getFurnitureMeta,
  InventoryItem,
  Location,
  ShoppingItem
} from './types/inventory';
import {
  buildBackupPayload,
  CasaMiaBackup,
  downloadBackupFile
} from './utils/backup';

type TabKey = 'home' | 'search' | 'scan' | 'shopping' | 'settings';

type ItemModalState =
  | { kind: 'create'; locationId: string; compartmentId: string }
  | { kind: 'edit'; item: InventoryItem }
  | { kind: 'place-shopping'; shoppingItem: ShoppingItem }
  | null;

interface ToastState {
  message: string;
  undo?: () => void;
}

interface DuplicateConflictState {
  draft: ItemDraft;
  existingItem: InventoryItem;
  shoppingIdToRemove?: string;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const App: React.FC = () => {
  // Auth & Sync state
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [localOnlyMode, setLocalOnlyMode] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced');
  const [activeHousehold, setActiveHousehold] = useState<HouseholdDescriptor | null>(
    null
  );
  const [resolvingHousehold, setResolvingHousehold] = useState(false);

  // Household data state
  const [locations, setLocations] = useState<Location[]>(() => loadLocations());
  const [items, setItems] = useState<InventoryItem[]>(() => loadItems(loadLocations()));
  const [shoppingList, setShoppingList] = useState<ShoppingItem[]>(() =>
    loadShoppingList(loadLocations())
  );
  const [barcodeCount, setBarcodeCount] = useState<number>(
    () => Object.keys(loadBarcodeCatalog()).length
  );
  const [themePreference, setThemePreference] = useState<ThemePreference>(() =>
    loadThemePreference()
  );
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  // Navigation & UI state
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(null);
  const [focusedCompartmentId, setFocusedCompartmentId] = useState<string | null>(null);
  const [locationEditorTarget, setLocationEditorTarget] = useState<Location | 'new' | null>(null);
  const [itemModal, setItemModal] = useState<ItemModalState>(null);
  const [moveItemTarget, setMoveItemTarget] = useState<InventoryItem | null>(null);
  const [minStockManagerOpen, setMinStockManagerOpen] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState<boolean>(
    () => !loadTutorialSeen()
  );
  const [whatsNewOpen, setWhatsNewOpen] = useState<boolean>(
    () => loadTutorialSeen() && loadSeenNewsVersion() !== APP_NEWS_VERSION
  );
  const [installDismissed, setInstallDismissed] = useState<boolean>(() =>
    loadInstallDismissed()
  );
  const [duplicateConflict, setDuplicateConflict] =
    useState<DuplicateConflictState | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const guardArmedRef = useRef(false);
  const exitArmedRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);

  const navStateRef = useRef({
    activeTab,
    selectedLocationId,
    hasLocationModal: locationEditorTarget !== null,
    hasItemModal: itemModal !== null,
    hasMoveModal: moveItemTarget !== null,
    hasMinStockModal: minStockManagerOpen,
    hasTutorialModal: tutorialOpen,
    hasWhatsNewModal: whatsNewOpen,
    hasDuplicateModal: duplicateConflict !== null
  });
  navStateRef.current = {
    activeTab,
    selectedLocationId,
    hasLocationModal: locationEditorTarget !== null,
    hasItemModal: itemModal !== null,
    hasMoveModal: moveItemTarget !== null,
    hasMinStockModal: minStockManagerOpen,
    hasTutorialModal: tutorialOpen,
    hasWhatsNewModal: whatsNewOpen,
    hasDuplicateModal: duplicateConflict !== null
  };

  const isCloudActive = Boolean(
    user && activeHousehold && !localOnlyMode && !permissionDenied
  );
  const cloudId = activeHousehold?.id ?? null;

  useEffect(() => {
    saveThemePreference(themePreference);
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const resolved =
        themePreference === 'auto'
          ? media.matches
            ? 'dark'
            : 'light'
          : themePreference;
      document.documentElement.setAttribute('data-theme', resolved);
      const themeMeta = document.querySelector('meta[name="theme-color"]');
      if (themeMeta) {
        themeMeta.setAttribute('content', resolved === 'dark' ? '#16131E' : '#FBF8FD');
      }
    };

    applyTheme();
    if (themePreference === 'auto') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [themePreference]);

  useEffect(() => {
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  useEffect(() => {
    void getRedirectResult(auth).catch((err: { message?: string }) => {
      if (err?.message) {
        setAuthError('Accesso Google non completato. Riprova.');
      }
    });

    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setPermissionDenied(false);
      if (nextUser) {
        setLocalOnlyMode(false);
        setAuthError(null);
      } else {
        setActiveHousehold(null);
      }
      setAuthReady(true);
    });

    return () => unsub();
  }, []);

  // Keep UI proportionally legible on foldables or mobile browsers forced into wide viewports
  useEffect(() => {
    const updateRootScale = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isTouch =
        window.matchMedia('(pointer: coarse)').matches ||
        navigator.maxTouchPoints > 0;

      if (isTouch && w >= 680) {
        const aspect = h / Math.max(1, w);
        const factor =
          aspect >= 1.55
            ? Math.min(2.35, w / 390)
            : Math.min(1.1, w / 640);
        document.documentElement.style.fontSize = `${Math.round(16 * Math.max(1, factor))}px`;
      } else {
        document.documentElement.style.fontSize = '16px';
      }
    };

    updateRootScale();
    window.addEventListener('resize', updateRootScale);
    return () => window.removeEventListener('resize', updateRootScale);
  }, []);

  // Intercept Android Back button / gesture to step back cleanly inside the app
  useEffect(() => {
    const armGuard = () => {
      if (guardArmedRef.current) return;
      if (!window.history.state?.casamiaGuard) {
        window.history.pushState({ casamiaGuard: true }, '');
      }
      guardArmedRef.current = true;
    };

    armGuard();

    const onFirstInteraction = () => {
      if (!guardArmedRef.current && !exitArmedRef.current) {
        armGuard();
      }
    };

    const onPopState = () => {
      guardArmedRef.current = false;
      const state = navStateRef.current;

      if (state.hasDuplicateModal) {
        setDuplicateConflict(null);
        armGuard();
        return;
      }

      if (state.hasTutorialModal) {
        saveTutorialSeen();
        saveSeenNewsVersion(APP_NEWS_VERSION);
        setTutorialOpen(false);
        armGuard();
        return;
      }

      if (state.hasWhatsNewModal) {
        saveSeenNewsVersion(APP_NEWS_VERSION);
        setWhatsNewOpen(false);
        armGuard();
        return;
      }

      if (state.hasMoveModal) {
        setMoveItemTarget(null);
        armGuard();
        return;
      }

      if (state.hasMinStockModal) {
        setMinStockManagerOpen(false);
        armGuard();
        return;
      }

      if (state.hasItemModal) {
        setItemModal(null);
        armGuard();
        return;
      }

      if (state.hasLocationModal) {
        setLocationEditorTarget(null);
        armGuard();
        return;
      }

      if (state.activeTab === 'home' && state.selectedLocationId !== null) {
        setSelectedLocationId(null);
        setFocusedCompartmentId(null);
        armGuard();
        return;
      }

      if (state.activeTab !== 'home') {
        setActiveTab('home');
        armGuard();
        return;
      }

      // Already on Home root: require a 2nd Back press within 2.5s to exit
      if (!exitArmedRef.current) {
        exitArmedRef.current = true;
        showToast('Premi ancora Indietro per uscire');
        if (exitTimerRef.current) {
          window.clearTimeout(exitTimerRef.current);
        }
        exitTimerRef.current = window.setTimeout(() => {
          exitArmedRef.current = false;
          armGuard();
        }, 2500);
      }
    };

    window.addEventListener('pointerdown', onFirstInteraction, { passive: true });
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('pointerdown', onFirstInteraction);
      window.removeEventListener('popstate', onPopState);
      if (exitTimerRef.current) {
        window.clearTimeout(exitTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!user || localOnlyMode) {
      setResolvingHousehold(false);
      return;
    }

    let cancelled = false;
    let unsubscribe = () => {};

    const startSync = async () => {
      const cached = getCachedHousehold(user.email);
      let resolved = cached;

      if (cached) {
        setActiveHousehold(cached);
        setResolvingHousehold(false);
      } else {
        setResolvingHousehold(true);
        resolved = await resolveUserHousehold(user.email);
        if (cancelled) return;

        if (!resolved) {
          setActiveHousehold(null);
          setResolvingHousehold(false);
          setPermissionDenied(true);
          return;
        }

        setActiveHousehold(resolved);
        setResolvingHousehold(false);
      }

      if (!resolved || cancelled) return;

      if (!cached) {
        const localLocs = loadLocations();
        const localIts = loadItems(localLocs);
        const localShop = loadShoppingList(localLocs);
        const localCat = loadBarcodeCatalog();

        await seedCloudIfEmpty(resolved.id, {
          locations: localLocs,
          items: localIts,
          shoppingList: localShop,
          catalog: localCat
        });
        if (cancelled) return;
      }

      unsubscribe = subscribeHousehold(resolved.id, {
        onLocations: (nextLocs) => {
          setLocations(nextLocs);
          saveLocations(nextLocs);
        },
        onItems: (nextItems) => {
          setItems(nextItems);
          saveItems(nextItems);
        },
        onShopping: (nextShop) => {
          setShoppingList(nextShop);
          saveShoppingList(nextShop);
        },
        onCatalog: (remoteCat) => {
          mergeCatalogIntoLocal(remoteCat);
          setBarcodeCount(Object.keys(loadBarcodeCatalog()).length);
        },
        onSyncStatus: (status) => {
          setSyncStatus(status);
        },
        onPermissionDenied: () => {
          clearCachedHousehold(user.email);
          setPermissionDenied(true);
        }
      });
    };

    void startSync();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [user, localOnlyMode]);

  // Keep localStorage mirrored when editing locally
  useEffect(() => {
    if (!isCloudActive) {
      saveLocations(locations);
    }
  }, [locations, isCloudActive]);

  useEffect(() => {
    if (!isCloudActive) {
      saveItems(items);
    }
  }, [items, isCloudActive]);

  useEffect(() => {
    if (!isCloudActive) {
      saveShoppingList(shoppingList);
    }
  }, [shoppingList, isCloudActive]);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      if (code !== 'auth/popup-closed-by-user') {
        setAuthError('Accesso con Google non riuscito. Controlla la connessione e riprova.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    try {
      clearCachedHousehold(user?.email);
      await signOut(auth);
      setActiveHousehold(null);
      setPermissionDenied(false);
      setLocalOnlyMode(false);
    } finally {
      setAuthBusy(false);
    }
  };

  const showToast = (message: string, undo?: () => void) => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, undo });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 4500);
  };

  const selectedLocation =
    locations.find((loc) => loc.id === selectedLocationId) ?? null;

  const handleSaveLocation = (saved: Location) => {
    setLocations((prev) => {
      const exists = prev.some((loc) => loc.id === saved.id);
      if (exists) {
        return prev.map((loc) => (loc.id === saved.id ? saved : loc));
      }
      return [...prev, saved];
    });
    if (isCloudActive && cloudId) {
      void cloudSaveLocation(cloudId, saved);
    }
    setLocationEditorTarget(null);
    setSelectedLocationId(saved.id);
    setFocusedCompartmentId(saved.compartments[0]?.id ?? null);
    setActiveTab('home');
  };

  const handleDeleteLocation = (locationId: string) => {
    const itemIdsToDelete = items
      .filter((item) => item.locationId === locationId)
      .map((item) => item.id);

    setLocations((prev) => prev.filter((loc) => loc.id !== locationId));
    setItems((prev) => prev.filter((item) => item.locationId !== locationId));

    if (isCloudActive && cloudId) {
      void cloudDeleteLocation(cloudId, locationId, itemIdsToDelete);
    }

    if (selectedLocationId === locationId) {
      setSelectedLocationId(null);
      setFocusedCompartmentId(null);
    }
    setLocationEditorTarget(null);
  };

  const handleQuickAddCompartment = (locationId: string) => {
    const target = locations.find((loc) => loc.id === locationId);
    if (!target) return;
    const meta = getFurnitureMeta(target.kind);
    const nextOrder = target.compartments.length;
    const updatedLoc: Location = {
      ...target,
      compartments: [
        ...target.compartments,
        {
          id: createId('comp'),
          name: `${meta.compartmentTerm} ${nextOrder + 1}`,
          order: nextOrder
        }
      ]
    };

    setLocations((prev) =>
      prev.map((loc) => (loc.id === locationId ? updatedLoc : loc))
    );
    if (isCloudActive && cloudId) {
      void cloudSaveLocation(cloudId, updatedLoc);
    }
  };

  const moveItemToShopping = (targetItem: InventoryItem) => {
    const { locationName, compartmentName } = findCompartmentNames(
      locations,
      targetItem.locationId,
      targetItem.compartmentId
    );
    const existingShop = shoppingList.find(
      (s) =>
        s.source === 'inventory' &&
        normalizeName(s.name) === normalizeName(targetItem.name) &&
        s.originCompartmentId === targetItem.compartmentId
    );

    const newEntry: ShoppingItem | null = existingShop
      ? null
      : {
          id: createId('shop'),
          name: targetItem.name,
          unit: targetItem.unit,
          quantityToBuy: 1,
          source: 'inventory',
          originLocationId: targetItem.locationId,
          originCompartmentId: targetItem.compartmentId,
          originLocationName: locationName,
          originCompartmentName: compartmentName,
          barcode: targetItem.barcode,
          addedAt: Date.now()
        };

    setItems((prev) => prev.filter((item) => item.id !== targetItem.id));
    setShoppingList((prev) => {
      if (existingShop) {
        return prev.map((s) =>
          s.id === existingShop.id ? { ...s, quantityToBuy: s.quantityToBuy + 1 } : s
        );
      }
      return newEntry ? [newEntry, ...prev] : prev;
    });

    if (isCloudActive && cloudId) {
      void cloudDeleteItem(cloudId, targetItem.id);
      if (existingShop) {
        void cloudAdjustShoppingDelta(cloudId, existingShop.id, 1);
      } else if (newEntry) {
        void cloudSaveShopping(cloudId, newEntry);
      }
    }

    showToast(`"${targetItem.name}" finito → spostato in Da riprendere`, () => {
      const restoredItem: InventoryItem = {
        ...targetItem,
        quantity: Math.max(1, targetItem.quantity),
        updatedAt: Date.now()
      };
      setItems((prev) => [restoredItem, ...prev.filter((i) => i.id !== restoredItem.id)]);
      if (existingShop) {
        setShoppingList((prev) =>
          prev.map((s) =>
            s.id === existingShop.id
              ? { ...s, quantityToBuy: Math.max(1, s.quantityToBuy - 1) }
              : s
          )
        );
      } else if (newEntry) {
        setShoppingList((prev) => prev.filter((s) => s.id !== newEntry.id));
      }

      if (isCloudActive && cloudId) {
        void cloudSaveItem(cloudId, restoredItem);
        if (existingShop) {
          void cloudAdjustShoppingDelta(cloudId, existingShop.id, -1);
        } else if (newEntry) {
          void cloudDeleteShopping(cloudId, newEntry.id);
        }
      }
      setToast(null);
    });
  };

  const handleSetMinQuantity = (
    itemId: string,
    minQuantity: number | undefined
  ) => {
    const target = items.find((i) => i.id === itemId);
    if (!target) return;
    const updated: InventoryItem = {
      ...target,
      minQuantity,
      updatedAt: Date.now()
    };
    setItems((prev) => prev.map((i) => (i.id === itemId ? updated : i)));
    if (isCloudActive && cloudId) {
      void cloudSaveItem(cloudId, updated);
    }
  };

  const handleAddLowStockToShopping = (targetItem: InventoryItem) => {
    const alreadyExists = shoppingList.some(
      (s) => normalizeName(s.name) === normalizeName(targetItem.name)
    );
    if (alreadyExists) {
      showToast(`"${targetItem.name}" è già in Da riprendere`);
      return;
    }

    const { locationName, compartmentName } = findCompartmentNames(
      locations,
      targetItem.locationId,
      targetItem.compartmentId
    );
    const newEntry: ShoppingItem = {
      id: createId('shop'),
      name: targetItem.name,
      unit: targetItem.unit,
      quantityToBuy: 1,
      source: 'inventory',
      originLocationId: targetItem.locationId,
      originCompartmentId: targetItem.compartmentId,
      originLocationName: locationName,
      originCompartmentName: compartmentName,
      barcode: targetItem.barcode,
      addedAt: Date.now()
    };
    setShoppingList((prev) => [newEntry, ...prev]);
    if (isCloudActive && cloudId) {
      void cloudSaveShopping(cloudId, newEntry);
    }
    showToast(`Aggiunto "${targetItem.name}" a Da riprendere`);
  };

  const handleMoveItem = (
    sourceItem: InventoryItem,
    targetLocationId: string,
    targetCompartmentId: string,
    qtyToMove: number
  ) => {
    const currentSource = items.find((i) => i.id === sourceItem.id);
    if (!currentSource || currentSource.compartmentId === targetCompartmentId) {
      setMoveItemTarget(null);
      return;
    }

    const now = Date.now();
    const moveQty = roundQty(Math.min(currentSource.quantity, qtyToMove));
    if (moveQty <= 0) return;

    const movingAll = roundQty(currentSource.quantity - moveQty) <= 0;
    const existingTarget = items.find(
      (i) =>
        i.id !== currentSource.id &&
        i.compartmentId === targetCompartmentId &&
        normalizeName(i.name) === normalizeName(currentSource.name)
    );

    let createdSplitId: string | null = null;

    if (movingAll && !existingTarget) {
      const relocated: InventoryItem = {
        ...currentSource,
        locationId: targetLocationId,
        compartmentId: targetCompartmentId,
        updatedAt: now
      };
      setItems((prev) =>
        prev.map((item) => (item.id === currentSource.id ? relocated : item))
      );
      if (isCloudActive && cloudId) {
        void cloudSaveItem(cloudId, relocated);
      }
    } else if (movingAll && existingTarget) {
      const mergedTarget: InventoryItem = {
        ...existingTarget,
        quantity: roundQty(existingTarget.quantity + moveQty),
        unit: existingTarget.unit ?? currentSource.unit,
        barcode: existingTarget.barcode ?? currentSource.barcode,
        expiryDate: existingTarget.expiryDate ?? currentSource.expiryDate,
        photoDataUrl: existingTarget.photoDataUrl ?? currentSource.photoDataUrl,
        minQuantity: existingTarget.minQuantity ?? currentSource.minQuantity,
        updatedAt: now
      };
      setItems((prev) =>
        prev
          .filter((item) => item.id !== currentSource.id)
          .map((item) => (item.id === existingTarget.id ? mergedTarget : item))
      );
      if (isCloudActive && cloudId) {
        void cloudDeleteItem(cloudId, currentSource.id);
        void cloudAdjustItemDelta(cloudId, existingTarget.id, moveQty);
      }
    } else {
      const updatedSource: InventoryItem = {
        ...currentSource,
        quantity: roundQty(currentSource.quantity - moveQty),
        updatedAt: now
      };

      if (existingTarget) {
        const mergedTarget: InventoryItem = {
          ...existingTarget,
          quantity: roundQty(existingTarget.quantity + moveQty),
          updatedAt: now
        };
        setItems((prev) =>
          prev.map((item) => {
            if (item.id === currentSource.id) return updatedSource;
            if (item.id === existingTarget.id) return mergedTarget;
            return item;
          })
        );
        if (isCloudActive && cloudId) {
          void cloudAdjustItemDelta(cloudId, currentSource.id, -moveQty);
          void cloudAdjustItemDelta(cloudId, existingTarget.id, moveQty);
        }
      } else {
        const newId = createId('item');
        createdSplitId = newId;
        const splitItem: InventoryItem = {
          id: newId,
          name: currentSource.name,
          quantity: moveQty,
          unit: currentSource.unit,
          locationId: targetLocationId,
          compartmentId: targetCompartmentId,
          barcode: currentSource.barcode,
          expiryDate: currentSource.expiryDate,
          photoDataUrl: currentSource.photoDataUrl,
          updatedAt: now
        };
        setItems((prev) => [
          splitItem,
          ...prev.map((item) =>
            item.id === currentSource.id ? updatedSource : item
          )
        ]);
        if (isCloudActive && cloudId) {
          void cloudAdjustItemDelta(cloudId, currentSource.id, -moveQty);
          void cloudSaveItem(cloudId, splitItem);
        }
      }
    }

    setMoveItemTarget(null);
    const { locationName, compartmentName } = findCompartmentNames(
      locations,
      targetLocationId,
      targetCompartmentId
    );
    const qtyLabel = movingAll
      ? ''
      : `${moveQty}${currentSource.unit ? ` ${currentSource.unit}` : ''} `;

    showToast(
      `Spostato ${qtyLabel}"${currentSource.name}" in ${locationName ?? ''}${
        compartmentName ? ` → ${compartmentName}` : ''
      }`,
      () => {
        const restoredSource: InventoryItem = {
          ...currentSource,
          updatedAt: Date.now()
        };
        const restoredTarget = existingTarget
          ? { ...existingTarget, updatedAt: Date.now() }
          : null;

        setItems((prev) => {
          let next = prev.filter(
            (i) => i.id !== createdSplitId && i.id !== currentSource.id
          );
          if (restoredTarget) {
            next = next.map((i) =>
              i.id === restoredTarget.id ? restoredTarget : i
            );
          }
          return [restoredSource, ...next];
        });

        if (isCloudActive && cloudId) {
          void cloudSaveItem(cloudId, restoredSource);
          if (createdSplitId) void cloudDeleteItem(cloudId, createdSplitId);
          if (restoredTarget) void cloudSaveItem(cloudId, restoredTarget);
        }
        setToast(null);
      }
    );
  };

  const handleAdjustItem = (itemId: string, delta: number) => {
    const target = items.find((item) => item.id === itemId);
    if (!target) return;

    const nextQty = roundQty(target.quantity + delta);
    if (nextQty <= 0) {
      moveItemToShopping(target);
      return;
    }

    const now = Date.now();
    setItems((prev) =>
      prev.map((item) =>
        item.id === itemId ? { ...item, quantity: nextQty, updatedAt: now } : item
      )
    );
    if (isCloudActive && cloudId) {
      void cloudAdjustItemDelta(cloudId, itemId, delta);
    }
  };

  const upsertInventoryItem = (draft: ItemDraft) => {
    const now = Date.now();
    if (draft.id) {
      const existingById = items.find((i) => i.id === draft.id);
      if (!existingById) return;
      const updated: InventoryItem = {
        ...existingById,
        name: draft.name,
        quantity: draft.quantity,
        unit: draft.unit,
        minQuantity: draft.minQuantity,
        locationId: draft.locationId,
        compartmentId: draft.compartmentId,
        barcode: draft.barcode ?? existingById.barcode,
        expiryDate: draft.expiryDate,
        photoDataUrl: draft.photoDataUrl,
        updatedAt: now
      };
      setItems((prev) => prev.map((item) => (item.id === draft.id ? updated : item)));
      if (isCloudActive && cloudId) {
        void cloudSaveItem(cloudId, updated);
      }
      return;
    }

    const existingSameShelf = items.find(
      (item) =>
        item.locationId === draft.locationId &&
        item.compartmentId === draft.compartmentId &&
        (normalizeName(item.name) === normalizeName(draft.name) ||
          (Boolean(draft.barcode) && item.barcode === draft.barcode))
    );

    if (existingSameShelf) {
      const updated: InventoryItem = {
        ...existingSameShelf,
        quantity: existingSameShelf.quantity + draft.quantity,
        unit: draft.unit ?? existingSameShelf.unit,
        minQuantity: draft.minQuantity ?? existingSameShelf.minQuantity,
        barcode: draft.barcode ?? existingSameShelf.barcode,
        expiryDate: draft.expiryDate ?? existingSameShelf.expiryDate,
        photoDataUrl: draft.photoDataUrl ?? existingSameShelf.photoDataUrl,
        updatedAt: now
      };
      setItems((prev) =>
        prev.map((item) => (item.id === existingSameShelf.id ? updated : item))
      );
      if (isCloudActive && cloudId) {
        if (draft.unit || draft.barcode || draft.expiryDate || draft.photoDataUrl) {
          void cloudSaveItem(cloudId, updated);
        } else {
          void cloudAdjustItemDelta(cloudId, existingSameShelf.id, draft.quantity);
        }
      }
      return;
    }

    const created: InventoryItem = {
      id: createId('item'),
      name: draft.name,
      quantity: draft.quantity,
      unit: draft.unit,
      minQuantity: draft.minQuantity,
      locationId: draft.locationId,
      compartmentId: draft.compartmentId,
      barcode: draft.barcode,
      expiryDate: draft.expiryDate,
      photoDataUrl: draft.photoDataUrl,
      updatedAt: now
    };
    setItems((prev) => [created, ...prev]);
    if (isCloudActive && cloudId) {
      void cloudSaveItem(cloudId, created);
    }
  };

  const tryUpsertWithDuplicateCheck = (
    draft: ItemDraft,
    shoppingIdToRemove?: string
  ) => {
    const conflict = items.find(
      (item) =>
        item.id !== draft.id &&
        item.compartmentId !== draft.compartmentId &&
        (normalizeName(item.name) === normalizeName(draft.name) ||
          (Boolean(draft.barcode) && item.barcode === draft.barcode))
    );

    if (conflict) {
      setDuplicateConflict({
        draft,
        existingItem: conflict,
        shoppingIdToRemove
      });
      return false;
    }

    upsertInventoryItem(draft);
    if (shoppingIdToRemove) {
      setShoppingList((prev) => prev.filter((s) => s.id !== shoppingIdToRemove));
      if (isCloudActive && cloudId) {
        void cloudDeleteShopping(cloudId, shoppingIdToRemove);
      }
    }
    return true;
  };

  const handleQuickHubSaveItem = (draft: ItemDraft) => {
    const ok = tryUpsertWithDuplicateCheck(draft);
    if (ok) {
      showToast(`Salvato "${draft.name}"`);
    }
    return ok;
  };

  const handleSaveCatalogEntry = (entry: BarcodeProductInfo) => {
    setBarcodeCount(Object.keys(loadBarcodeCatalog()).length);
    if (isCloudActive && cloudId) {
      void cloudSaveCatalogEntry(cloudId, entry);
    }
  };

  const handleBulkAddItems = (
    entries: Array<{ name: string; quantity: number; unit?: string }>,
    locationId: string,
    compartmentId: string
  ) => {
    const now = Date.now();
    let createdCount = 0;
    let mergedElsewhereCount = 0;
    const itemsToCreate: InventoryItem[] = [];
    const deltaAdjustments: Array<{ id: string; delta: number }> = [];

    const working = [...items];

    for (const entry of entries) {
      const norm = normalizeName(entry.name);
      const sameShelfIdx = working.findIndex(
        (i) => i.compartmentId === compartmentId && normalizeName(i.name) === norm
      );
      if (sameShelfIdx !== -1) {
        const target = working[sameShelfIdx];
        working[sameShelfIdx] = {
          ...target,
          quantity: target.quantity + entry.quantity,
          updatedAt: now
        };
        deltaAdjustments.push({ id: target.id, delta: entry.quantity });
        continue;
      }

      const otherShelfIdx = working.findIndex((i) => normalizeName(i.name) === norm);
      if (otherShelfIdx !== -1) {
        const target = working[otherShelfIdx];
        working[otherShelfIdx] = {
          ...target,
          quantity: target.quantity + entry.quantity,
          updatedAt: now
        };
        deltaAdjustments.push({ id: target.id, delta: entry.quantity });
        mergedElsewhereCount += 1;
        continue;
      }

      const newItem: InventoryItem = {
        id: createId('item'),
        name: entry.name,
        quantity: entry.quantity,
        unit: entry.unit,
        locationId,
        compartmentId,
        updatedAt: now
      };
      working.unshift(newItem);
      itemsToCreate.push(newItem);
      createdCount += 1;
    }

    setItems(working);

    if (isCloudActive && cloudId) {
      itemsToCreate.forEach((item) => void cloudSaveItem(cloudId, item));
      deltaAdjustments.forEach(({ id, delta }) =>
        void cloudAdjustItemDelta(cloudId, id, delta)
      );
    }

    if (mergedElsewhereCount > 0) {
      showToast(
        `Lista salvata: ${createdCount} nuovi, ${mergedElsewhereCount} sommati dove erano già`
      );
    } else {
      showToast(`Aggiunti ${entries.length} prodotti`);
    }
  };

  const handleQuickAddItem = (
    name: string,
    locationId: string,
    compartmentId: string
  ) => {
    const added = tryUpsertWithDuplicateCheck({
      name,
      quantity: 1,
      locationId,
      compartmentId
    });
    if (added) {
      showToast(`Aggiunto "${name}"`);
    }
  };

  const handleSaveItemModal = (draft: ItemDraft) => {
    const shoppingId =
      itemModal?.kind === 'place-shopping' ? itemModal.shoppingItem.id : undefined;
    const saved = tryUpsertWithDuplicateCheck(draft, shoppingId);
    if (saved && shoppingId) {
      const { locationName, compartmentName } = findCompartmentNames(
        locations,
        draft.locationId,
        draft.compartmentId
      );
      if (locationName && compartmentName) {
        showToast(`"${draft.name}" messo in ${locationName} → ${compartmentName}`);
      }
    }
    setItemModal(null);
  };

  const handleResolveDuplicateMergeExisting = () => {
    if (!duplicateConflict) return;
    const { draft, existingItem, shoppingIdToRemove } = duplicateConflict;
    const now = Date.now();
    const updatedExisting: InventoryItem = {
      ...existingItem,
      quantity: existingItem.quantity + draft.quantity,
      unit: existingItem.unit ?? draft.unit,
      barcode: existingItem.barcode ?? draft.barcode,
      updatedAt: now
    };

    setItems((prev) =>
      prev
        .filter((item) => item.id !== draft.id)
        .map((item) => (item.id === existingItem.id ? updatedExisting : item))
    );
    if (shoppingIdToRemove) {
      setShoppingList((prev) => prev.filter((s) => s.id !== shoppingIdToRemove));
    }

    if (isCloudActive && cloudId) {
      if (draft.id) void cloudDeleteItem(cloudId, draft.id);
      void cloudSaveItem(cloudId, updatedExisting);
      if (shoppingIdToRemove) void cloudDeleteShopping(cloudId, shoppingIdToRemove);
    }

    const { locationName, compartmentName } = findCompartmentNames(
      locations,
      existingItem.locationId,
      existingItem.compartmentId
    );
    showToast(
      `Sommato in ${locationName ?? ''} → ${compartmentName ?? 'altro ripiano'}`
    );
    setDuplicateConflict(null);
  };

  const handleResolveDuplicateMoveHere = () => {
    if (!duplicateConflict) return;
    const { draft, existingItem, shoppingIdToRemove } = duplicateConflict;
    const now = Date.now();
    const movedExisting: InventoryItem = {
      ...existingItem,
      locationId: draft.locationId,
      compartmentId: draft.compartmentId,
      quantity: existingItem.quantity + draft.quantity,
      unit: draft.unit ?? existingItem.unit,
      barcode: draft.barcode ?? existingItem.barcode,
      updatedAt: now
    };

    setItems((prev) =>
      prev
        .filter((item) => item.id !== draft.id)
        .map((item) => (item.id === existingItem.id ? movedExisting : item))
    );
    if (shoppingIdToRemove) {
      setShoppingList((prev) => prev.filter((s) => s.id !== shoppingIdToRemove));
    }

    if (isCloudActive && cloudId) {
      if (draft.id) void cloudDeleteItem(cloudId, draft.id);
      void cloudSaveItem(cloudId, movedExisting);
      if (shoppingIdToRemove) void cloudDeleteShopping(cloudId, shoppingIdToRemove);
    }

    const { locationName, compartmentName } = findCompartmentNames(
      locations,
      draft.locationId,
      draft.compartmentId
    );
    showToast(
      `Spostato e sommato in ${locationName ?? ''} → ${compartmentName ?? 'qui'}`
    );
    setDuplicateConflict(null);
  };

  const handleResolveDuplicateKeepBoth = () => {
    if (!duplicateConflict) return;
    const { draft, shoppingIdToRemove } = duplicateConflict;
    upsertInventoryItem(draft);
    if (shoppingIdToRemove) {
      setShoppingList((prev) => prev.filter((s) => s.id !== shoppingIdToRemove));
      if (isCloudActive && cloudId) void cloudDeleteShopping(cloudId, shoppingIdToRemove);
    }
    showToast(`Aggiunto "${draft.name}" anche qui`);
    setDuplicateConflict(null);
  };

  const handleDeleteItem = (itemId: string) => {
    const target = items.find((item) => item.id === itemId);
    setItems((prev) => prev.filter((item) => item.id !== itemId));
    if (isCloudActive && cloudId) {
      void cloudDeleteItem(cloudId, itemId);
    }
    setItemModal(null);

    if (target) {
      showToast(`Eliminato "${target.name}"`, () => {
        const restored = { ...target, updatedAt: Date.now() };
        setItems((prev) => [restored, ...prev.filter((i) => i.id !== restored.id)]);
        if (isCloudActive && cloudId) {
          void cloudSaveItem(cloudId, restored);
        }
        setToast(null);
      });
    }
  };

  const handleAddManualShopping = (name: string) => {
    const existing = shoppingList.find(
      (s) => normalizeName(s.name) === normalizeName(name)
    );
    if (existing) {
      setShoppingList((prev) =>
        prev.map((s) =>
          s.id === existing.id ? { ...s, quantityToBuy: s.quantityToBuy + 1 } : s
        )
      );
      if (isCloudActive && cloudId) {
        void cloudAdjustShoppingDelta(cloudId, existing.id, 1);
      }
      return;
    }

    const created: ShoppingItem = {
      id: createId('shop'),
      name,
      quantityToBuy: 1,
      source: 'manual',
      addedAt: Date.now()
    };
    setShoppingList((prev) => [created, ...prev]);
    if (isCloudActive && cloudId) {
      void cloudSaveShopping(cloudId, created);
    }
  };

  const handleAdjustShoppingQty = (shoppingId: string, delta: number) => {
    const target = shoppingList.find((s) => s.id === shoppingId);
    if (!target) return;
    const nextQty = Math.max(1, target.quantityToBuy + delta);
    if (nextQty === target.quantityToBuy) return;

    setShoppingList((prev) =>
      prev.map((s) => (s.id === shoppingId ? { ...s, quantityToBuy: nextQty } : s))
    );
    if (isCloudActive && cloudId) {
      void cloudAdjustShoppingDelta(cloudId, shoppingId, delta);
    }
  };

  const handleRestockItem = (shoppingItem: ShoppingItem) => {
    const { locationName, compartmentName } = findCompartmentNames(
      locations,
      shoppingItem.originLocationId,
      shoppingItem.originCompartmentId
    );

    if (
      shoppingItem.originLocationId &&
      shoppingItem.originCompartmentId &&
      locationName &&
      compartmentName
    ) {
      upsertInventoryItem({
        name: shoppingItem.name,
        quantity: shoppingItem.quantityToBuy,
        unit: shoppingItem.unit,
        locationId: shoppingItem.originLocationId,
        compartmentId: shoppingItem.originCompartmentId,
        barcode: shoppingItem.barcode
      });
      setShoppingList((prev) => prev.filter((s) => s.id !== shoppingItem.id));
      if (isCloudActive && cloudId) {
        void cloudDeleteShopping(cloudId, shoppingItem.id);
      }
      showToast(
        `"${shoppingItem.name}" rimesso in ${locationName} → ${compartmentName}`
      );
      return;
    }

    setItemModal({ kind: 'place-shopping', shoppingItem });
  };

  const handleRemoveShoppingItem = (shoppingId: string) => {
    setShoppingList((prev) => prev.filter((s) => s.id !== shoppingId));
    if (isCloudActive && cloudId) {
      void cloudDeleteShopping(cloudId, shoppingId);
    }
  };

  const handleToggleInCart = (shoppingId: string) => {
    const target = shoppingList.find((s) => s.id === shoppingId);
    if (!target) return;
    const updated: ShoppingItem = { ...target, inCart: !target.inCart };
    setShoppingList((prev) =>
      prev.map((s) => (s.id === shoppingId ? updated : s))
    );
    if (isCloudActive && cloudId) {
      void cloudSaveShopping(cloudId, updated);
    }
  };

  const handleFinishCartCheckout = () => {
    const checkedItems = shoppingList.filter((s) => Boolean(s.inCart));
    if (checkedItems.length === 0) return;

    const now = Date.now();
    const workingItems = [...items];
    const itemsToSave: InventoryItem[] = [];
    const itemsToAdjust: Array<{ id: string; delta: number }> = [];
    const idsToDeleteFromShopping: string[] = [];
    let unplacedInventoryItem: ShoppingItem | null = null;
    let restockedCount = 0;

    for (const entry of checkedItems) {
      if (entry.source !== 'inventory') {
        idsToDeleteFromShopping.push(entry.id);
        continue;
      }

      const { locationName, compartmentName } = findCompartmentNames(
        locations,
        entry.originLocationId,
        entry.originCompartmentId
      );

      if (
        !entry.originLocationId ||
        !entry.originCompartmentId ||
        !locationName ||
        !compartmentName
      ) {
        if (!unplacedInventoryItem) {
          unplacedInventoryItem = entry;
        }
        continue;
      }

      idsToDeleteFromShopping.push(entry.id);
      restockedCount += 1;

      const norm = normalizeName(entry.name);
      const existingIdx = workingItems.findIndex(
        (item) =>
          item.locationId === entry.originLocationId &&
          item.compartmentId === entry.originCompartmentId &&
          (normalizeName(item.name) === norm ||
            (Boolean(entry.barcode) && item.barcode === entry.barcode))
      );

      if (existingIdx !== -1) {
        const existing = workingItems[existingIdx];
        const updated: InventoryItem = {
          ...existing,
          quantity: roundQty(existing.quantity + entry.quantityToBuy),
          unit: entry.unit ?? existing.unit,
          barcode: entry.barcode ?? existing.barcode,
          updatedAt: now
        };
        workingItems[existingIdx] = updated;
        if (entry.unit || entry.barcode) {
          itemsToSave.push(updated);
        } else {
          itemsToAdjust.push({ id: existing.id, delta: entry.quantityToBuy });
        }
      } else {
        const created: InventoryItem = {
          id: createId('item'),
          name: entry.name,
          quantity: entry.quantityToBuy,
          unit: entry.unit,
          locationId: entry.originLocationId,
          compartmentId: entry.originCompartmentId,
          barcode: entry.barcode,
          updatedAt: now
        };
        workingItems.unshift(created);
        itemsToSave.push(created);
      }
    }

    setItems(workingItems);
    setShoppingList((prev) =>
      prev.filter((s) => !idsToDeleteFromShopping.includes(s.id))
    );

    if (isCloudActive && cloudId) {
      itemsToSave.forEach((it) => void cloudSaveItem(cloudId, it));
      itemsToAdjust.forEach(({ id, delta }) =>
        void cloudAdjustItemDelta(cloudId, id, delta)
      );
      idsToDeleteFromShopping.forEach((sid) => void cloudDeleteShopping(cloudId, sid));
    }

    if (unplacedInventoryItem) {
      setItemModal({ kind: 'place-shopping', shoppingItem: unplacedInventoryItem });
    } else if (restockedCount > 0) {
      showToast(
        `${restockedCount} ${restockedCount === 1 ? 'prodotto rimesso' : 'prodotti rimessi'} al suo posto!`
      );
    } else {
      showToast('Spesa completata!');
    }
  };

  const handleCopyShoppingList = async () => {
    if (shoppingList.length === 0) return;
    const lines = shoppingList.map((s) => {
      const qtyPart = s.quantityToBuy > 1 ? ` ×${s.quantityToBuy}` : '';
      const unitPart = s.unit ? ` (${s.unit})` : '';
      return `• ${s.name}${qtyPart}${unitPart}`;
    });
    const text = `Da riprendere:\n${lines.join('\n')}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Lista spesa copiata negli appunti');
    } catch {
      showToast('Impossibile copiare automaticamente');
    }
  };

  const handleDismissInstallBanner = () => {
    saveInstallDismissed();
    setInstallDismissed(true);
  };

  const handleCloseTutorial = () => {
    saveTutorialSeen();
    saveSeenNewsVersion(APP_NEWS_VERSION);
    setTutorialOpen(false);
  };

  const handleCloseWhatsNew = () => {
    saveSeenNewsVersion(APP_NEWS_VERSION);
    setWhatsNewOpen(false);
  };

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
    } else {
      handleDismissInstallBanner();
    }
  };

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      Boolean((window.navigator as { standalone?: boolean }).standalone));
  const isIosBrowser =
    typeof navigator !== 'undefined' &&
    /iphone|ipad|ipod/i.test(navigator.userAgent) &&
    !isStandalone;
  const homeInstallBanner: 'prompt' | 'ios' | 'hidden' =
    isStandalone || installDismissed
      ? 'hidden'
      : installPrompt !== null
        ? 'prompt'
        : isIosBrowser
          ? 'ios'
          : 'hidden';

  const handleJumpToLocation = (locationId: string, compartmentId: string) => {
    setSelectedLocationId(locationId);
    setFocusedCompartmentId(compartmentId);
    setActiveTab('home');
  };

  const handleExportBackup = () => {
    const payload = buildBackupPayload({
      locations,
      items,
      shoppingList,
      catalog: loadBarcodeCatalog()
    });
    downloadBackupFile(payload);
    showToast('Backup JSON scaricato');
  };

  const handleImportBackup = (
    backup: CasaMiaBackup,
    mode: 'replace' | 'merge'
  ) => {
    if (mode === 'replace') {
      setLocations(backup.locations);
      setItems(backup.items);
      setShoppingList(backup.shoppingList);
      saveLocations(backup.locations);
      saveItems(backup.items);
      saveShoppingList(backup.shoppingList);
      mergeCatalogIntoLocal(backup.catalog);
      setBarcodeCount(Object.keys(loadBarcodeCatalog()).length);
      if (isCloudActive && cloudId) {
        void cloudReplaceAllData(cloudId, {
          locations: backup.locations,
          items: backup.items,
          shoppingList: backup.shoppingList,
          catalog: backup.catalog
        });
      }
      setSelectedLocationId(null);
      setFocusedCompartmentId(null);
      showToast('Backup ripristinato completamente');
      return;
    }

    const mergedLocs = [...locations];
    backup.locations.forEach((loc) => {
      if (!mergedLocs.some((existing) => existing.id === loc.id)) {
        mergedLocs.push(loc);
      }
    });

    const mergedItems = [...items];
    backup.items.forEach((item) => {
      if (!mergedItems.some((existing) => existing.id === item.id)) {
        mergedItems.push(item);
      }
    });

    const mergedShop = [...shoppingList];
    backup.shoppingList.forEach((entry) => {
      if (!mergedShop.some((existing) => existing.id === entry.id)) {
        mergedShop.push(entry);
      }
    });

    setLocations(mergedLocs);
    setItems(mergedItems);
    setShoppingList(mergedShop);
    mergeCatalogIntoLocal(backup.catalog);
    setBarcodeCount(Object.keys(loadBarcodeCatalog()).length);

    if (isCloudActive && cloudId) {
      mergedLocs.forEach((loc) => void cloudSaveLocation(cloudId, loc));
      mergedItems.forEach((item) => void cloudSaveItem(cloudId, item));
      mergedShop.forEach((entry) => void cloudSaveShopping(cloudId, entry));
      Object.values(backup.catalog).forEach(
        (cat) => void cloudSaveCatalogEntry(cloudId, cat)
      );
    }

    showToast('Dati del backup uniti a quelli attuali');
  };

  const handleResetDemo = () => {
    if (!import.meta.env.DEV) return;
    const fresh = resetAllDemoData();
    setLocations(fresh.locations);
    setItems(fresh.items);
    setShoppingList(fresh.shoppingList);
    if (isCloudActive && cloudId) {
      void cloudReplaceAllData(cloudId, fresh);
    }
    setSelectedLocationId(null);
    setFocusedCompartmentId(null);
    setActiveTab('home');
    showToast('Dati di esempio ripristinati');
  };

  const handleSelectTab = (tab: TabKey) => {
    setActiveTab(tab);
    setSelectedLocationId(null);
    setFocusedCompartmentId(null);
  };

  if (!authReady || (user && resolvingHousehold && !localOnlyMode)) {
    return (
      <div className="auth-gate-shell">
        <div className="auth-gate-card">
          <p>Caricamento Casamia...</p>
        </div>
      </div>
    );
  }

  if (permissionDenied && user && !localOnlyMode) {
    return (
      <AuthGateView
        mode="unauthorized"
        userEmail={user.email}
        authBusy={authBusy}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onSignOut={() => void handleSignOut()}
        onUseLocalOnly={() => setLocalOnlyMode(true)}
      />
    );
  }

  if (!user && !localOnlyMode) {
    return (
      <AuthGateView
        mode="signed-out"
        authBusy={authBusy}
        errorMessage={authError}
        onGoogleSignIn={() => void handleGoogleSignIn()}
        onSignOut={() => void handleSignOut()}
        onUseLocalOnly={() => setLocalOnlyMode(true)}
      />
    );
  }

  return (
    <div className="app-shell">
      <main className="app-content">
        {activeTab === 'home' && !selectedLocation && (
          <HomeView
            householdLabel={activeHousehold?.label ?? 'Casa MiLo (Locale)'}
            locations={locations}
            items={items}
            shoppingList={shoppingList}
            syncBadge={{
              mode: isCloudActive ? 'cloud' : 'local',
              status: syncStatus
            }}
            onSelectLocation={(id, compartmentId) => {
              setSelectedLocationId(id);
              setFocusedCompartmentId(compartmentId ?? null);
            }}
            onAddLocation={() => setLocationEditorTarget('new')}
            onEditLocation={(loc) => setLocationEditorTarget(loc)}
            onOpenScanner={() => handleSelectTab('scan')}
            onOpenShopping={() => handleSelectTab('shopping')}
            onRestockItem={handleRestockItem}
            onAddLowStockToShopping={handleAddLowStockToShopping}
            onOpenMinStockManager={() => setMinStockManagerOpen(true)}
            installBanner={homeInstallBanner}
            onInstallPwa={() => void handleInstallPwa()}
            onDismissInstallBanner={handleDismissInstallBanner}
          />
        )}

        {activeTab === 'home' && selectedLocation && (
          <LocationDetailView
            location={selectedLocation}
            allLocations={locations}
            items={items}
            shoppingList={shoppingList}
            initialCompartmentId={focusedCompartmentId}
            onBack={() => {
              setSelectedLocationId(null);
              setFocusedCompartmentId(null);
            }}
            onEditLocation={() => setLocationEditorTarget(selectedLocation)}
            onQuickAddCompartment={handleQuickAddCompartment}
            onQuickAddItem={handleQuickAddItem}
            onOpenFullAddItem={(locationId, compartmentId) =>
              setItemModal({ kind: 'create', locationId, compartmentId })
            }
            onAdjustItem={handleAdjustItem}
            onEditItem={(item) => setItemModal({ kind: 'edit', item })}
            onMoveItem={(item) => setMoveItemTarget(item)}
            onDeleteItem={handleDeleteItem}
            onAddLowStockToShopping={handleAddLowStockToShopping}
          />
        )}

        {activeTab === 'search' && (
          <SearchView
            items={items}
            shoppingList={shoppingList}
            locations={locations}
            onAdjustItem={handleAdjustItem}
            onEditItem={(item) => setItemModal({ kind: 'edit', item })}
            onMoveItem={(item) => setMoveItemTarget(item)}
            onDeleteItem={handleDeleteItem}
            onJumpToLocation={handleJumpToLocation}
            onRestockItem={handleRestockItem}
            onAddLowStockToShopping={handleAddLowStockToShopping}
          />
        )}

        {activeTab === 'scan' && (
          <ScanAndQuickAddView
            locations={locations}
            items={items}
            onSaveItem={handleQuickHubSaveItem}
            onSaveCatalogEntry={handleSaveCatalogEntry}
            onBulkAddItems={handleBulkAddItems}
            onAdjustItem={handleAdjustItem}
            onMoveToShopping={moveItemToShopping}
            onNotify={(msg) => showToast(msg)}
          />
        )}

        {activeTab === 'shopping' && (
          <ShoppingView
            shoppingList={shoppingList}
            locations={locations}
            onAddManual={handleAddManualShopping}
            onAdjustShoppingQty={handleAdjustShoppingQty}
            onToggleInCart={handleToggleInCart}
            onFinishCartCheckout={handleFinishCartCheckout}
            onRestockItem={handleRestockItem}
            onPlaceManualItem={(shoppingItem) =>
              setItemModal({ kind: 'place-shopping', shoppingItem })
            }
            onRemoveShoppingItem={handleRemoveShoppingItem}
            onCopyList={() => void handleCopyShoppingList()}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            householdLabel={activeHousehold?.label ?? 'Casa MiLo (Locale)'}
            user={
              user
                ? {
                    displayName: user.displayName,
                    email: user.email,
                    photoURL: user.photoURL
                  }
                : null
            }
            localOnlyMode={localOnlyMode}
            syncStatus={syncStatus}
            themePreference={themePreference}
            stats={{
              locations: locations.length,
              items: items.length,
              shopping: shoppingList.length,
              barcodes: barcodeCount,
              lowStockMonitored: items.filter(
                (i) => typeof i.minQuantity === 'number' && i.minQuantity > 0
              ).length
            }}
            onChangeTheme={setThemePreference}
            onOpenMinStockManager={() => setMinStockManagerOpen(true)}
            onOpenTutorial={() => setTutorialOpen(true)}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            canInstallPwa={installPrompt !== null}
            onInstallPwa={() => void handleInstallPwa()}
            onSignIn={() => {
              setLocalOnlyMode(false);
              void handleGoogleSignIn();
            }}
            onSignOut={() => void handleSignOut()}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      {toast && (
        <div className="toast-banner" role="status" aria-live="polite">
          <span>{toast.message}</span>
          {toast.undo && (
            <button type="button" className="toast-undo-btn" onClick={toast.undo}>
              Annulla
            </button>
          )}
        </div>
      )}

      <nav className="bottom-nav" aria-label="Navigazione principale">
        <button
          type="button"
          className={`nav-item ${activeTab === 'home' ? 'nav-item--active' : ''}`}
          onClick={() => handleSelectTab('home')}
        >
          <NavHomeIcon />
          <span>Casa</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'search' ? 'nav-item--active' : ''}`}
          onClick={() => handleSelectTab('search')}
        >
          <NavSearchIcon />
          <span>Cerca</span>
        </button>

        <button
          type="button"
          className={`nav-scan-btn ${activeTab === 'scan' ? 'nav-scan-btn--active' : ''}`}
          onClick={() => handleSelectTab('scan')}
          aria-label="Apri scanner o aggiungi prodotto"
        >
          <NavScanIcon />
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'shopping' ? 'nav-item--active' : ''}`}
          onClick={() => handleSelectTab('shopping')}
        >
          <span className="nav-icon-badge-wrap">
            <NavShoppingIcon />
            {shoppingList.length > 0 && (
              <span className="nav-badge">{shoppingList.length}</span>
            )}
          </span>
          <span>Spesa</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'settings' ? 'nav-item--active' : ''}`}
          onClick={() => handleSelectTab('settings')}
        >
          <NavSettingsIcon />
          <span>Opzioni</span>
        </button>
      </nav>

      {locationEditorTarget !== null && (
        <LocationEditorModal
          initialLocation={locationEditorTarget === 'new' ? null : locationEditorTarget}
          onSave={handleSaveLocation}
          onDelete={handleDeleteLocation}
          onClose={() => setLocationEditorTarget(null)}
        />
      )}

      {itemModal !== null && locations.length > 0 && (
        <ItemEditorModal
          mode={itemModal.kind}
          initialItem={itemModal.kind === 'edit' ? itemModal.item : null}
          initialName={
            itemModal.kind === 'place-shopping' ? itemModal.shoppingItem.name : ''
          }
          initialQuantity={
            itemModal.kind === 'place-shopping'
              ? itemModal.shoppingItem.quantityToBuy
              : 1
          }
          initialUnit={
            itemModal.kind === 'place-shopping' ? itemModal.shoppingItem.unit ?? '' : ''
          }
          initialLocationId={
            itemModal.kind === 'create'
              ? itemModal.locationId
              : itemModal.kind === 'place-shopping'
                ? itemModal.shoppingItem.originLocationId
                : undefined
          }
          initialCompartmentId={
            itemModal.kind === 'create'
              ? itemModal.compartmentId
              : itemModal.kind === 'place-shopping'
                ? itemModal.shoppingItem.originCompartmentId
                : undefined
          }
          locations={locations}
          onSave={handleSaveItemModal}
          onMoveToShopping={
            itemModal.kind === 'edit'
              ? () => {
                  moveItemToShopping(itemModal.item);
                  setItemModal(null);
                }
              : undefined
          }
          onOpenMove={
            itemModal.kind === 'edit' && locations.length > 0
              ? (item) => {
                  setItemModal(null);
                  setMoveItemTarget(item);
                }
              : undefined
          }
          onDelete={itemModal.kind === 'edit' ? handleDeleteItem : undefined}
          onClose={() => setItemModal(null)}
        />
      )}

      {moveItemTarget !== null && locations.length > 0 && (
        <MoveItemModal
          item={moveItemTarget}
          locations={locations}
          onMove={handleMoveItem}
          onClose={() => setMoveItemTarget(null)}
        />
      )}

      {minStockManagerOpen && (
        <MinStockManagerModal
          items={items}
          locations={locations}
          onSetMinQuantity={handleSetMinQuantity}
          onClose={() => setMinStockManagerOpen(false)}
        />
      )}

      {tutorialOpen && (
        <OnboardingTutorialModal
          householdLabel={activeHousehold?.label ?? 'Casamia'}
          onFinish={handleCloseTutorial}
        />
      )}

      {whatsNewOpen && !tutorialOpen && (
        <WhatsNewModal onClose={handleCloseWhatsNew} />
      )}

      {duplicateConflict !== null && (
        <DuplicateItemModal
          draft={duplicateConflict.draft}
          existingItem={duplicateConflict.existingItem}
          locations={locations}
          onMergeIntoExisting={handleResolveDuplicateMergeExisting}
          onMoveHereAndMerge={handleResolveDuplicateMoveHere}
          onKeepBoth={handleResolveDuplicateKeepBoth}
          onClose={() => setDuplicateConflict(null)}
        />
      )}
    </div>
  );
};

export default App;
