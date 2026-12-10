import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Cloud,
  CloudOff,
  Plus,
  RefreshCw,
  SlidersHorizontal
} from 'lucide-react';
import { SyncStatus } from '../services/firestoreSync';
import { getExpiryStatus } from '../state/inventoryHelpers';
import { getFurnitureMeta, InventoryItem, Location } from '../types/inventory';
import { FurnitureCardIllustration } from './FurnitureIllustration';

interface HomeViewProps {
  locations: Location[];
  items: InventoryItem[];
  syncBadge?: {
    mode: 'cloud' | 'local';
    status: SyncStatus;
  };
  onSelectLocation: (locationId: string, compartmentId?: string) => void;
  onAddLocation: () => void;
  onEditLocation: (location: Location) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  locations,
  items,
  syncBadge,
  onSelectLocation,
  onAddLocation,
  onEditLocation
}) => {
  const totalCount = items.length;

  const expiringItems = useMemo(() => {
    return items
      .map((item) => ({
        item,
        expiry: getExpiryStatus(item.expiryDate)
      }))
      .filter(
        (entry): entry is { item: InventoryItem; expiry: NonNullable<ReturnType<typeof getExpiryStatus>> } =>
          entry.expiry !== null && (entry.expiry.level === 'expired' || entry.expiry.level === 'soon')
      )
      .sort((a, b) => a.expiry.daysLeft - b.expiry.daysLeft);
  }, [items]);

  return (
    <div className="home-view">
      <header className="top-header">
        <div>
          <div className="eyebrow-row">
            <span className="eyebrow">
              {totalCount} {totalCount === 1 ? 'prodotto in casa' : 'prodotti in casa'}
            </span>
            {syncBadge && (
              <span
                className={`sync-pill sync-pill--${
                  syncBadge.mode === 'local' ? 'offline' : syncBadge.status
                }`}
              >
                {syncBadge.mode === 'local' ? (
                  <>
                    <CloudOff size={11} /> Solo locale
                  </>
                ) : syncBadge.status === 'pending' ? (
                  <>
                    <RefreshCw size={11} className="spin-icon" /> In invio...
                  </>
                ) : syncBadge.status === 'offline' ? (
                  <>
                    <CloudOff size={11} /> Offline
                  </>
                ) : (
                  <>
                    <Cloud size={11} /> Sincronizzato
                  </>
                )}
              </span>
            )}
          </div>
          <h1 className="page-title">I tuoi luoghi</h1>
        </div>
        <button type="button" className="pill-action pill-action--primary" onClick={onAddLocation}>
          <Plus size={18} />
          Nuovo
        </button>
      </header>

      {expiringItems.length > 0 && (
        <section className="expiry-banner" aria-label="Prodotti in scadenza">
          <div className="expiry-banner-head">
            <AlertTriangle size={16} />
            <strong>
              {expiringItems.length}{' '}
              {expiringItems.length === 1 ? 'prodotto in scadenza' : 'prodotti in scadenza'}
            </strong>
          </div>
          <div className="expiry-banner-chips">
            {expiringItems.slice(0, 5).map(({ item, expiry }) => (
              <button
                key={item.id}
                type="button"
                className={`expiry-banner-chip expiry-banner-chip--${expiry.level}`}
                onClick={() => onSelectLocation(item.locationId, item.compartmentId)}
              >
                <span>{item.name}</span>
                <strong>{expiry.label}</strong>
              </button>
            ))}
          </div>
        </section>
      )}

      {locations.length === 0 ? (
        <div className="empty-state">
          <p>Non hai ancora creato nessun luogo in casa.</p>
          <button type="button" className="btn btn--primary" onClick={onAddLocation}>
            Crea il primo luogo
          </button>
        </div>
      ) : (
        <div className="locations-grid">
          {locations.map((loc) => {
            const meta = getFurnitureMeta(loc.kind);
            const locItemCount = items.filter((item) => item.locationId === loc.id).length;
            const compWord =
              loc.compartments.length === 1
                ? meta.compartmentTerm.toLowerCase()
                : meta.compartmentTerm === 'Cassetto'
                  ? 'cassetti'
                  : meta.compartmentTerm === 'Scomparto'
                    ? 'scomparti'
                    : 'ripiani';

            return (
              <article key={loc.id} className="location-card">
                <button
                  type="button"
                  className="location-card-main"
                  onClick={() => onSelectLocation(loc.id)}
                >
                  <div className="location-illustration-box">
                    <FurnitureCardIllustration
                      kind={loc.kind}
                      color={loc.color}
                      compartments={loc.compartments}
                    />
                  </div>
                  <div className="location-card-info">
                    <span className="location-card-kind">{meta.label}</span>
                    <h2 className="location-card-name">{loc.name}</h2>
                    <span className="location-card-count">
                      {loc.compartments.length} {compWord} · {locItemCount}{' '}
                      {locItemCount === 1 ? 'articolo' : 'articoli'}
                    </span>
                  </div>
                </button>
                <button
                  type="button"
                  className="location-card-edit"
                  onClick={() => onEditLocation(loc)}
                  aria-label={`Modifica ${loc.name}`}
                >
                  <SlidersHorizontal size={16} />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
