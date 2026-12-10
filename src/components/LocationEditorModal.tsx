import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2, X } from 'lucide-react';
import { buildDefaultCompartments, createId } from '../data/defaultLocations';
import {
  Compartment,
  FURNITURE_OPTIONS,
  FurnitureKind,
  getFurnitureMeta,
  Location,
  LOCATION_COLORS
} from '../types/inventory';

interface LocationEditorModalProps {
  initialLocation: Location | null;
  onSave: (location: Location) => void;
  onDelete?: (locationId: string) => void;
  onClose: () => void;
}

export const LocationEditorModal: React.FC<LocationEditorModalProps> = ({
  initialLocation,
  onSave,
  onDelete,
  onClose
}) => {
  const isEditing = initialLocation !== null;

  const [name, setName] = useState(initialLocation?.name ?? '');
  const [kind, setKind] = useState<FurnitureKind>(initialLocation?.kind ?? 'pantry');
  const [color, setColor] = useState(
    initialLocation?.color ?? getFurnitureMeta('pantry').defaultColor
  );
  const [compartments, setCompartments] = useState<Compartment[]>(() => {
    if (initialLocation) {
      return [...initialLocation.compartments].sort((a, b) => a.order - b.order);
    }
    return buildDefaultCompartments('pantry', 4);
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleKindChange = (newKind: FurnitureKind) => {
    setKind(newKind);
    const meta = getFurnitureMeta(newKind);
    if (!isEditing) {
      setColor(meta.defaultColor);
      setCompartments(buildDefaultCompartments(newKind, meta.defaultCompartments));
      if (!name.trim()) {
        setName(meta.label);
      }
    }
  };

  const handleAddCompartment = () => {
    const meta = getFurnitureMeta(kind);
    const nextIndex = compartments.length + 1;
    setCompartments((prev) => [
      ...prev,
      {
        id: createId('comp'),
        name: `${meta.compartmentTerm} ${nextIndex}`,
        order: prev.length
      }
    ]);
  };

  const handleRenameCompartment = (id: string, newName: string) => {
    setCompartments((prev) =>
      prev.map((comp) => (comp.id === id ? { ...comp, name: newName } : comp))
    );
  };

  const handleMoveCompartment = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= compartments.length) return;
    setCompartments((prev) => {
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next.map((c, idx) => ({ ...c, order: idx }));
    });
  };

  const handleRemoveCompartment = (id: string) => {
    if (compartments.length <= 1) return;
    setCompartments((prev) =>
      prev.filter((c) => c.id !== id).map((c, idx) => ({ ...c, order: idx }))
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = name.trim() || getFurnitureMeta(kind).label;
    const cleanedCompartments = compartments.map((c, idx) => ({
      ...c,
      name: c.name.trim() || `${getFurnitureMeta(kind).compartmentTerm} ${idx + 1}`,
      order: idx
    }));

    onSave({
      id: initialLocation?.id ?? createId('loc'),
      name: cleanedName,
      kind,
      color,
      compartments: cleanedCompartments,
      createdAt: initialLocation?.createdAt ?? Date.now()
    });
  };

  return (
    <div className="sheet-backdrop" role="dialog" aria-modal="true" aria-label={isEditing ? 'Modifica luogo' : 'Nuovo luogo'}>
      <div className="sheet-panel">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="sheet-header">
          <h2>{isEditing ? 'Modifica luogo' : 'Nuovo luogo in casa'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Chiudi">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="sheet-form">
          <label className="field-label">
            Nome del luogo
            <input
              type="text"
              className="text-input"
              placeholder="Es. Frigo cucina, Dispensa, Ripostiglio..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoFocus={!isEditing}
            />
          </label>

          <div className="field-group">
            <span className="field-label">Modello illustrato</span>
            <div className="kind-grid">
              {FURNITURE_OPTIONS.map((opt) => (
                <button
                  key={opt.kind}
                  type="button"
                  onClick={() => handleKindChange(opt.kind)}
                  className={`kind-chip ${kind === opt.kind ? 'kind-chip--active' : ''}`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field-group">
            <span className="field-label">Colore</span>
            <div className="color-row">
              {LOCATION_COLORS.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setColor(swatch)}
                  className={`color-dot ${color === swatch ? 'color-dot--active' : ''}`}
                  style={{ backgroundColor: swatch }}
                  aria-label={`Colore ${swatch}`}
                />
              ))}
            </div>
          </div>

          <div className="field-group">
            <div className="field-row-between">
              <span className="field-label">Ripiani o cassetti ({compartments.length})</span>
              <button type="button" className="pill-action" onClick={handleAddCompartment}>
                <Plus size={16} />
                Aggiungi
              </button>
            </div>

            <div className="compartment-editor-list">
              {compartments.map((comp, index) => (
                <div key={comp.id} className="compartment-editor-row">
                  <input
                    type="text"
                    className="text-input text-input--compact"
                    value={comp.name}
                    onChange={(e) => handleRenameCompartment(comp.id, e.target.value)}
                    aria-label={`Nome scomparto ${index + 1}`}
                  />
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => handleMoveCompartment(index, -1)}
                    disabled={index === 0}
                    aria-label="Sposta su"
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    type="button"
                    className="mini-icon-btn"
                    onClick={() => handleMoveCompartment(index, 1)}
                    disabled={index === compartments.length - 1}
                    aria-label="Sposta giù"
                  >
                    <ArrowDown size={16} />
                  </button>
                  <button
                    type="button"
                    className="mini-icon-btn mini-icon-btn--danger"
                    onClick={() => handleRemoveCompartment(comp.id)}
                    disabled={compartments.length <= 1}
                    aria-label="Elimina scomparto"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="sheet-actions">
            {isEditing && onDelete && (
              !confirmDelete ? (
                <button
                  type="button"
                  className="btn btn--danger-outline"
                  onClick={() => setConfirmDelete(true)}
                >
                  Elimina luogo
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn--danger"
                  onClick={() => onDelete(initialLocation.id)}
                >
                  Conferma eliminazione
                </button>
              )
            )}
            <button type="submit" className="btn btn--primary btn--grow">
              {isEditing ? 'Salva modifiche' : 'Crea luogo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
