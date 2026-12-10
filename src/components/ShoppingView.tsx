import React, { useState } from 'react';
import { Check, Copy, Home, MapPin, Minus, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { findCompartmentNames } from '../state/inventoryHelpers';
import { Location, ShoppingItem } from '../types/inventory';

interface ShoppingViewProps {
  shoppingList: ShoppingItem[];
  locations: Location[];
  onAddManual: (name: string) => void;
  onAdjustShoppingQty: (shoppingId: string, delta: number) => void;
  onRestockItem: (item: ShoppingItem) => void;
  onPlaceManualItem: (item: ShoppingItem) => void;
  onRemoveShoppingItem: (shoppingId: string) => void;
  onCopyList: () => void;
}

export const ShoppingView: React.FC<ShoppingViewProps> = ({
  shoppingList,
  locations,
  onAddManual,
  onAdjustShoppingQty,
  onRestockItem,
  onPlaceManualItem,
  onRemoveShoppingItem,
  onCopyList
}) => {
  const [manualName, setManualName] = useState('');

  const inventoryOriginItems = shoppingList.filter((item) => item.source === 'inventory');
  const manualItems = shoppingList.filter((item) => item.source === 'manual');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualName.trim();
    if (!cleaned) return;
    onAddManual(cleaned);
    setManualName('');
  };

  return (
    <div className="shopping-view">
      <header className="top-header">
        <div>
          <span className="eyebrow">
            {shoppingList.length} {shoppingList.length === 1 ? 'cosa da prendere' : 'cose da prendere'}
          </span>
          <h1 className="page-title">Da riprendere</h1>
        </div>
        {shoppingList.length > 0 && (
          <button type="button" className="pill-action" onClick={onCopyList}>
            <Copy size={15} />
            Copia lista
          </button>
        )}
      </header>

      <form className="quick-add-card" onSubmit={handleSubmit}>
        <input
          type="text"
          className="text-input text-input--compact"
          placeholder="Aggiungi qualcosa mai avuto in casa..."
          value={manualName}
          onChange={(e) => setManualName(e.target.value)}
        />
        <button
          type="submit"
          className="pill-action pill-action--primary"
          disabled={!manualName.trim()}
        >
          <Plus size={16} />
          Aggiungi
        </button>
      </form>

      {shoppingList.length === 0 ? (
        <div className="empty-state">
          <p>Non c&apos;è niente da ricomprare al momento.</p>
          <span className="empty-hint">
            Quando un prodotto in casa arriva a 0, finisce automaticamente qui ricordando il suo posto.
          </span>
        </div>
      ) : (
        <div className="shopping-sections">
          {inventoryOriginItems.length > 0 && (
            <section className="shopping-section">
              <h2 className="section-heading">Finiti dall&apos;inventario</h2>
              <div className="shopping-list">
                {inventoryOriginItems.map((item) => {
                  const liveNames = findCompartmentNames(
                    locations,
                    item.originLocationId,
                    item.originCompartmentId
                  );
                  const locName = liveNames.locationName ?? item.originLocationName;
                  const compName = liveNames.compartmentName ?? item.originCompartmentName;
                  const originMissing = !liveNames.locationName || !liveNames.compartmentName;

                  return (
                    <article key={item.id} className="shopping-card">
                      <div className="shopping-card-top">
                        <div className="shopping-card-info">
                          <h3 className="shopping-card-name">
                            {item.name}
                            {item.unit ? ` (${item.unit})` : ''}
                          </h3>
                          {locName && compName ? (
                            <span className="shopping-origin-pill">
                              <MapPin size={12} />
                              {originMissing ? 'Ex posto: ' : 'Torna in: '}
                              {locName} → {compName}
                            </span>
                          ) : (
                            <span className="shopping-origin-pill">Posizione da scegliere</span>
                          )}
                        </div>

                        <div className="stepper stepper--compact">
                          <button
                            type="button"
                            className="stepper-btn"
                            onClick={() => onAdjustShoppingQty(item.id, -1)}
                            disabled={item.quantityToBuy <= 1}
                            aria-label={`Riduci quantità da comprare per ${item.name}`}
                          >
                            <Minus size={16} />
                          </button>
                          <span className="stepper-qty">{item.quantityToBuy}</span>
                          <button
                            type="button"
                            className="stepper-btn stepper-btn--plus"
                            onClick={() => onAdjustShoppingQty(item.id, 1)}
                            aria-label={`Aumenta quantità da comprare per ${item.name}`}
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                      </div>

                      <div className="shopping-card-actions">
                        <button
                          type="button"
                          className="btn btn--primary btn--sm btn--grow"
                          onClick={() => onRestockItem(item)}
                        >
                          <RotateCcw size={15} />
                          Ricomprato · Rimetti a posto
                        </button>
                        <button
                          type="button"
                          className="mini-icon-btn mini-icon-btn--danger"
                          onClick={() => onRemoveShoppingItem(item.id)}
                          aria-label={`Rimuovi ${item.name} dalla lista`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {manualItems.length > 0 && (
            <section className="shopping-section">
              <h2 className="section-heading">Aggiunti a mano</h2>
              <div className="shopping-list">
                {manualItems.map((item) => (
                  <article key={item.id} className="shopping-card">
                    <div className="shopping-card-top">
                      <div className="shopping-card-info">
                        <h3 className="shopping-card-name">{item.name}</h3>
                        <span className="shopping-origin-pill shopping-origin-pill--muted">
                          Mai avuto in inventario
                        </span>
                      </div>

                      <div className="stepper stepper--compact">
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() => onAdjustShoppingQty(item.id, -1)}
                          disabled={item.quantityToBuy <= 1}
                          aria-label={`Riduci quantità per ${item.name}`}
                        >
                          <Minus size={16} />
                        </button>
                        <span className="stepper-qty">{item.quantityToBuy}</span>
                        <button
                          type="button"
                          className="stepper-btn stepper-btn--plus"
                          onClick={() => onAdjustShoppingQty(item.id, 1)}
                          aria-label={`Aumenta quantità per ${item.name}`}
                        >
                          <Plus size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="shopping-card-actions">
                      <button
                        type="button"
                        className="btn btn--secondary btn--sm btn--grow"
                        onClick={() => onRemoveShoppingItem(item.id)}
                      >
                        <Check size={15} />
                        Preso
                      </button>
                      <button
                        type="button"
                        className="btn btn--primary btn--sm btn--grow"
                        onClick={() => onPlaceManualItem(item)}
                      >
                        <Home size={15} />
                        Metti in casa
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
