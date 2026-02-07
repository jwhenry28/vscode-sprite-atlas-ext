import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { Frame, Rectangle } from '../../types';

interface RegionFormProps {
  mode: 'create' | 'edit';
  initialName?: string;
  rect: Rectangle;
  existingNames: string[];
  onSubmit: (name: string, frame: Frame) => void;
  onCancel?: () => void;
  onDelete?: () => void;
}

export function RegionForm({
  mode,
  initialName = '',
  rect,
  existingNames,
  onSubmit,
  onCancel,
  onDelete,
}: RegionFormProps): React.ReactElement {
  const [name, setName] = useState(initialName);
  const [coords, setCoords] = useState(rect);
  const [error, setError] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
    if (mode === 'edit') {
      inputRef.current?.select();
    }
  }, [mode]);

  // Reset when rect changes (new selection in create mode)
  useEffect(() => {
    if (mode !== 'create') return;

    setName('');
    setCoords(rect);
    setError(null);
    setIsDirty(false);
  }, [rect.x, rect.y, rect.w, rect.h, mode]);

  // Update coords when initial rect changes in edit mode
  useEffect(() => {
    if (mode !== 'edit') return;
    if (isDirty) return;

    setCoords(rect);
  }, [rect, mode, isDirty]);

  // Reset when switching regions in edit mode
  useEffect(() => {
    if (mode !== 'edit') return;

    setName(initialName);
    setCoords(rect);
    setError(null);
    setIsDirty(false);
  }, [initialName, mode]);

  const validateName = useCallback((value: string): string | null => {
    const trimmed = value.trim();

    if (!trimmed) {
      return 'Name is required';
    }

    const hasValidFormat = /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmed);
    if (!hasValidFormat) {
      return 'Name must start with letter/underscore, contain only letters, numbers, underscores';
    }

    const isDuplicate = existingNames.some(
      (n) => n.toLowerCase() === trimmed.toLowerCase() && n !== initialName
    );
    if (isDuplicate) {
      return 'A region with this name already exists';
    }

    return null;
  }, [existingNames, initialName]);

  const handleNameChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setName(value);
    setError(validateName(value));
    setIsDirty(true);
  }, [validateName]);

  const handleCoordChange = useCallback((field: keyof Rectangle, value: string) => {
    const numValue = parseInt(value, 10);
    const isValidNumber = !isNaN(numValue) && numValue >= 0;
    if (!isValidNumber) return;

    setCoords((prev) => ({ ...prev, [field]: numValue }));
    setIsDirty(true);
  }, []);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateName(name);
    if (validationError) {
      setError(validationError);
      return;
    }

    const frame: Frame = {
      frame: { ...coords },
    };

    onSubmit(name.trim(), frame);

    if (mode === 'create') {
      setName('');
    }
    setIsDirty(false);
  }, [name, coords, validateName, onSubmit, mode]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onCancel?.();
    }
  }, [onCancel]);

  const isValid = !error && name.trim().length > 0;
  const hasChanges = mode === 'edit' ? isDirty : true;

  return (
    <form className="region-form" onSubmit={handleSubmit} onKeyDown={handleKeyDown}>
      <div className="form-group">
        <label htmlFor="region-name" className="form-label">
          Name
        </label>
        <input
          ref={inputRef}
          id="region-name"
          type="text"
          className={`form-input ${error ? 'form-input-error' : ''}`}
          value={name}
          onChange={handleNameChange}
          placeholder="e.g., hero_idle"
          autoComplete="off"
        />
        {error && <span className="form-error">{error}</span>}
      </div>

      <div className="form-coords">
        <CoordInput
          label="X"
          value={coords.x}
          onChange={(v) => handleCoordChange('x', v)}
          readOnly={mode === 'create'}
        />
        <CoordInput
          label="Y"
          value={coords.y}
          onChange={(v) => handleCoordChange('y', v)}
          readOnly={mode === 'create'}
        />
        <CoordInput
          label="W"
          value={coords.w}
          onChange={(v) => handleCoordChange('w', v)}
          readOnly={mode === 'create'}
        />
        <CoordInput
          label="H"
          value={coords.h}
          onChange={(v) => handleCoordChange('h', v)}
          readOnly={mode === 'create'}
        />
      </div>

      <div className="form-actions">
        <button
          type="submit"
          className="form-button form-button-primary"
          disabled={!isValid || !hasChanges}
        >
          {mode === 'create' ? 'Create Region' : 'Update'}
        </button>
        {mode === 'edit' && onDelete && (
          <button
            type="button"
            className="form-button form-button-danger"
            onClick={onDelete}
          >
            Delete
          </button>
        )}
        {onCancel && (
          <button
            type="button"
            className="form-button"
            onClick={onCancel}
          >
            {mode === 'create' ? 'Cancel' : 'Deselect'}
          </button>
        )}
      </div>
    </form>
  );
}

interface CoordInputProps {
  label: string;
  value: number;
  onChange: (value: string) => void;
  readOnly?: boolean;
}

function CoordInput({ label, value, onChange, readOnly }: CoordInputProps): React.ReactElement {
  if (readOnly) {
    return (
      <div className="coord-display">
        <span className="coord-display-label">{label}</span>
        <span className="coord-display-value">{value}</span>
      </div>
    );
  }

  return (
    <div className="coord-input-group">
      <label className="coord-input-label">{label}</label>
      <input
        type="number"
        className="coord-input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        min={0}
      />
    </div>
  );
}
