import React, { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  Bell,
  Calendar,
  Camera,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
  X
} from 'lucide-react';
import { getQuantityStep, roundQty } from '../state/inventoryHelpers';
import { InventoryItem, Location, QUICK_UNITS } from '../types/inventory';
import { compressImageToDataUrl } from '../utils/imageCompress';

export interface ItemDraft {
  id?: string;
  name: string;
  quantity: number;
  unit?: string;
  minQuantity?: number;
  locationId: string;
  compartmentId: string;
  barcode?: string;
  expiryDate?: string;
  photoDataUrl?: string;
}

interface ItemEditorModalProps {
  mode: 'create' | 'edit' | 'place-shopping';
  initialItem?: InventoryItem | null;
  initialName?: string;
  initialQuantity?: number;
  initialUnit?: string;
  initialLocationId?: string;
  initialCompartmentId?: string;
  locations: Location[];
  onSave: (draft: ItemDraft) => void;
  onMoveToShopping?: (itemId: string) => void;
  onOpenMove?: (item: InventoryItem) => void;
  onDelete?: (itemId: string) => void;
  onClose: () => void;
}

export const ItemEditorModal: React.FC<ItemEditorModalProps> = ({
  mode,
  initialItem,
  initialName = '',
  initialQuantity = 1,
  initialUnit = '',
  initialLocationId,
  initialCompartmentId,
  locations,
  onSave,
  onMoveToShopping,
  onOpenMove,
  onDelete,
  onClose
}) => {
  const defaultLoc =
    locations.find((l) => l.id === (initialItem?.locationId ?? initialLocationId)) ??
    locations[0];
  const defaultComp =
    defaultLoc?.compartments.find(
      (c) => c.id === (initialItem?.compartmentId ?? initialCompartmentId)
    ) ?? defaultLoc?.compartments[0];

  const [name, setName] = useState(initialItem?.name ?? initialName);
  const [quantity, setQuantity] = useState(initialItem?.quantity ?? initialQuantity);
  const [unit, setUnit] = useState(initialItem?.unit ?? initialUnit);
  const [minQuantity, setMinQuantity] = useState<number | undefined>(initialItem?.minQuantity);
  const [locationId, setLocationId] = useState(defaultLoc?.id ?? '');
  const [compartmentId, setCompartmentId] = useState(defaultComp?.id ?? '');
  const [expiryDate, setExpiryDate] = useState(initialItem?.expiryDate ?? '');
  const [photoDataUrl, setPhotoDataUrl] = useState(initialItem?.photoDataUrl ?? '');
  const [photoBusy, setPhotoBusy] = useState(false);

  const qtyStep = getQuantityStep(unit);
  const minStockPresets = qtyStep < 1 ? [0.5, 1, 2] : [1, 2, 3];

  const currentLoc = locations.find((l) => l.id === locationId) ?? locations[0];
  const sortedCompartments = currentLoc
    ? [...currentLoc.compartments].sort((a, b) => a.order - b.order)
    : [];

  useEffect(() => {
    if (!currentLoc) return;
    const valid = currentLoc.compartments.some((c) => c.id === compartmentId);
    if (!valid) {
      const first = [...currentLoc.compartments].sort((a, b) => a.order - b.order)[0];
      setCompartmentId(first?.id ?? '');
    }
  }, [locationId, currentLoc, compartmentId]);

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setPhotoDataUrl(compressed);
    } catch {
      // Ignore invalid image files
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = name.trim();
    if (!cleaned || !locationId || !compartmentId) return;
    const minQty = qtyStep < 1 ? 0.1 : 1;
    onSave({
      id: initialItem?.id,
      name: cleaned,
      quantity: roundQty(Math.max(minQty, quantity)),
      unit: unit.trim() || undefined,
      minQuantity:
        typeof minQuantity === 'number' && minQuantity > 0
          ? roundQty(minQuantity)
          : undefined,
      locationId,
      compartmentId,
      barcode: initialItem?.barcode,
      expiryDate: expiryDate || undefined,
      photoDataUrl: photoDataUrl || undefined
    });
  };

  const title =
    mode === 'edit'
      ? 'Modifica prodotto'
      : mode === 'place-shopping'
        ? 'Dove lo metti in casa?'
        : 'Nuovo prodotto';

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={title}>
      <div className="sheet-panel">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2>{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Chiudi">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="sheet-form">
          <label className="field-label">
            Nome prodotto
            <input
              type="text"
              className="text-input"
              placeholder="Es. Latte parzialmente scremato"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus={mode !== 'place-shopping'}
              required
            />
          </label>

          <div className="field-group">
            <span className="field-label">
              Quantità {qtyStep < 1 ? '(anche mezze misure 0.5)' : ''}
            </span>
            <div className="qty-editor-row">
              <div className="stepper stepper--large">
                <button
                  type="button"
                  className="stepper-btn"
                  onClick={() =>
                    setQuantity((q) => roundQty(Math.max(qtyStep, q - qtyStep)))
                  }
                  aria-label="Diminuisci quantità"
                >
                  <Minus size={18} />
                </button>
                <input
                  type="number"
                  inputMode="decimal"
                  step={qtyStep}
                  min={qtyStep < 1 ? 0.1 : 1}
                  className="stepper-qty-input"
                  value={quantity}
                  onChange={(e) => {
                    const parsed = Number.parseFloat(e.target.value);
                    if (!Number.isNaN(parsed)) {
                      setQuantity(parsed);
                    }
                  }}
                  aria-label="Quantità numerica"
                />
                <button
                  type="button"
                  className="stepper-btn stepper-btn--plus"
                  onClick={() => setQuantity((q) => roundQty(q + qtyStep))}
                  aria-label="Aumenta quantità"
                >
                  <Plus size={18} />
                </button>
              </div>
              {qtyStep < 1 && (
                <div className="quick-half-chips">
                  {[0.5, 1, 1.5].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`kind-chip kind-chip--sub ${
                        quantity === preset ? 'kind-chip--active' : ''
                      }`}
                      onClick={() => setQuantity(preset)}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Unità (opzionale)</span>
            <div className="kind-grid">
              {QUICK_UNITS.map((u) => (
                <button
                  key={u || 'none'}
                  type="button"
                  className={`kind-chip ${unit === u ? 'kind-chip--active' : ''}`}
                  onClick={() => setUnit(u)}
                >
                  {u || 'Nessuna'}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Luogo</span>
            <div className="kind-grid">
              {locations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  className={`kind-chip ${locationId === loc.id ? 'kind-chip--active' : ''}`}
                  onClick={() => setLocationId(loc.id)}
                >
                  {loc.name}
                </button>
              ))}
            </div>
          </div>

          {sortedCompartments.length > 0 && (
            <div className="field-group">
              <span className="field-label">Ripiano / Cassetto</span>
              <div className="kind-grid">
                {sortedCompartments.map((comp) => (
                  <button
                    key={comp.id}
                    type="button"
                    className={`kind-chip ${compartmentId === comp.id ? 'kind-chip--active' : ''}`}
                    onClick={() => setCompartmentId(comp.id)}
                  >
                    {comp.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="field-group">
            <span className="field-label">
              <Bell size={14} /> Scorta minima (avvisa quando ≤)
            </span>
            <div className="min-stock-editor-row">
              <button
                type="button"
                className={`kind-chip kind-chip--sub ${
                  !minQuantity ? 'kind-chip--active' : ''
                }`}
                onClick={() => setMinQuantity(undefined)}
              >
                Spento
              </button>
              {minStockPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`kind-chip kind-chip--sub ${
                    minQuantity === preset ? 'kind-chip--active' : ''
                  }`}
                  onClick={() => setMinQuantity(preset)}
                >
                  {preset}
                  {unit ? ` ${unit}` : ''}
                </button>
              ))}
              {typeof minQuantity === 'number' && minQuantity > 0 && (
                <div className="stepper stepper--compact">
                  <button
                    type="button"
                    className="stepper-btn stepper-btn--xs"
                    onClick={() =>
                      setMinQuantity((m) => {
                        const next = roundQty((m ?? qtyStep) - qtyStep);
                        return next > 0 ? next : undefined;
                      })
                    }
                    aria-label="Diminuisci scorta minima"
                  >
                    <Minus size={14} />
                  </button>
                  <span className="stepper-qty stepper-qty--sm">{minQuantity}</span>
                  <button
                    type="button"
                    className="stepper-btn stepper-btn--plus stepper-btn--xs"
                    onClick={() =>
                      setMinQuantity((m) => roundQty((m ?? 0) + qtyStep))
                    }
                    aria-label="Aumenta scorta minima"
                  >
                    <Plus size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Optional expiry & photo */}
          <div className="optional-row">
            <div className="field-group optional-col">
              <span className="field-label">
                <Calendar size={14} /> Scadenza (opzionale)
              </span>
              <div className="date-input-wrap">
                <input
                  type="date"
                  className="text-input text-input--compact"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                />
                {expiryDate && (
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => setExpiryDate('')}
                    aria-label="Rimuovi scadenza"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>

            <div className="field-group optional-col">
              <span className="field-label">
                <Camera size={14} /> Foto (opzionale)
              </span>
              {photoDataUrl ? (
                <div className="photo-preview-row">
                  <img src={photoDataUrl} alt="Anteprima prodotto" className="photo-thumb" />
                  <button
                    type="button"
                    className="pill-action"
                    onClick={() => setPhotoDataUrl('')}
                  >
                    Togli foto
                  </button>
                </div>
              ) : (
                <label className="pill-action photo-upload-label">
                  <Camera size={16} />
                  <span>{photoBusy ? 'Compressione...' : 'Scatta o scegli'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => void handlePhotoPick(e)}
                    hidden
                  />
                </label>
              )}
            </div>
          </div>

          {mode === 'edit' && initialItem && (
            <div className="edit-extra-actions">
              {onOpenMove && (
                <button
                  type="button"
                  className="btn btn--secondary btn--grow"
                  onClick={() => onOpenMove(initialItem)}
                >
                  <ArrowRightLeft size={16} />
                  Sposta
                </button>
              )}
              {onMoveToShopping && (
                <button
                  type="button"
                  className="btn btn--secondary btn--grow"
                  onClick={() => onMoveToShopping(initialItem.id)}
                >
                  <ShoppingBasket size={16} />
                  Segna finito
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="btn btn--danger-outline"
                  onClick={() => onDelete(initialItem.id)}
                  aria-label="Elimina definitivamente"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          )}

          <div className="sheet-actions">
            <button type="submit" className="btn btn--primary btn--grow" disabled={photoBusy}>
              {mode === 'edit'
                ? 'Salva prodotto'
                : mode === 'place-shopping'
                  ? 'Metti al suo posto'
                  : 'Aggiungi in casa'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
