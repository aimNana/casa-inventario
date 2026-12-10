import React from 'react';
import { ArrowRightLeft, Layers, MapPin, PlusCircle, X } from 'lucide-react';
import { findCompartmentNames } from '../state/inventoryHelpers';
import { InventoryItem, Location } from '../types/inventory';
import { ItemDraft } from './ItemEditorModal';

interface DuplicateItemModalProps {
  draft: ItemDraft;
  existingItem: InventoryItem;
  locations: Location[];
  onMergeIntoExisting: () => void;
  onMoveHereAndMerge: () => void;
  onKeepBoth: () => void;
  onClose: () => void;
}

export const DuplicateItemModal: React.FC<DuplicateItemModalProps> = ({
  draft,
  existingItem,
  locations,
  onMergeIntoExisting,
  onMoveHereAndMerge,
  onKeepBoth,
  onClose
}) => {
  const existingPath = findCompartmentNames(
    locations,
    existingItem.locationId,
    existingItem.compartmentId
  );
  const newPath = findCompartmentNames(
    locations,
    draft.locationId,
    draft.compartmentId
  );

  const existingLabel =
    existingPath.locationName && existingPath.compartmentName
      ? `${existingPath.locationName} → ${existingPath.compartmentName}`
      : 'Altro ripiano';

  const newLabel =
    newPath.locationName && newPath.compartmentName
      ? `${newPath.locationName} → ${newPath.compartmentName}`
      : 'Questo ripiano';

  const combinedQty = existingItem.quantity + draft.quantity;
  const unitSuffix = existingItem.unit ?? draft.unit ? ` ${existingItem.unit ?? draft.unit}` : '';

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label="Prodotto già presente">
      <div className="sheet-panel">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2>Prodotto già presente</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Chiudi">
            <X size={20} />
          </button>
        </div>

        <div className="duplicate-summary">
          <p className="duplicate-intro">
            <strong>{existingItem.name}</strong> c&apos;è già in casa con quantità{' '}
            <strong>
              {existingItem.quantity}
              {unitSuffix}
            </strong>
            :
          </p>
          <div className="duplicate-path-pill">
            <MapPin size={14} />
            <span>{existingLabel}</span>
          </div>
          <p className="duplicate-sub">
            Per evitare doppioni tra ripiani e non perdere nessuna quantità, scegli cosa fare con i{' '}
            <strong>
              +{draft.quantity}
              {unitSuffix}
            </strong>{' '}
            che stai aggiungendo:
          </p>
        </div>

        <div className="duplicate-actions">
          <button
            type="button"
            className="duplicate-option-btn duplicate-option-btn--primary"
            onClick={onMergeIntoExisting}
          >
            <PlusCircle size={20} />
            <div>
              <strong>Somma lì dov&apos;è già ({combinedQty}{unitSuffix})</strong>
              <span>Resta in {existingLabel}</span>
            </div>
          </button>

          <button
            type="button"
            className="duplicate-option-btn"
            onClick={onMoveHereAndMerge}
          >
            <ArrowRightLeft size={20} />
            <div>
              <strong>Sposta tutto qui e somma ({combinedQty}{unitSuffix})</strong>
              <span>Passa in {newLabel}</span>
            </div>
          </button>

          <button
            type="button"
            className="duplicate-option-btn duplicate-option-btn--subtle"
            onClick={onKeepBoth}
          >
            <Layers size={18} />
            <div>
              <strong>Tieni separati in entrambi i posti</strong>
              <span>Es. uno aperto e uno di scorta</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
