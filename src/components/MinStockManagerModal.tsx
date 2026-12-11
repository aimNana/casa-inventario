import React, { useMemo, useState } from 'react';
import { Bell, Search, X } from 'lucide-react';
import {
  findCompartmentNames,
  getQuantityStep,
  isLowStock,
  normalizeName
} from '../state/inventoryHelpers';
import { InventoryItem, Location } from '../types/inventory';

interface MinStockManagerModalProps {
  items: InventoryItem[];
  locations: Location[];
  onSetMinQuantity: (itemId: string, minQuantity: number | undefined) => void;
  onClose: () => void;
}

export const MinStockManagerModal: React.FC<MinStockManagerModalProps> = ({
  items,
  locations,
  onSetMinQuantity,
  onClose
}) => {
  const [query, setQuery] = useState('');
  const [onlyConfigured, setOnlyConfigured] = useState(false);

  const normalizedQuery = normalizeName(query);

  const sortedItems = useMemo(() => {
    const filtered = items.filter((item) => {
      if (onlyConfigured && !(typeof item.minQuantity === 'number' && item.minQuantity > 0)) {
        return false;
      }
      if (normalizedQuery && !normalizeName(item.name).includes(normalizedQuery)) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const aActive = typeof a.minQuantity === 'number' && a.minQuantity > 0 ? 1 : 0;
      const bActive = typeof b.minQuantity === 'number' && b.minQuantity > 0 ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;
      return a.name.localeCompare(b.name, 'it');
    });
  }, [items, normalizedQuery, onlyConfigured]);

  const activeCount = items.filter(
    (item) => typeof item.minQuantity === 'number' && item.minQuantity > 0
  ).length;

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Gestisci scorte minime"
    >
      <div className="sheet-panel sheet-panel--tall">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <div>
            <h2>Scorte minime (avvisi)</h2>
            <p className="sheet-subtitle">
              {activeCount === 0
                ? 'Scegli i prodotti su cui ricevere avviso quando scendono sotto la soglia.'
                : `${activeCount} ${activeCount === 1 ? 'prodotto monitorato' : 'prodotti monitorati'} · Avviso in Casa senza aggiunta automatica.`}
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Chiudi">
            <X size={20} />
          </button>
        </div>

        <div className="min-stock-toolbar">
          <div className="search-box-wrap search-box-wrap--compact">
            <Search size={16} className="search-box-icon" />
            <input
              type="search"
              className="search-box-input"
              placeholder="Filtra prodotto..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                type="button"
                className="search-clear-btn"
                onClick={() => setQuery('')}
                aria-label="Svuota filtro"
              >
                <X size={14} />
              </button>
            )}
          </div>

          <button
            type="button"
            className={`kind-chip kind-chip--sub ${
              onlyConfigured ? 'kind-chip--active' : ''
            }`}
            onClick={() => setOnlyConfigured((v) => !v)}
          >
            <Bell size={13} />
            Solo attivi ({activeCount})
          </button>
        </div>

        <div className="min-stock-list">
          {sortedItems.length === 0 ? (
            <div className="empty-state">
              <p>
                {onlyConfigured
                  ? 'Nessun prodotto ha ancora una scorta minima impostata.'
                  : 'Nessun prodotto trovato.'}
              </p>
            </div>
          ) : (
            sortedItems.map((item) => {
              const { locationName, compartmentName } = findCompartmentNames(
                locations,
                item.locationId,
                item.compartmentId
              );
              const step = getQuantityStep(item.unit);
              const presets = step < 1 ? [0.5, 1, 2] : [1, 2, 3];
              const low = isLowStock(item);

              return (
                <div key={item.id} className="min-stock-row">
                  <div className="min-stock-row-info">
                    <div className="min-stock-row-title">
                      <strong>{item.name}</strong>
                      {low && <span className="low-stock-pill">Scorta bassa</span>}
                    </div>
                    <span className="min-stock-row-meta">
                      {locationName ?? 'Casa'}
                      {compartmentName ? ` · ${compartmentName}` : ''} · In casa:{' '}
                      <strong>
                        {item.quantity}
                        {item.unit ? ` ${item.unit}` : ''}
                      </strong>
                    </span>
                  </div>

                  <div className="min-stock-row-chips">
                    <button
                      type="button"
                      className={`kind-chip kind-chip--xs ${
                        !item.minQuantity ? 'kind-chip--active' : ''
                      }`}
                      onClick={() => onSetMinQuantity(item.id, undefined)}
                    >
                      Off
                    </button>
                    {presets.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className={`kind-chip kind-chip--xs ${
                          item.minQuantity === preset ? 'kind-chip--active' : ''
                        }`}
                        onClick={() => onSetMinQuantity(item.id, preset)}
                      >
                        ≤{preset}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="sheet-actions">
          <button type="button" className="btn btn--primary btn--grow" onClick={onClose}>
            Fatto
          </button>
        </div>
      </div>
    </div>
  );
};
