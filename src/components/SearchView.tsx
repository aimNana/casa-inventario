import React, { useMemo, useState } from 'react';
import { RotateCcw, Search, ShoppingBasket, X } from 'lucide-react';
import {
  findCompartmentNames,
  getExpiryStatus,
  isLowStock,
  normalizeName
} from '../state/inventoryHelpers';
import { InventoryItem, Location, ShoppingItem } from '../types/inventory';
import { ItemRow } from './ItemRow';

interface SearchViewProps {
  items: InventoryItem[];
  shoppingList: ShoppingItem[];
  locations: Location[];
  onAdjustItem: (itemId: string, delta: number) => void;
  onEditItem: (item: InventoryItem) => void;
  onMoveItem: (item: InventoryItem) => void;
  onDeleteItem: (itemId: string) => void;
  onJumpToLocation: (locationId: string, compartmentId: string) => void;
  onRestockItem: (item: ShoppingItem) => void;
  onAddLowStockToShopping: (item: InventoryItem) => void;
}

export const SearchView: React.FC<SearchViewProps> = ({
  items,
  shoppingList,
  locations,
  onAdjustItem,
  onEditItem,
  onMoveItem,
  onDeleteItem,
  onJumpToLocation,
  onRestockItem,
  onAddLowStockToShopping
}) => {
  const [query, setQuery] = useState('');
  const [filterScope, setFilterScope] = useState<string>('all');
  const normalizedQuery = normalizeName(query);

  const matchingInventory = useMemo(() => {
    const filtered = items.filter((item) => {
      if (normalizedQuery && !normalizeName(item.name).includes(normalizedQuery)) {
        return false;
      }
      if (filterScope === 'expiring') {
        const exp = getExpiryStatus(item.expiryDate);
        return exp !== null && (exp.level === 'expired' || exp.level === 'soon');
      }
      if (filterScope === 'low-stock') {
        return isLowStock(item);
      }
      if (filterScope !== 'all') {
        return item.locationId === filterScope;
      }
      return true;
    });

    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }, [items, normalizedQuery, filterScope]);

  const matchingShopping = useMemo(() => {
    if (!normalizedQuery || filterScope !== 'all') return [];
    return shoppingList.filter((item) =>
      normalizeName(item.name).includes(normalizedQuery)
    );
  }, [shoppingList, normalizedQuery, filterScope]);

  return (
    <div className="search-view">
      <header className="top-header">
        <div>
          <span className="eyebrow">Trova dove si trova</span>
          <h1 className="page-title">Ricerca veloce</h1>
        </div>
      </header>

      <div className="search-box-wrap">
        <Search size={18} className="search-box-icon" />
        <input
          type="search"
          className="search-box-input"
          placeholder="Cerca prodotto (es. latte, uova, pasta...)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        {query && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={() => setQuery('')}
            aria-label="Svuota ricerca"
          >
            <X size={16} />
          </button>
        )}
      </div>

      <div className="chip-scroll-row search-filter-row" aria-label="Filtri rapidi">
        <button
          type="button"
          className={`kind-chip kind-chip--sub ${filterScope === 'all' ? 'kind-chip--active' : ''}`}
          onClick={() => setFilterScope('all')}
        >
          Tutti
        </button>
        <button
          type="button"
          className={`kind-chip kind-chip--sub ${filterScope === 'expiring' ? 'kind-chip--active' : ''}`}
          onClick={() => setFilterScope('expiring')}
        >
          In scadenza
        </button>
        <button
          type="button"
          className={`kind-chip kind-chip--sub ${filterScope === 'low-stock' ? 'kind-chip--active' : ''}`}
          onClick={() => setFilterScope('low-stock')}
        >
          Scorta bassa
        </button>
        {locations.map((loc) => (
          <button
            key={loc.id}
            type="button"
            className={`kind-chip kind-chip--sub ${
              filterScope === loc.id ? 'kind-chip--active' : ''
            }`}
            onClick={() => setFilterScope(loc.id)}
          >
            {loc.name}
          </button>
        ))}
      </div>

      {matchingInventory.length === 0 && matchingShopping.length === 0 ? (
        <div className="empty-state">
          <p>
            {normalizedQuery
              ? `Nessun risultato per "${query.trim()}".`
              : filterScope === 'expiring'
                ? 'Nessun prodotto scaduto o in scadenza nei prossimi 4 giorni.'
                : filterScope === 'low-stock'
                  ? 'Nessun prodotto sotto scorta minima al momento.'
                  : 'Non ci sono ancora prodotti in questa vista.'}
          </p>
        </div>
      ) : (
        <div className="search-results">
          {matchingInventory.length > 0 && (
            <section className="search-section">
              <h2 className="section-heading">
                {normalizedQuery || filterScope !== 'all'
                  ? `In casa (${matchingInventory.length})`
                  : `Tutto l'inventario (${matchingInventory.length})`}
              </h2>
              <div className="item-list">
                {matchingInventory.map((item) => {
                  const { locationName, compartmentName } = findCompartmentNames(
                    locations,
                    item.locationId,
                    item.compartmentId
                  );
                  const pathLabel =
                    locationName && compartmentName
                      ? `${locationName} → ${compartmentName}`
                      : 'Posizione non trovata';

                  return (
                    <ItemRow
                      key={item.id}
                      item={item}
                      locationLabel={pathLabel}
                      onAdjust={onAdjustItem}
                      onEdit={onEditItem}
                      onMove={onMoveItem}
                      onDelete={onDeleteItem}
                      onOpenLocation={
                        locationName && compartmentName
                          ? () => onJumpToLocation(item.locationId, item.compartmentId)
                          : undefined
                      }
                      onAddToShopping={onAddLowStockToShopping}
                      inShoppingList={shoppingList.some(
                        (s) => normalizeName(s.name) === normalizeName(item.name)
                      )}
                    />
                  );
                })}
              </div>
            </section>
          )}

          {matchingShopping.length > 0 && (
            <section className="search-section">
              <h2 className="section-heading">In &quot;Da riprendere&quot;</h2>
              <div className="shopping-list">
                {matchingShopping.map((item) => (
                  <div key={item.id} className="search-shopping-hit">
                    <div className="search-shopping-info">
                      <ShoppingBasket size={16} />
                      <div>
                        <strong>{item.name}</strong>
                        <span>
                          {item.originLocationName && item.originCompartmentName
                            ? `Finito · era in ${item.originLocationName} → ${item.originCompartmentName}`
                            : 'Nella lista da riprendere'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="pill-action pill-action--primary"
                      onClick={() => onRestockItem(item)}
                    >
                      <RotateCcw size={14} />
                      Ricomprato
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
