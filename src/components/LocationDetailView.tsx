import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, MapPin, Pencil, Plus, SlidersHorizontal } from 'lucide-react';
import { findCompartmentNames, normalizeName } from '../state/inventoryHelpers';
import {
  getFurnitureMeta,
  InventoryItem,
  Location,
  ShoppingItem
} from '../types/inventory';
import { FurnitureInteractiveView } from './FurnitureIllustration';
import { ItemRow } from './ItemRow';

interface LocationDetailViewProps {
  location: Location;
  allLocations: Location[];
  items: InventoryItem[];
  shoppingList: ShoppingItem[];
  initialCompartmentId?: string | null;
  onBack: () => void;
  onEditLocation: () => void;
  onQuickAddCompartment: (locationId: string) => void;
  onQuickAddItem: (name: string, locationId: string, compartmentId: string) => void;
  onOpenFullAddItem: (locationId: string, compartmentId: string) => void;
  onAdjustItem: (itemId: string, delta: number) => void;
  onEditItem: (item: InventoryItem) => void;
  onMoveItem: (item: InventoryItem) => void;
  onDeleteItem: (itemId: string) => void;
  onAddLowStockToShopping: (item: InventoryItem) => void;
}

export const LocationDetailView: React.FC<LocationDetailViewProps> = ({
  location,
  allLocations,
  items,
  shoppingList,
  initialCompartmentId,
  onBack,
  onEditLocation,
  onQuickAddCompartment,
  onQuickAddItem,
  onOpenFullAddItem,
  onAdjustItem,
  onEditItem,
  onMoveItem,
  onDeleteItem,
  onAddLowStockToShopping
}) => {
  const sortedCompartments = [...location.compartments].sort((a, b) => a.order - b.order);
  const [selectedId, setSelectedId] = useState<string>(
    initialCompartmentId ?? sortedCompartments[0]?.id ?? ''
  );
  const [quickName, setQuickName] = useState('');

  useEffect(() => {
    if (initialCompartmentId && sortedCompartments.some((c) => c.id === initialCompartmentId)) {
      setSelectedId(initialCompartmentId);
      return;
    }
    if (!sortedCompartments.some((c) => c.id === selectedId)) {
      setSelectedId(sortedCompartments[0]?.id ?? '');
    }
  }, [location, initialCompartmentId, selectedId, sortedCompartments]);

  const selectedCompartment =
    sortedCompartments.find((c) => c.id === selectedId) ?? sortedCompartments[0];
  const locationItems = items.filter((item) => item.locationId === location.id);
  const compartmentItems = selectedCompartment
    ? locationItems.filter((item) => item.compartmentId === selectedCompartment.id)
    : [];
  const meta = getFurnitureMeta(location.kind);

  const liveHintMatch = useMemo(() => {
    const q = normalizeName(quickName);
    if (q.length < 2 || !selectedCompartment) return null;
    return (
      items.find(
        (item) =>
          item.compartmentId !== selectedCompartment.id &&
          normalizeName(item.name).includes(q)
      ) ?? null
    );
  }, [quickName, items, selectedCompartment]);

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickName.trim();
    if (!cleaned || !selectedCompartment) return;
    onQuickAddItem(cleaned, location.id, selectedCompartment.id);
    setQuickName('');
  };

  return (
    <div className="detail-view">
      <header className="detail-header">
        <button type="button" className="icon-btn" onClick={onBack} aria-label="Torna a Casa">
          <ArrowLeft size={22} />
        </button>
        <div className="detail-title-wrap">
          <span className="detail-kicker">{meta.label}</span>
          <h1 className="detail-title">{location.name}</h1>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onEditLocation}
          aria-label="Modifica luogo"
        >
          <Pencil size={19} />
        </button>
      </header>

      <section className="detail-stage-wrap" aria-label={`Vista interna di ${location.name}`}>
        <FurnitureInteractiveView
          kind={location.kind}
          color={location.color}
          compartments={sortedCompartments}
          items={locationItems}
          selectedCompartmentId={selectedCompartment?.id ?? null}
          onSelectCompartment={setSelectedId}
        />

        <div className="detail-stage-actions">
          <button
            type="button"
            className="pill-action"
            onClick={() => onQuickAddCompartment(location.id)}
          >
            <Plus size={16} />
            Nuovo {meta.compartmentTerm.toLowerCase()}
          </button>
        </div>
      </section>

      {selectedCompartment && (
        <section className="compartment-drawer-panel" aria-live="polite">
          <div className="compartment-drawer-head">
            <div>
              <span className="compartment-drawer-kicker">{location.name}</span>
              <h2 className="compartment-drawer-title">{selectedCompartment.name}</h2>
            </div>
            <button
              type="button"
              className="pill-action"
              onClick={() => onOpenFullAddItem(location.id, selectedCompartment.id)}
            >
              <SlidersHorizontal size={15} />
              Con dettagli
            </button>
          </div>

          <form className="quick-add-bar" onSubmit={handleQuickSubmit}>
            <input
              type="text"
              className="text-input text-input--compact"
              placeholder="Aggiungi qui (es. Burro)..."
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
            />
            <button
              type="submit"
              className="pill-action pill-action--primary"
              disabled={!quickName.trim()}
            >
              <Plus size={16} />
              Aggiungi
            </button>
          </form>

          {liveHintMatch && (
            <div className="live-duplicate-hint">
              <div className="live-duplicate-hint-text">
                <MapPin size={14} />
                <span>
                  Già in casa: <strong>{liveHintMatch.name}</strong> ({liveHintMatch.quantity}
                  {liveHintMatch.unit ? ` ${liveHintMatch.unit}` : ''}) in{' '}
                  {(() => {
                    const p = findCompartmentNames(
                      allLocations,
                      liveHintMatch.locationId,
                      liveHintMatch.compartmentId
                    );
                    return p.locationName && p.compartmentName
                      ? `${p.locationName} → ${p.compartmentName}`
                      : 'altro ripiano';
                  })()}
                </span>
              </div>
              <button
                type="button"
                className="pill-action pill-action--primary"
                onClick={() => {
                  onAdjustItem(liveHintMatch.id, 1);
                  setQuickName('');
                }}
              >
                +1 lì
              </button>
            </div>
          )}

          {compartmentItems.length === 0 ? (
            <p className="compartment-empty-text">
              Nessun prodotto in questo {meta.compartmentTerm.toLowerCase()}. Usa la barra qui sopra
              per aggiungerlo al volo!
            </p>
          ) : (
            <div className="item-list">
              {compartmentItems.map((item) => (
                <ItemRow
                  key={item.id}
                  item={item}
                  onAdjust={onAdjustItem}
                  onEdit={onEditItem}
                  onMove={onMoveItem}
                  onDelete={onDeleteItem}
                  onAddToShopping={onAddLowStockToShopping}
                  inShoppingList={shoppingList.some(
                    (s) => normalizeName(s.name) === normalizeName(item.name)
                  )}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
