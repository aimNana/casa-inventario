import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, MapPin, X } from 'lucide-react';
import {
  findCompartmentNames,
  getQuantityStep,
  roundQty
} from '../state/inventoryHelpers';
import { InventoryItem, Location } from '../types/inventory';

interface MoveItemModalProps {
  item: InventoryItem;
  locations: Location[];
  onMove: (
    sourceItem: InventoryItem,
    targetLocationId: string,
    targetCompartmentId: string,
    qtyToMove: number
  ) => void;
  onClose: () => void;
}

export const MoveItemModal: React.FC<MoveItemModalProps> = ({
  item,
  locations,
  onMove,
  onClose
}) => {
  const initialTargetLoc =
    locations.find((loc) => loc.id !== item.locationId) ?? locations[0];
  const initialTargetComps = initialTargetLoc
    ? [...initialTargetLoc.compartments].sort((a, b) => a.order - b.order)
    : [];
  const initialTargetComp =
    initialTargetComps.find((c) => c.id !== item.compartmentId) ??
    initialTargetComps[0];

  const [targetLocationId, setTargetLocationId] = useState(
    initialTargetLoc?.id ?? ''
  );
  const [targetCompartmentId, setTargetCompartmentId] = useState(
    initialTargetComp?.id ?? ''
  );

  const selectedLoc =
    locations.find((loc) => loc.id === targetLocationId) ?? locations[0];
  const sortedCompartments = selectedLoc
    ? [...selectedLoc.compartments].sort((a, b) => a.order - b.order)
    : [];

  useEffect(() => {
    if (!selectedLoc) return;
    const stillValid = selectedLoc.compartments.some(
      (c) => c.id === targetCompartmentId
    );
    if (!stillValid) {
      const sorted = [...selectedLoc.compartments].sort(
        (a, b) => a.order - b.order
      );
      const fallback =
        sorted.find((c) => c.id !== item.compartmentId) ?? sorted[0];
      setTargetCompartmentId(fallback?.id ?? '');
    }
  }, [selectedLoc, targetCompartmentId, item.compartmentId]);

  const { locationName: originLocName, compartmentName: originCompName } =
    findCompartmentNames(locations, item.locationId, item.compartmentId);

  const step = getQuantityStep(item.unit);
  const singleQty =
    step < 1 ? Math.min(item.quantity, step) : Math.min(item.quantity, 1);
  const hasMultiplePieces = roundQty(item.quantity - singleQty) > 0;
  const remainingQty = roundQty(item.quantity - singleQty);
  const isSameCompartment = targetCompartmentId === item.compartmentId;
  const unitSuffix = item.unit ? ` ${item.unit}` : '';
  const targetLocName = selectedLoc?.name ?? 'destinazione';

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Sposta ${item.name}`}
    >
      <div className="sheet-panel">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <div>
            <h2>Sposta {item.name}</h2>
            <p className="sheet-subtitle">
              <MapPin size={12} style={{ display: 'inline', verticalAlign: '-1px' }} />{' '}
              Da <strong>{originLocName ?? 'Casa'}</strong>
              {originCompName ? ` → ${originCompName}` : ''} · In casa:{' '}
              <strong>
                {item.quantity}
                {unitSuffix}
              </strong>
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="Chiudi"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sheet-form">
          <div className="field-group">
            <span className="field-label">Nuovo luogo</span>
            <div className="kind-grid">
              {locations.map((loc) => (
                <button
                  key={loc.id}
                  type="button"
                  className={`kind-chip ${
                    targetLocationId === loc.id ? 'kind-chip--active' : ''
                  }`}
                  onClick={() => setTargetLocationId(loc.id)}
                >
                  {loc.name}
                </button>
              ))}
            </div>
          </div>

          {sortedCompartments.length > 0 && (
            <div className="field-group">
              <span className="field-label">Ripiano / Cassetto di destinazione</span>
              <div className="kind-grid">
                {sortedCompartments.map((comp) => (
                  <button
                    key={comp.id}
                    type="button"
                    className={`kind-chip ${
                      targetCompartmentId === comp.id ? 'kind-chip--active' : ''
                    }`}
                    onClick={() => setTargetCompartmentId(comp.id)}
                    disabled={comp.id === item.compartmentId}
                  >
                    {comp.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {isSameCompartment && (
            <p className="move-same-hint">
              Scegli un ripiano o un luogo diverso da quello attuale.
            </p>
          )}

          <div className="move-modal-actions">
            {hasMultiplePieces ? (
              <>
                <button
                  type="button"
                  className="btn btn--primary"
                  disabled={!targetLocationId || !targetCompartmentId || isSameCompartment}
                  onClick={() =>
                    onMove(item, targetLocationId, targetCompartmentId, singleQty)
                  }
                >
                  <ArrowRightLeft size={16} />
                  Sposta solo {singleQty}
                  {unitSuffix} in {targetLocName} (restano {remainingQty} qui)
                </button>
                <button
                  type="button"
                  className="btn btn--secondary"
                  disabled={!targetLocationId || !targetCompartmentId || isSameCompartment}
                  onClick={() =>
                    onMove(
                      item,
                      targetLocationId,
                      targetCompartmentId,
                      item.quantity
                    )
                  }
                >
                  Sposta tutti ({item.quantity}
                  {unitSuffix})
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn btn--primary"
                disabled={!targetLocationId || !targetCompartmentId || isSameCompartment}
                onClick={() =>
                  onMove(item, targetLocationId, targetCompartmentId, item.quantity)
                }
              >
                <ArrowRightLeft size={16} />
                Sposta in {targetLocName}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
