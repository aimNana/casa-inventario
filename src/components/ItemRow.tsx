import React from 'react';
import {
  ArrowRightLeft,
  Bell,
  Clock,
  MapPin,
  Minus,
  Pencil,
  Plus,
  ShoppingBasket,
  Trash2
} from 'lucide-react';
import {
  getExpiryStatus,
  getQuantityStep,
  isLowStock
} from '../state/inventoryHelpers';
import { InventoryItem } from '../types/inventory';

interface ItemRowProps {
  item: InventoryItem;
  locationLabel?: string;
  onAdjust: (itemId: string, delta: number) => void;
  onEdit: (item: InventoryItem) => void;
  onMove?: (item: InventoryItem) => void;
  onDelete: (itemId: string) => void;
  onOpenLocation?: () => void;
  onAddToShopping?: (item: InventoryItem) => void;
  inShoppingList?: boolean;
}

export const ItemRow: React.FC<ItemRowProps> = ({
  item,
  locationLabel,
  onAdjust,
  onEdit,
  onMove,
  onDelete,
  onOpenLocation,
  onAddToShopping,
  inShoppingList
}) => {
  const step = getQuantityStep(item.unit);
  const isLastOne = item.quantity <= step;
  const expiry = getExpiryStatus(item.expiryDate);
  const lowStock = isLowStock(item);

  return (
    <div className="item-row">
      {item.photoDataUrl && (
        <button
          type="button"
          className="item-thumb-btn"
          onClick={() => onEdit(item)}
          aria-label={`Vedi o modifica ${item.name}`}
        >
          <img src={item.photoDataUrl} alt={item.name} className="item-row-thumb" />
        </button>
      )}

      <div className="item-row-main">
        <button
          type="button"
          className="item-row-title-btn"
          onClick={() => onEdit(item)}
        >
          <span className="item-row-name">{item.name}</span>
          <Pencil size={13} className="item-row-edit-icon" />
        </button>

        <div className="item-row-meta">
          {locationLabel && (
            <button
              type="button"
              className="item-row-path"
              onClick={onOpenLocation}
              disabled={!onOpenLocation}
            >
              <MapPin size={12} />
              <span>{locationLabel}</span>
            </button>
          )}

          {expiry && (
            <span className={`expiry-pill expiry-pill--${expiry.level}`}>
              <Clock size={11} />
              {expiry.label}
            </span>
          )}

          {lowStock && (
            <span className="low-stock-pill">
              <Bell size={10} />
              Scorta bassa
            </span>
          )}

          {lowStock && onAddToShopping && !inShoppingList && (
            <button
              type="button"
              className="low-stock-add-btn"
              onClick={() => onAddToShopping(item)}
            >
              <ShoppingBasket size={11} />
              + Spesa
            </button>
          )}
        </div>
      </div>

      <div className="item-row-controls">
        <div className="stepper">
          <button
            type="button"
            className={`stepper-btn ${isLastOne ? 'stepper-btn--finish' : ''}`}
            onClick={() => onAdjust(item.id, -step)}
            aria-label={
              isLastOne
                ? `Segna ${item.name} come finito`
                : `Diminuisci ${item.name} di ${step}`
            }
            title={
              isLastOne
                ? 'Ultimo pezzo: passa in Da riprendere'
                : `Rimuovi ${step}`
            }
          >
            <Minus size={17} />
          </button>

          <div className="stepper-value">
            <span className="stepper-qty">{item.quantity}</span>
            {item.unit && <span className="stepper-unit">{item.unit}</span>}
          </div>

          <button
            type="button"
            className="stepper-btn stepper-btn--plus"
            onClick={() => onAdjust(item.id, step)}
            aria-label={`Aumenta ${item.name} di ${step}`}
            title={`Aggiungi ${step}`}
          >
            <Plus size={17} />
          </button>
        </div>

        {onMove && (
          <button
            type="button"
            className="item-move-btn"
            onClick={() => onMove(item)}
            aria-label={`Sposta ${item.name}`}
            title="Sposta in un altro luogo o ripiano"
          >
            <ArrowRightLeft size={14} />
          </button>
        )}

        <button
          type="button"
          className="item-delete-btn"
          onClick={() => onDelete(item.id)}
          aria-label={`Elimina ${item.name}`}
          title="Elimina prodotto"
        >
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
};
