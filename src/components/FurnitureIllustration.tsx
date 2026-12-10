import React from 'react';
import { Compartment, FurnitureKind, getFurnitureMeta, InventoryItem } from '../types/inventory';

interface FurnitureCardIllustrationProps {
  kind: FurnitureKind;
  color: string;
  compartments: Compartment[];
}

const PASTEL_ACCENTS: Record<
  FurnitureKind,
  { blob1: string; blob2: string; sparkle: string; secondaryStroke: string }
> = {
  fridge: { blob1: '#CBEAFE', blob2: '#E9D5FF', sparkle: '#60A5FA', secondaryStroke: '#8B5CF6' },
  freezer: { blob1: '#BAE6FD', blob2: '#CFFAFE', sparkle: '#0891B2', secondaryStroke: '#06B6D4' },
  pantry: { blob1: '#FED7AA', blob2: '#FBCFE8', sparkle: '#F97316', secondaryStroke: '#DB2777' },
  cabinet: { blob1: '#BBF7D0', blob2: '#FEF08A', sparkle: '#10B981', secondaryStroke: '#D97706' },
  bathroom: { blob1: '#CCFBF1', blob2: '#E9D5FF', sparkle: '#8B5CF6', secondaryStroke: '#14B8A6' },
  drawers: { blob1: '#FEF08A', blob2: '#FED7AA', sparkle: '#F59E0B', secondaryStroke: '#EA580C' },
  box: { blob1: '#FBCFE8', blob2: '#DDD6FE', sparkle: '#EC4899', secondaryStroke: '#8B5CF6' }
};

const SparkleStar: React.FC<{ x: number; y: number; color: string }> = ({ x, y, color }) => (
  <path
    d={`M${x} ${y - 6} L${x + 2} ${y - 2} L${x + 6} ${y} L${x + 2} ${y + 2} L${x} ${y + 6} L${x - 2} ${y + 2} L${x - 6} ${y} L${x - 2} ${y - 2} Z`}
    fill={color}
  />
);

/**
 * Pastel line-art SVG illustration for each furniture type, dynamically
 * reflecting the user's real compartments while keeping bright pastel blobs
 * in both light and dark modes.
 */
export const FurnitureCardIllustration: React.FC<FurnitureCardIllustrationProps> = ({
  kind,
  color,
  compartments
}) => {
  const meta = getFurnitureMeta(kind);
  const stroke = color || meta.defaultColor;
  const palette = PASTEL_ACCENTS[kind];
  const count = Math.min(Math.max(compartments.length, 1), 6);

  const bodyX = kind === 'box' ? 24 : 30;
  const bodyY = kind === 'box' ? 28 : 13;
  const bodyW = kind === 'box' ? 62 : 50;
  const bodyH = kind === 'box' ? 50 : 70;
  const innerTop = kind === 'bathroom' ? 35 : bodyY + 6;
  const innerBottom = bodyY + bodyH - 5;
  const step = (innerBottom - innerTop) / count;

  return (
    <svg
      viewBox="0 0 110 96"
      className="furniture-card-svg"
      aria-hidden="true"
    >
      {/* Bright soft pastel organic blobs */}
      <circle cx="56" cy="48" r="33" fill={palette.blob1} opacity="0.78" />
      <circle
        cx={kind === 'pantry' || kind === 'freezer' || kind === 'bathroom' ? 77 : 34}
        cy={kind === 'freezer' || kind === 'bathroom' ? 35 : 60}
        r="15"
        fill={palette.blob2}
        opacity="0.65"
      />

      {/* Sparkles or snowflake */}
      {kind === 'freezer' ? (
        <g stroke={palette.sparkle} strokeWidth="2" strokeLinecap="round">
          <line x1="87" y1="19" x2="87" y2="29" />
          <line x1="82" y1="24" x2="92" y2="24" />
          <line x1="83.5" y1="20.5" x2="90.5" y2="27.5" />
          <line x1="90.5" y1="20.5" x2="83.5" y2="27.5" />
        </g>
      ) : (
        <SparkleStar
          x={kind === 'pantry' || kind === 'cabinet' || kind === 'drawers' ? 87 : 21}
          y={kind === 'pantry' || kind === 'cabinet' || kind === 'drawers' ? 24 : 26}
          color={palette.sparkle}
        />
      )}
      <circle
        cx={kind === 'pantry' || kind === 'cabinet' || kind === 'drawers' ? 22 : 88}
        cy={65}
        r="2.4"
        fill={palette.secondaryStroke}
      />

      {/* Open side doors for cabinet */}
      {kind === 'cabinet' && (
        <>
          <path
            d="M30 16 L16 22 L16 78 L30 78 Z"
            fill={palette.blob1}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M80 16 L94 22 L94 78 L80 78 Z"
            fill={palette.blob1}
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <line x1="21" y1="44" x2="21" y2="54" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="89" y1="44" x2="89" y2="54" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {/* Main furniture outline */}
      <rect
        x={bodyX}
        y={bodyY}
        width={bodyW}
        height={bodyH}
        rx={kind === 'fridge' || kind === 'freezer' || kind === 'bathroom' ? 11 : 8}
        fill="#FFFFFF"
        fillOpacity="0.92"
        stroke={stroke}
        strokeWidth="2.6"
      />

      {/* Storage crate lid */}
      {kind === 'box' && (
        <rect
          x="20"
          y="21"
          width="70"
          height="11"
          rx="5"
          fill={palette.blob1}
          stroke={stroke}
          strokeWidth="2.4"
        />
      )}

      {/* Bathroom top mirror strip */}
      {kind === 'bathroom' && (
        <rect
          x="36"
          y="19"
          width="38"
          height="10"
          rx="4"
          fill={palette.blob1}
          stroke={palette.secondaryStroke}
          strokeWidth="1.6"
        />
      )}

      {/* Fridge handles */}
      {kind === 'fridge' && (
        <>
          <line x1="72" y1="20" x2="72" y2="27" stroke={palette.secondaryStroke} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="72" y1="42" x2="72" y2="54" stroke={palette.secondaryStroke} strokeWidth="2.6" strokeLinecap="round" />
        </>
      )}

      {/* Compartments: dynamic shelves or drawers with cute mini items */}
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
                x={bodyX + 5}
                y={y + 2}
                width={bodyW - 10}
                height={Math.max(8, step - 4)}
                rx="3.5"
                fill={idx % 2 === 0 ? palette.blob1 : palette.blob2}
                stroke={stroke}
                strokeWidth="1.6"
              />
              {kind === 'drawers' ? (
                <circle
                  cx={bodyX + bodyW / 2}
                  cy={y + step / 2}
                  r="2.1"
                  fill={palette.secondaryStroke}
                />
              ) : (
                <rect
                  x={bodyX + bodyW / 2 - 7}
                  y={y + step / 2 - 1.5}
                  width="14"
                  height="3"
                  rx="1.5"
                  fill={palette.secondaryStroke}
                />
              )}
            </g>
          );
        }

        const itemBottom = y + step - 2;
        const itemH = Math.min(11, Math.max(6, step - 5));
        return (
          <g key={idx}>
            {step >= 9 && (
              <>
                <rect
                  x={bodyX + 7}
                  y={itemBottom - itemH}
                  width="9"
                  height={itemH}
                  rx="2.5"
                  fill={idx % 2 === 0 ? palette.blob1 : palette.blob2}
                  stroke={idx % 2 === 0 ? stroke : palette.secondaryStroke}
                  strokeWidth="1.4"
                />
                <circle
                  cx={bodyX + 24}
                  cy={itemBottom - Math.min(4.5, itemH / 2)}
                  r={Math.min(4.2, itemH / 2)}
                  fill={idx % 2 === 0 ? palette.blob2 : palette.blob1}
                  stroke={palette.secondaryStroke}
                  strokeWidth="1.4"
                />
              </>
            )}
            {idx < count - 1 && (
              <line
                x1={bodyX + 2}
                y1={y + step}
                x2={bodyX + bodyW - 2}
                y2={y + step}
                stroke={stroke}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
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
