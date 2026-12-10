import React, { useState } from 'react';
import {
  Check,
  Copy,
  Home,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  ShoppingCart,
  Trash2
} from 'lucide-react';
import { findCompartmentNames } from '../state/inventoryHelpers';
import { getFurnitureMeta, Location, ShoppingItem } from '../types/inventory';

interface ShoppingViewProps {
  shoppingList: ShoppingItem[];
  locations: Location[];
  onAddManual: (name: string) => void;
  onAdjustShoppingQty: (shoppingId: string, delta: number) => void;
  onToggleInCart: (shoppingId: string) => void;
  onFinishCartCheckout: () => void;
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
  onToggleInCart,
  onFinishCartCheckout,
  onRestockItem,
  onPlaceManualItem,
  onRemoveShoppingItem,
  onCopyList
}) => {
  const [manualName, setManualName] = useState('');

  const toBuyItems = shoppingList.filter((item) => !item.inCart);
  const inCartItems = shoppingList.filter((item) => Boolean(item.inCart));
  const toBuyInventory = toBuyItems.filter((item) => item.source === 'inventory');
  const toBuyManual = toBuyItems.filter((item) => item.source === 'manual');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualName.trim();
    if (!cleaned) return;
    onAddManual(cleaned);
    setManualName('');
  };

  const renderShoppingCard = (item: ShoppingItem, checked: boolean) => {
    const liveNames = findCompartmentNames(
      locations,
      item.originLocationId,
      item.originCompartmentId
    );
    const originLoc = locations.find((l) => l.id === item.originLocationId);
    const originMeta = originLoc ? getFurnitureMeta(originLoc.kind) : null;
    const locName = liveNames.locationName ?? item.originLocationName;
    const compName = liveNames.compartmentName ?? item.originCompartmentName;
    const originMissing = !liveNames.locationName || !liveNames.compartmentName;

    return (
      <article
        key={item.id}
        className={`shopping-card ${checked ? 'shopping-card--checked' : ''}`}
        style={
          originMeta
            ? ({
                '--origin-bg-light': originMeta.slotBgLight,
                '--origin-color-light': originMeta.defaultColor,
                '--origin-border-light': originMeta.borderLight,
                '--origin-bg-dark': originMeta.slotBgDark,
                '--origin-color-dark': originMeta.borderDark,
                '--origin-border-dark': originMeta.borderDark
              } as React.CSSProperties)
            : undefined
        }
      >
        <div className="shopping-card-top">
          <button
            type="button"
            className={`cart-check-btn ${checked ? 'cart-check-btn--checked' : ''}`}
            onClick={() => onToggleInCart(item.id)}
            aria-label={
              checked
                ? `Togli ${item.name} dal carrello`
                : `Segna ${item.name} nel carrello`
            }
          >
            {checked && <Check size={15} strokeWidth={3} />}
          </button>

          <div className="shopping-card-info">
            <h3 className={`shopping-card-name ${checked ? 'shopping-card-name--done' : ''}`}>
              {item.name}
              {item.unit ? ` (${item.unit})` : ''}
            </h3>

            {item.source === 'inventory' ? (
              locName && compName ? (
                <span className="shopping-origin-pill">
                  <MapPin size={12} />
                  {originMissing ? 'Ex posto: ' : ''}
                  {locName} · {compName}
                </span>
              ) : (
                <span className="shopping-origin-pill">Posizione da scegliere</span>
              )
            ) : (
              <span className="shopping-origin-pill shopping-origin-pill--muted">
                Aggiunto a mano
              </span>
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
          {item.source === 'inventory' ? (
            <button
              type="button"
              className="btn btn--primary btn--sm btn--grow"
              onClick={() => onRestockItem(item)}
            >
              <RotateCcw size={15} />
              {locName && !originMissing ? `Rimetti in ${locName}` : 'Rimetti a posto'}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--secondary btn--sm btn--grow"
              onClick={() => onPlaceManualItem(item)}
            >
              <Home size={15} />
              Salva in casa
            </button>
          )}

          <button
            type="button"
            className="mini-icon-btn mini-icon-btn--danger"
            onClick={() => onRemoveShoppingItem(item.id)}
            aria-label={`Rimuovi ${item.name} dalla lista`}
            title="Elimina dalla lista"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="shopping-view">
      <header className="top-header">
        <div>
          <span className="eyebrow">
            {toBuyItems.length} da prendere
            {inCartItems.length > 0 ? ` · ${inCartItems.length} nel carrello` : ''}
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
          placeholder="Aggiungi alla spesa (es. Pane, Birra)..."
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
            Quando un prodotto in casa arriva a 0, finisce qui ricordando il suo ripiano.
          </span>
        </div>
      ) : (
        <div className="shopping-sections">
          {toBuyInventory.length > 0 && (
            <section className="shopping-section">
              <h2 className="section-heading">
                Finiti in casa · tornano al loro posto ({toBuyInventory.length})
              </h2>
              <div className="shopping-list">
                {toBuyInventory.map((item) => renderShoppingCard(item, false))}
              </div>
            </section>
          )}

          {toBuyManual.length > 0 && (
            <section className="shopping-section">
              <h2 className="section-heading">
                Aggiunti al volo ({toBuyManual.length})
              </h2>
              <div className="shopping-list">
                {toBuyManual.map((item) => renderShoppingCard(item, false))}
              </div>
            </section>
          )}

          {inCartItems.length > 0 && (
            <section className="shopping-section shopping-cart-section">
              <div className="shopping-cart-header">
                <h2 className="section-heading">
                  <ShoppingCart size={14} /> Nel carrello ({inCartItems.length})
                </h2>
              </div>

              <button
                type="button"
                className="btn btn--primary btn--gradient shopping-checkout-btn"
                onClick={onFinishCartCheckout}
              >
                <Check size={18} />
                Concludi spesa · Rimetti in casa ({inCartItems.length})
              </button>

              <div className="shopping-list">
                {inCartItems.map((item) => renderShoppingCard(item, true))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
