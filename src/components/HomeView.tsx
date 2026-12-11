import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  Cloud,
  CloudOff,
  Download,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  ShoppingBasket,
  SlidersHorizontal,
  Smartphone,
  X
} from 'lucide-react';
import { SyncStatus } from '../services/firestoreSync';
import {
  getExpiryStatus,
  isLowStock,
  normalizeName
} from '../state/inventoryHelpers';
import {
  getFurnitureMeta,
  InventoryItem,
  Location,
  ShoppingItem
} from '../types/inventory';
import { FurnitureCardIllustration } from './FurnitureIllustration';

interface HomeViewProps {
  householdLabel: string;
  locations: Location[];
  items: InventoryItem[];
  shoppingList: ShoppingItem[];
  syncBadge?: {
    mode: 'cloud' | 'local';
    status: SyncStatus;
  };
  onSelectLocation: (locationId: string, compartmentId?: string) => void;
  onAddLocation: () => void;
  onEditLocation: (location: Location) => void;
  onOpenScanner: () => void;
  onOpenShopping: () => void;
  onRestockItem: (item: ShoppingItem) => void;
  onAddLowStockToShopping: (item: InventoryItem) => void;
  onOpenMinStockManager: () => void;
  installBanner?: 'prompt' | 'ios' | 'hidden';
  onInstallPwa?: () => void;
  onDismissInstallBanner?: () => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  householdLabel,
  locations,
  items,
  shoppingList,
  syncBadge,
  onSelectLocation,
  onAddLocation,
  onEditLocation,
  onOpenScanner,
  onOpenShopping,
  onRestockItem,
  onAddLowStockToShopping,
  onOpenMinStockManager,
  installBanner = 'hidden',
  onInstallPwa,
  onDismissInstallBanner
}) => {
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const totalCount = items.length;

  const expiringItems = useMemo(() => {
    return items
      .map((item) => ({
        item,
        expiry: getExpiryStatus(item.expiryDate)
      }))
      .filter(
        (
          entry
        ): entry is {
          item: InventoryItem;
          expiry: NonNullable<ReturnType<typeof getExpiryStatus>>;
        } =>
          entry.expiry !== null &&
          (entry.expiry.level === 'expired' || entry.expiry.level === 'soon')
      )
      .sort((a, b) => a.expiry.daysLeft - b.expiry.daysLeft);
  }, [items]);

  const lowStockItems = useMemo(() => {
    return items
      .filter((item) => isLowStock(item))
      .sort((a, b) => a.name.localeCompare(b.name, 'it'));
  }, [items]);

  return (
    <div className="home-view">
      {installBanner !== 'hidden' && (
        <div className="install-banner" role="region" aria-label="Installa applicazione">
          <div className="install-banner-main">
            <div className="install-banner-text">
              <Smartphone size={15} className="install-banner-icon" />
              <span>
                {installBanner === 'ios'
                  ? 'Aggiungi Casamia alla Home'
                  : 'Installa Casamia sulla Home'}
              </span>
            </div>
            <div className="install-banner-actions">
              {installBanner === 'prompt' && onInstallPwa ? (
                <button
                  type="button"
                  className="install-banner-cta"
                  onClick={onInstallPwa}
                >
                  <Download size={12} />
                  Installa
                </button>
              ) : (
                <button
                  type="button"
                  className="install-banner-cta"
                  onClick={() => setIosGuideOpen((v) => !v)}
                >
                  {iosGuideOpen ? 'Chiudi' : 'Come fare'}
                </button>
              )}
              {onDismissInstallBanner && (
                <button
                  type="button"
                  className="install-banner-close"
                  onClick={onDismissInstallBanner}
                  aria-label="Nascondi suggerimento installazione"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
          {installBanner === 'ios' && iosGuideOpen && (
            <p className="install-banner-ios-tip">
              Tocca <strong>Condividi</strong> nella barra del browser e scegli{' '}
              <strong>Aggiungi alla schermata Home</strong>.
            </p>
          )}
        </div>
      )}

      <header className="home-hero-bar">
        <div className="home-hero-top">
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
            <h1 className="page-title">{householdLabel}</h1>
          </div>

          <button type="button" className="pill-action" onClick={onAddLocation}>
            <Plus size={16} />
            Luogo
          </button>
        </div>

        <button
          type="button"
          className="home-hero-cta"
          onClick={onOpenScanner}
        >
          <QrCode size={19} />
          <span>Scansiona o aggiungi prodotto</span>
          <Plus size={18} />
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

      {lowStockItems.length > 0 && (
        <section className="low-stock-banner" aria-label="Prodotti sotto scorta minima">
          <div className="low-stock-banner-head">
            <div className="low-stock-banner-title">
              <Bell size={16} />
              <strong>
                {lowStockItems.length}{' '}
                {lowStockItems.length === 1
                  ? 'prodotto sotto scorta'
                  : 'prodotti sotto scorta'}
              </strong>
            </div>
            <button
              type="button"
              className="text-link-btn low-stock-manage-link"
              onClick={onOpenMinStockManager}
            >
              Gestisci
            </button>
          </div>
          <div className="low-stock-banner-list">
            {lowStockItems.slice(0, 5).map((item) => {
              const inList = shoppingList.some(
                (s) => normalizeName(s.name) === normalizeName(item.name)
              );
              return (
                <div key={item.id} className="low-stock-banner-row">
                  <button
                    type="button"
                    className="low-stock-item-btn"
                    onClick={() => onSelectLocation(item.locationId, item.compartmentId)}
                  >
                    <strong>{item.name}</strong>
                    <span>
                      Rimasti {item.quantity}
                      {item.unit ? ` ${item.unit}` : ''}
                    </span>
                  </button>
                  {inList ? (
                    <span className="low-stock-in-list">
                      <Check size={12} /> In spesa
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="pill-action pill-action--primary low-stock-shop-btn"
                      onClick={() => onAddLowStockToShopping(item)}
                    >
                      <Plus size={13} /> Spesa
                    </button>
                  )}
                </div>
              );
            })}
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
              <article
                key={loc.id}
                className="location-card"
                style={
                  {
                    '--card-border-light': meta.borderLight,
                    '--card-border-dark': meta.borderDark,
                    '--slot-bg-light': meta.slotBgLight,
                    '--slot-bg-dark': meta.slotBgDark
                  } as React.CSSProperties
                }
              >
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

      {/* Lower section: quick "Da riprendere" preview */}
      <section className="home-shopping-preview">
        <div className="home-shopping-head">
          <div className="home-shopping-title-wrap">
            <ShoppingBasket size={18} />
            <h2>Da riprendere</h2>
            {shoppingList.length > 0 && (
              <span className="home-shopping-count">{shoppingList.length}</span>
            )}
          </div>
          <button type="button" className="text-link-btn" onClick={onOpenShopping}>
            Vedi tutto <ArrowRight size={14} />
          </button>
        </div>

        {shoppingList.length === 0 ? (
          <p className="home-shopping-empty">
            Tutto rifornito in casa! Quando qualcosa finisce comparirà qui.
          </p>
        ) : (
          <div className="home-shopping-list">
            {shoppingList.slice(0, 3).map((entry) => (
              <div key={entry.id} className="home-shopping-row">
                <div className="home-shopping-row-info">
                  <strong>
                    {entry.name}
                    {entry.quantityToBuy > 1 ? ` ×${entry.quantityToBuy}` : ''}
                  </strong>
                  <span>
                    {entry.originLocationName && entry.originCompartmentName
                      ? `${entry.originLocationName} → ${entry.originCompartmentName}`
                      : 'Aggiunto a mano'}
                  </span>
                </div>
                {entry.source === 'inventory' && (
                  <button
                    type="button"
                    className="pill-action pill-action--primary"
                    onClick={() => onRestockItem(entry)}
                  >
                    <RotateCcw size={14} />
                    Preso
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
