import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ListPlus,
  Loader2,
  MapPin,
  Minus,
  Plus,
  QrCode,
  ShoppingBasket,
  Zap
} from 'lucide-react';
import { COMMON_HOME_SUGGESTIONS, parseBulkLines } from '../data/commonSuggestions';
import { lookupBarcodeOnline, saveBarcodeToCatalog } from '../services/barcodeLookup';
import { findCompartmentNames, getQuantityStep, normalizeName } from '../state/inventoryHelpers';
import { InventoryItem, Location } from '../types/inventory';
import { BarcodeCamera } from './BarcodeCamera';
import { ItemDraft } from './ItemEditorModal';

type QuickMode = 'scan' | 'bulk' | 'staples';

interface PendingScanForm {
  barcode: string;
  name: string;
  quantity: number;
  unit?: string;
  quantityHint?: string;
  sourceLabel: string;
  notFound: boolean;
}

interface ScanAndQuickAddViewProps {
  locations: Location[];
  items: InventoryItem[];
  onSaveItem: (draft: ItemDraft & { barcode?: string }) => boolean;
  onSaveCatalogEntry?: (info: import('../services/barcodeLookup').BarcodeProductInfo) => void;
  onBulkAddItems: (
    entries: Array<{ name: string; quantity: number; unit?: string }>,
    locationId: string,
    compartmentId: string
  ) => void;
  onAdjustItem: (itemId: string, delta: number) => void;
  onMoveToShopping: (item: InventoryItem) => void;
  onNotify: (message: string) => void;
}

export const ScanAndQuickAddView: React.FC<ScanAndQuickAddViewProps> = ({
  locations,
  items,
  onSaveItem,
  onSaveCatalogEntry,
  onBulkAddItems,
  onAdjustItem,
  onMoveToShopping,
  onNotify
}) => {
  const [mode, setMode] = useState<QuickMode>('scan');
  const [targetLocId, setTargetLocId] = useState<string>(locations[0]?.id ?? '');
  const [targetCompId, setTargetCompId] = useState<string>(
    locations[0]?.compartments[0]?.id ?? ''
  );

  // Scanner state
  const [burstMode, setBurstMode] = useState<boolean>(false);
  const [manualBarcode, setManualBarcode] = useState<string>('');
  const [isLookingUp, setIsLookingUp] = useState<boolean>(false);
  const [scannedExistingId, setScannedExistingId] = useState<string | null>(null);
  const [pendingScan, setPendingScan] = useState<PendingScanForm | null>(null);

  // Bulk text state
  const [bulkText, setBulkText] = useState<string>('');

  const currentLoc = locations.find((l) => l.id === targetLocId) ?? locations[0];
  const sortedCompartments = currentLoc
    ? [...currentLoc.compartments].sort((a, b) => a.order - b.order)
    : [];

  useEffect(() => {
    if (!currentLoc) return;
    if (currentLoc.id !== targetLocId) {
      setTargetLocId(currentLoc.id);
    }
    const compValid = currentLoc.compartments.some((c) => c.id === targetCompId);
    if (!compValid) {
      const first = [...currentLoc.compartments].sort((a, b) => a.order - b.order)[0];
      setTargetCompId(first?.id ?? '');
    }
  }, [currentLoc, targetLocId, targetCompId]);

  const parsedBulk = useMemo(() => parseBulkLines(bulkText), [bulkText]);
  const scannedExistingItem = useMemo(
    () => items.find((i) => i.id === scannedExistingId) ?? null,
    [items, scannedExistingId]
  );

  const handleDetectedBarcode = async (rawCode: string) => {
    const code = rawCode.trim();
    if (!code || isLookingUp) return;

    // 1. Check if barcode is already in household inventory (works 100% offline!)
    const existingByBarcode = items.find((item) => item.barcode === code);
    if (existingByBarcode) {
      setPendingScan(null);
      setScannedExistingId(existingByBarcode.id);
      if (burstMode) {
        onAdjustItem(existingByBarcode.id, 1);
        onNotify(`+1 ${existingByBarcode.name}`);
      }
      return;
    }

    setScannedExistingId(null);
    setIsLookingUp(true);

    const { product, offlineOrNetworkError } = await lookupBarcodeOnline(code);
    setIsLookingUp(false);

    if (product && burstMode && currentLoc && targetCompId) {
      saveBarcodeToCatalog(product);
      onSaveCatalogEntry?.(product);
      const addedDirectly = onSaveItem({
        name: product.name,
        quantity: 1,
        unit: product.unitHint,
        locationId: currentLoc.id,
        compartmentId: targetCompId,
        barcode: code
      });
      if (addedDirectly) {
        onNotify(`Raffica: aggiunto "${product.name}"`);
      }
      return;
    }

    const sourceLabel = product
      ? product.source === 'local-cache'
        ? 'Riconosciuto dalla memoria locale'
        : product.source === 'openbeautyfacts'
          ? 'Trovato su Open Beauty Facts'
          : product.source === 'openproductsfacts'
            ? 'Trovato su Open Products Facts'
            : product.source === 'openpetfoodfacts'
              ? 'Trovato su Open Pet Food Facts'
              : 'Trovato su Open Food Facts'
      : offlineOrNetworkError
        ? 'Offline: scrivi il nome a mano'
        : 'Codice non in archivio: scrivi il nome';

    setPendingScan({
      barcode: code,
      name: product?.name ?? '',
      quantity: 1,
      unit: product?.unitHint,
      quantityHint: product?.quantityHint,
      sourceLabel,
      notFound: !product
    });
  };

  const handleManualBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualBarcode.trim();
    if (!cleaned) return;
    setManualBarcode('');
    void handleDetectedBarcode(cleaned);
  };

  const handleConfirmPendingScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingScan || !currentLoc || !targetCompId) return;
    const cleanedName = pendingScan.name.trim();
    if (!cleanedName) return;

    const entry = {
      barcode: pendingScan.barcode,
      name: cleanedName,
      unitHint: pendingScan.unit,
      quantityHint: pendingScan.quantityHint,
      source: 'local-cache' as const
    };
    saveBarcodeToCatalog(entry);
    onSaveCatalogEntry?.(entry);

    onSaveItem({
      name: cleanedName,
      quantity: pendingScan.quantity,
      unit: pendingScan.unit,
      locationId: currentLoc.id,
      compartmentId: targetCompId,
      barcode: pendingScan.barcode
    });

    setPendingScan(null);
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (parsedBulk.length === 0 || !currentLoc || !targetCompId) return;
    onBulkAddItems(parsedBulk, currentLoc.id, targetCompId);
    setBulkText('');
  };

  if (locations.length === 0) {
    return (
      <div className="empty-state">
        <p>Crea prima almeno un luogo nella scheda Casa.</p>
      </div>
    );
  }

  return (
    <div className="quick-hub-view">
      <header className="top-header">
        <div>
          <span className="eyebrow">Inserimento rapido</span>
          <h1 className="page-title">Aggiungi in casa</h1>
        </div>
      </header>

      {/* Mode Switcher */}
      <div className="mode-tabs" role="tablist" aria-label="Modalità inserimento">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'scan'}
          className={`mode-tab ${mode === 'scan' ? 'mode-tab--active' : ''}`}
          onClick={() => setMode('scan')}
        >
          <QrCode size={16} />
          Scanner
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'bulk'}
          className={`mode-tab ${mode === 'bulk' ? 'mode-tab--active' : ''}`}
          onClick={() => setMode('bulk')}
        >
          <ListPlus size={16} />
          Lista veloce
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'staples'}
          className={`mode-tab ${mode === 'staples' ? 'mode-tab--active' : ''}`}
          onClick={() => setMode('staples')}
        >
          <Zap size={16} />
          Comuni (1 tap)
        </button>
      </div>

      {/* Fixed Target Shelf Picker */}
      <section className="target-shelf-card" aria-label="Destinazione rapida">
        <div className="target-shelf-head">
          <span className="target-shelf-label">
            <MapPin size={14} />
            Dove li stai mettendo adesso:
          </span>
        </div>

        <div className="chip-scroll-row">
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              className={`kind-chip ${currentLoc?.id === loc.id ? 'kind-chip--active' : ''}`}
              onClick={() => setTargetLocId(loc.id)}
            >
              {loc.name}
            </button>
          ))}
        </div>

        {sortedCompartments.length > 0 && (
          <div className="chip-scroll-row">
            {sortedCompartments.map((comp) => (
              <button
                key={comp.id}
                type="button"
                className={`kind-chip kind-chip--sub ${
                  targetCompId === comp.id ? 'kind-chip--active' : ''
                }`}
                onClick={() => setTargetCompId(comp.id)}
              >
                {comp.name}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* MODE 1: BARCODE SCANNER */}
      {mode === 'scan' && (
        <div className="scan-mode-panel">
          <div className="burst-toggle-row">
            <div>
              <strong>Modalità raffica</strong>
              <span>Aggiunge subito ×1 senza fermarsi sui prodotti riconosciuti</span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={burstMode}
              className={`toggle-pill ${burstMode ? 'toggle-pill--on' : ''}`}
              onClick={() => setBurstMode((v) => !v)}
            >
              <span className="toggle-thumb" />
            </button>
          </div>

          <BarcodeCamera
            active={mode === 'scan' && !pendingScan}
            onDetected={(code) => void handleDetectedBarcode(code)}
          />

          <form className="manual-barcode-row" onSubmit={handleManualBarcodeSubmit}>
            <input
              type="text"
              inputMode="numeric"
              className="text-input text-input--compact"
              placeholder="Oppure digita codice a barre (es. 8076809513753)..."
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
            />
            <button
              type="submit"
              className="pill-action pill-action--primary"
              disabled={!manualBarcode.trim() || isLookingUp}
            >
              Cerca
            </button>
          </form>

          {isLookingUp && (
            <div className="scan-status-card">
              <Loader2 size={18} className="spin-icon" />
              <span>Cerco il prodotto su Open Food Facts...</span>
            </div>
          )}

          {scannedExistingItem && (
            <div className="scan-result-card scan-result-card--existing">
              <div className="scan-result-head">
                <span className="scan-source-badge">Già presente in casa</span>
                <button
                  type="button"
                  className="text-link-btn"
                  onClick={() => setScannedExistingId(null)}
                >
                  Chiudi
                </button>
              </div>
              <h2 className="scan-result-title">{scannedExistingItem.name}</h2>
              <p className="scan-result-path">
                {(() => {
                  const p = findCompartmentNames(
                    locations,
                    scannedExistingItem.locationId,
                    scannedExistingItem.compartmentId
                  );
                  return p.locationName && p.compartmentName
                    ? `${p.locationName} → ${p.compartmentName}`
                    : 'Posizione salvata';
                })()}{' '}
                · Quantità attuale: <strong>{scannedExistingItem.quantity}</strong>
              </p>

              <div className="scan-existing-actions">
                {(() => {
                  const step = getQuantityStep(scannedExistingItem.unit);
                  return (
                    <>
                      <button
                        type="button"
                        className="btn btn--primary btn--sm btn--grow"
                        onClick={() => onAdjustItem(scannedExistingItem.id, step)}
                      >
                        <Plus size={16} />+{step}
                      </button>
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm"
                        onClick={() => onAdjustItem(scannedExistingItem.id, -step)}
                      >
                        <Minus size={16} />-{step}
                      </button>
                    </>
                  );
                })()}
                <button
                  type="button"
                  className="btn btn--danger-outline btn--sm"
                  onClick={() => {
                    onMoveToShopping(scannedExistingItem);
                    setScannedExistingId(null);
                  }}
                >
                  <ShoppingBasket size={15} />
                  Finito
                </button>
              </div>
            </div>
          )}

          {pendingScan && (
            <form className="scan-result-card" onSubmit={handleConfirmPendingScan}>
              <div className="scan-result-head">
                <span
                  className={`scan-source-badge ${
                    pendingScan.notFound ? 'scan-source-badge--warn' : ''
                  }`}
                >
                  {pendingScan.sourceLabel}
                </span>
                <span className="scan-code-label">#{pendingScan.barcode}</span>
              </div>

              <label className="field-label">
                Nome prodotto{pendingScan.quantityHint ? ` (${pendingScan.quantityHint})` : ''}
                <input
                  type="text"
                  className="text-input"
                  placeholder="Scrivi il nome del prodotto..."
                  value={pendingScan.name}
                  onChange={(e) =>
                    setPendingScan({ ...pendingScan, name: e.target.value })
                  }
                  autoFocus={pendingScan.notFound}
                  required
                />
              </label>

              <div className="scan-confirm-row">
                <div className="stepper stepper--compact">
                  <button
                    type="button"
                    className="stepper-btn"
                    onClick={() =>
                      setPendingScan({
                        ...pendingScan,
                        quantity: Math.max(1, pendingScan.quantity - 1)
                      })
                    }
                  >
                    <Minus size={16} />
                  </button>
                  <span className="stepper-qty">{pendingScan.quantity}</span>
                  <button
                    type="button"
                    className="stepper-btn stepper-btn--plus"
                    onClick={() =>
                      setPendingScan({
                        ...pendingScan,
                        quantity: pendingScan.quantity + 1
                      })
                    }
                  >
                    <Plus size={16} />
                  </button>
                </div>

                <button type="submit" className="btn btn--primary btn--sm btn--grow">
                  Salva nel ripiano
                </button>
              </div>

              <button
                type="button"
                className="text-link-btn"
                onClick={() => setPendingScan(null)}
              >
                Annulla scansione
              </button>
            </form>
          )}
        </div>
      )}

      {/* MODE 2: BULK MULTI-LINE ENTRY */}
      {mode === 'bulk' && (
        <form className="bulk-panel" onSubmit={handleBulkSubmit}>
          <label className="field-label">
            Scrivi o incolla più prodotti (uno per riga o separati da virgola)
            <textarea
              className="bulk-textarea"
              rows={6}
              placeholder={'Esempio:\nLatte 2\nPasta x3\nPassata di pomodoro\n6 Uova'}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
            />
          </label>

          {parsedBulk.length > 0 && (
            <div className="bulk-preview">
              <span className="field-label">Anteprima ({parsedBulk.length} prodotti):</span>
              <div className="bulk-preview-chips">
                {parsedBulk.map((entry, idx) => (
                  <span key={`${entry.name}-${idx}`} className="compartment-mini-chip">
                    {entry.name} ×{entry.quantity}
                  </span>
                ))}
              </div>
            </div>
          )}

          <button
            type="submit"
            className="btn btn--primary"
            disabled={parsedBulk.length === 0}
          >
            <Plus size={18} />
            Aggiungi {parsedBulk.length || ''} in {currentLoc?.name}
          </button>
        </form>
      )}

      {/* MODE 3: COMMON 1-TAP STAPLES */}
      {mode === 'staples' && (
        <div className="staples-panel">
          <p className="staples-intro">
            Tocca un prodotto per aggiungerlo subito al ripiano selezionato sopra (se c&apos;è già
            su quel ripiano aumenta di +1):
          </p>
          {COMMON_HOME_SUGGESTIONS.map((group) => (
            <section key={group.label} className="staples-group">
              <h2 className="section-heading">{group.label}</h2>
              <div className="kind-grid">
                {group.items.map((staple) => {
                  const existingHere = items.find(
                    (i) =>
                      i.compartmentId === targetCompId &&
                      normalizeName(i.name) === normalizeName(staple.name)
                  );
                  const existingElsewhere = !existingHere
                    ? items.find((i) => normalizeName(i.name) === normalizeName(staple.name))
                    : undefined;

                  return (
                    <button
                      key={staple.name}
                      type="button"
                      className={`staple-chip ${
                        existingHere
                          ? 'staple-chip--here'
                          : existingElsewhere
                            ? 'staple-chip--elsewhere'
                            : ''
                      }`}
                      onClick={() => {
                        if (!currentLoc || !targetCompId) return;
                        onSaveItem({
                          name: staple.name,
                          quantity: 1,
                          unit: staple.unit,
                          locationId: currentLoc.id,
                          compartmentId: targetCompId
                        });
                      }}
                    >
                      {existingHere ? <Check size={14} /> : <Plus size={14} />}
                      <span>{staple.name}</span>
                      {existingHere && <strong>×{existingHere.quantity}</strong>}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
