import React from 'react';
import { Compartment, FurnitureKind, InventoryItem } from '../types/inventory';

interface FurnitureCardIllustrationProps {
  kind: FurnitureKind;
  color: string;
  compartments: Compartment[];
}

/**
 * Compact parametric SVG preview of a furniture piece, adapting the
 * drawn shelves/drawers to the user's actual compartments.
 */
export const FurnitureCardIllustration: React.FC<FurnitureCardIllustrationProps> = ({
  kind,
  color,
  compartments
}) => {
  const count = Math.min(Math.max(compartments.length, 1), 6);
  const innerTop = kind === 'fridge' ? 28 : kind === 'bathroom' ? 30 : 22;
  const innerBottom = 118;
  const innerHeight = innerBottom - innerTop;
  const step = innerHeight / count;

  return (
    <svg
      viewBox="0 0 120 132"
      className="furniture-card-svg"
      aria-hidden="true"
    >
      {/* Subtle floor shadow */}
      <ellipse cx="60" cy="126" rx="40" ry="4" fill="#1F2937" opacity="0.1" />

      {/* Open side doors for cabinet & bathroom */}
      {(kind === 'cabinet' || kind === 'bathroom') && (
        <>
          <path
            d="M22 18 L8 24 L8 118 L22 118 Z"
            fill={color}
            opacity="0.72"
            stroke="#1F2937"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M98 18 L112 24 L112 118 L98 118 Z"
            fill={color}
            opacity="0.72"
            stroke="#1F2937"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="13" y1="62" x2="13" y2="74" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="107" y1="62" x2="107" y2="74" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {/* Main furniture body */}
      <rect
        x="22"
        y="14"
        width="76"
        height="108"
        rx={kind === 'fridge' || kind === 'freezer' ? 12 : 6}
        fill={kind === 'pantry' ? '#F3E5D3' : kind === 'fridge' || kind === 'freezer' ? '#EEF7FA' : '#F8F5F0'}
        stroke={color}
        strokeWidth="3.5"
      />

      {/* Top accent bar / header */}
      {kind === 'fridge' && (
        <>
          <rect x="24" y="16" width="72" height="10" rx="6" fill={color} opacity="0.2" />
          <circle cx="88" cy="21" r="2.5" fill={color} />
        </>
      )}

      {kind === 'freezer' && (
        <g stroke={color} strokeWidth="1.8" strokeLinecap="round" opacity="0.8">
          <line x1="84" y1="22" x2="92" y2="22" />
          <line x1="88" y1="18" x2="88" y2="26" />
          <line x1="85" y1="19" x2="91" y2="25" />
          <line x1="91" y1="19" x2="85" y2="25" />
        </g>
      )}

      {kind === 'bathroom' && (
        <rect x="30" y="18" width="60" height="8" rx="3" fill="#CFE7E5" />
      )}

      {/* Compartments: shelves or drawers */}
      {Array.from({ length: count }).map((_, idx) => {
        const y = innerTop + idx * step;
        const isDrawer =
          kind === 'drawers' ||
          kind === 'freezer' ||
          (kind === 'fridge' && idx === count - 1 && count >= 3);

        if (isDrawer) {
          return (
            <g key={idx}>
              <rect
                x="28"
                y={y + 3}
                width="64"
                height={Math.max(10, step - 6)}
                rx="4"
                fill={kind === 'freezer' ? '#D9EDF7' : color}
                fillOpacity={kind === 'freezer' ? 0.9 : 0.22}
                stroke={color}
                strokeWidth="1.6"
              />
              <rect
                x="50"
                y={y + Math.max(6, (step - 4) / 2)}
                width="20"
                height="3.2"
                rx="1.6"
                fill={color}
              />
            </g>
          );
        }

        return (
          <g key={idx}>
            {/* Decorative mini items on shelf */}
            <rect
              x="31"
              y={y + step - 12}
              width="9"
              height="9"
              rx="2"
              fill={color}
              opacity="0.35"
            />
            <rect
              x="43"
              y={y + step - 15}
              width="7"
              height="12"
              rx="2"
              fill="#E07A5F"
              opacity="0.45"
            />
            <circle cx="60" cy={y + step - 8} r="4.5" fill="#81B29A" opacity="0.5" />
            {/* Shelf line */}
            {idx < count - 1 && (
              <line
                x1="25"
                y1={y + step}
                x2="95"
                y2={y + step}
                stroke={color}
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}

      {/* Box grip handles */}
      {kind === 'box' && (
        <>
          <rect x="26" y="48" width="4" height="18" rx="2" fill={color} />
          <rect x="90" y="48" width="4" height="18" rx="2" fill={color} />
        </>
      )}
    </svg>
  );
};

interface FurnitureInteractiveViewProps {
  kind: FurnitureKind;
  color: string;
  compartments: Compartment[];
  items: InventoryItem[];
  selectedCompartmentId: string | null;
  onSelectCompartment: (compartmentId: string) => void;
}

/**
 * Interactive exploded furniture view for the Location detail screen.
 * Each shelf or drawer can be tapped directly with the thumb.
 */
export const FurnitureInteractiveView: React.FC<FurnitureInteractiveViewProps> = ({
  kind,
  color,
  compartments,
  items,
  selectedCompartmentId,
  onSelectCompartment
}) => {
  const sorted = [...compartments].sort((a, b) => a.order - b.order);
  const hasDoors = kind === 'cabinet' || kind === 'bathroom';

  return (
    <div
      className={`furniture-stage furniture-stage--${kind}`}
      style={{ '--loc-color': color } as React.CSSProperties}
    >
      {hasDoors && (
        <div className="furniture-door furniture-door--left" aria-hidden="true">
          <span className="furniture-door-handle" />
        </div>
      )}

      <div className="furniture-frame">
        <div className="furniture-top-bar" aria-hidden="true">
          {kind === 'fridge' && <span className="furniture-badge">Freddo +4°C</span>}
          {kind === 'freezer' && <span className="furniture-badge">Gelo -18°C</span>}
          {kind === 'bathroom' && <span className="furniture-mirror-strip" />}
        </div>

        <div className="furniture-compartments">
          {sorted.map((comp, index) => {
            const isSelected = comp.id === selectedCompartmentId;
            const slotItems = items.filter((item) => item.compartmentId === comp.id);
            const totalUnits = slotItems.reduce((sum, item) => sum + item.quantity, 0);
            const looksLikeDrawer =
              kind === 'drawers' ||
              kind === 'freezer' ||
              comp.name.toLowerCase().includes('cassetto') ||
              (kind === 'fridge' && index === sorted.length - 1 && sorted.length >= 3);

            const countLabel =
              slotItems.length === 0
                ? '0 prodotti'
                : totalUnits > slotItems.length
                  ? `${slotItems.length} ${slotItems.length === 1 ? 'prodotto' : 'prodotti'} · ${totalUnits} pz`
                  : `${slotItems.length} ${slotItems.length === 1 ? 'prodotto' : 'prodotti'}`;

            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => onSelectCompartment(comp.id)}
                className={[
                  'compartment-slot',
                  looksLikeDrawer ? 'compartment-slot--drawer' : 'compartment-slot--shelf',
                  isSelected ? 'compartment-slot--selected' : ''
                ].join(' ')}
              >
                <div className="compartment-slot-header">
                  <span className="compartment-slot-name">{comp.name}</span>
                  <span
                    className={`compartment-slot-pill ${
                      slotItems.length > 0 ? 'compartment-slot-pill--filled' : ''
                    }`}
                  >
                    {countLabel}
                  </span>
                </div>
                {slotItems.length > 0 && (
                  <div className="compartment-preview-chips">
                    {slotItems.slice(0, 3).map((item) => (
                      <span key={item.id} className="compartment-mini-chip">
                        {item.name} ×{item.quantity}
                      </span>
                    ))}
                    {slotItems.length > 3 && (
                      <span className="compartment-mini-chip compartment-mini-chip--more">
                        +{slotItems.length - 3}
                      </span>
                    )}
                  </div>
                )}
                {looksLikeDrawer ? (
                  <div className="drawer-handle" aria-hidden="true" />
                ) : (
                  <div className="shelf-plank" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {hasDoors && (
        <div className="furniture-door furniture-door--right" aria-hidden="true">
          <span className="furniture-door-handle" />
        </div>
      )}
    </div>
  );
};
