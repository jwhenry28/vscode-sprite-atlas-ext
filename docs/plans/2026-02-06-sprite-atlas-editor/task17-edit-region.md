# Task 17: Edit Region Flow

**Files:**
- Modify: `webview/src/components/PropertiesPanel/PropertiesPanel.tsx` - Add edit form
- Modify: `webview/src/components/PropertiesPanel/RegionForm.tsx` - Support edit mode with editable coordinates

---

## Step 1: Update RegionForm to support editable coordinates

```bash
cat > webview/src/components/PropertiesPanel/RegionForm.tsx << 'EOF'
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
    if (mode === 'create') {
      setName('');
      setCoords(rect);
      setError(null);
      setIsDirty(false);
    }
  }, [rect.x, rect.y, rect.w, rect.h, mode]);

  // Update coords when initial rect changes in edit mode
  useEffect(() => {
    if (mode === 'edit' && !isDirty) {
      setCoords(rect);
    }
  }, [rect, mode, isDirty]);

  // Reset when switching regions in edit mode
  useEffect(() => {
    if (mode === 'edit') {
      setName(initialName);
      setCoords(rect);
      setError(null);
      setIsDirty(false);
    }
  }, [initialName, mode]);

  const validateName = useCallback((value: string): string | null => {
    const trimmed = value.trim();

    if (!trimmed) {
      return 'Name is required';
    }

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmed)) {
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
    if (!isNaN(numValue) && numValue >= 0) {
      setCoords((prev) => ({ ...prev, [field]: numValue }));
      setIsDirty(true);
    }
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
      setIsDirty(false);
    } else {
      setIsDirty(false);
    }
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
EOF
```

---

## Step 2: Update PropertiesPanel to use edit mode

```bash
cat > webview/src/components/PropertiesPanel/PropertiesPanel.tsx << 'EOF'
import React from 'react';
import type { Frame, Texture } from '../../types';
import { RegionForm } from './RegionForm';

interface PropertiesPanelProps {
  texture: Texture | null;
  selectedRegionName: string | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  onCreateRegion?: (name: string, frame: Frame) => void;
  onUpdateRegion?: (name: string, frame: Frame) => void;
  onDeleteRegion?: (name: string) => void;
  onRenameRegion?: (oldName: string, newName: string) => void;
  onSelectRegion?: (name: string) => void;
  onClearSelection?: () => void;
}

export function PropertiesPanel({
  texture,
  selectedRegionName,
  selectionRect,
  onCreateRegion,
  onUpdateRegion,
  onDeleteRegion,
  onRenameRegion,
  onSelectRegion,
  onClearSelection,
}: PropertiesPanelProps): React.ReactElement {
  const selectedFrame = selectedRegionName && texture
    ? texture.frames[selectedRegionName]
    : null;

  const regionNames = texture ? Object.keys(texture.frames) : [];

  const handleCreateRegion = (name: string, frame: Frame) => {
    onCreateRegion?.(name, frame);
  };

  const handleUpdateRegion = (name: string, frame: Frame) => {
    // Check if name changed (rename) or just coordinates
    if (selectedRegionName && name !== selectedRegionName) {
      onRenameRegion?.(selectedRegionName, name);
      // After rename, update the frame with new coordinates
      onUpdateRegion?.(name, frame);
    } else {
      onUpdateRegion?.(name, frame);
    }
  };

  const handleDeleteRegion = () => {
    if (selectedRegionName) {
      onDeleteRegion?.(selectedRegionName);
    }
  };

  const handleDeselect = () => {
    onSelectRegion?.(''); // Empty string to deselect
    onClearSelection?.();
  };

  return (
    <div className="properties-panel">
      <div className="panel-section">
        <h3 className="panel-title">Properties</h3>

        {selectedFrame && selectedRegionName ? (
          <RegionForm
            mode="edit"
            initialName={selectedRegionName}
            rect={selectedFrame.frame}
            existingNames={regionNames}
            onSubmit={handleUpdateRegion}
            onDelete={handleDeleteRegion}
            onCancel={handleDeselect}
          />
        ) : selectionRect ? (
          <RegionForm
            mode="create"
            rect={selectionRect}
            existingNames={regionNames}
            onSubmit={handleCreateRegion}
            onCancel={onClearSelection}
          />
        ) : (
          <p className="panel-hint">
            Click and drag on the canvas to select an area, or click an existing region to edit it
          </p>
        )}
      </div>

      <div className="panel-section panel-section-fill">
        <h4 className="panel-subtitle">Regions ({regionNames.length})</h4>
        <RegionList
          regionNames={regionNames}
          selectedName={selectedRegionName}
          onSelect={onSelectRegion}
        />
      </div>
    </div>
  );
}

interface RegionListProps {
  regionNames: string[];
  selectedName: string | null;
  onSelect?: (name: string) => void;
}

function RegionList({ regionNames, selectedName, onSelect }: RegionListProps): React.ReactElement {
  if (regionNames.length === 0) {
    return <p className="panel-hint">No regions defined</p>;
  }

  return (
    <ul className="region-list">
      {regionNames.map((name) => (
        <li
          key={name}
          className={`region-list-item ${name === selectedName ? 'selected' : ''}`}
          onClick={() => onSelect?.(name)}
        >
          {name}
        </li>
      ))}
    </ul>
  );
}
EOF
```

---

## Step 3: Add coord input styles to main.css

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Coord Input */
.coord-input-group {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  background: var(--input-bg);
  border-radius: 3px;
}

.coord-input-label {
  opacity: 0.7;
  font-size: 0.9em;
  min-width: 16px;
}

.coord-input {
  width: 60px;
  padding: 2px 4px;
  background: transparent;
  color: var(--input-fg);
  border: 1px solid var(--input-border);
  border-radius: 2px;
  font-family: monospace;
  font-size: 0.9em;
}

.coord-input:focus {
  outline: none;
  border-color: var(--focus-border);
}

.coord-input::-webkit-inner-spin-button,
.coord-input::-webkit-outer-spin-button {
  opacity: 1;
}
EOF
```

---

## Step 4: Update App to handle deselect properly

The `onSelectRegion` callback should handle empty string as deselect:

```bash
# In App.tsx, update handleRegionClick:
cat > webview/src/App.tsx << 'EOF'
import React, { useEffect, useCallback, useState } from 'react';
import type { ExtensionMessage, Frame } from './types';
import {
  useVSCodeApi,
  signalReady,
  useAtlasState,
  getCurrentTexture,
  getCurrentImage,
} from './hooks';
import { SpriteCanvas, PropertiesPanel } from './components';
import './styles/main.css';

export function App(): React.ReactElement {
  const [state, actions] = useAtlasState();
  const [zoom, setZoom] = useState(1);

  const handleMessage = useCallback((message: ExtensionMessage) => {
    switch (message.type) {
      case 'init':
        actions.init(message.atlas, message.images, message.settings);
        break;
      case 'atlasUpdated':
        actions.setAtlas(message.atlas);
        break;
      case 'imageLoaded':
        actions.setImage(message.filename, message.imageData);
        break;
      case 'settingsChanged':
        actions.setSettings(message.settings);
        break;
      case 'error':
        console.error('Extension error:', message.message);
        break;
    }
  }, [actions]);

  const { postMessage } = useVSCodeApi({ onMessage: handleMessage });

  useEffect(() => {
    signalReady();
  }, []);

  const handleAddTexture = useCallback(() => {
    postMessage({ type: 'pickImage' });
  }, [postMessage]);

  const handleSelectionChange = useCallback((rect: { x: number; y: number; w: number; h: number } | null) => {
    actions.setSelectionRect(rect);
  }, [actions]);

  const handleRegionClick = useCallback((name: string) => {
    // Empty string means deselect
    actions.selectRegion(name || null);
  }, [actions]);

  const handleCreateRegion = useCallback((name: string, frame: Frame) => {
    actions.addRegion(name, frame);
  }, [actions]);

  const handleUpdateRegion = useCallback((name: string, frame: Frame) => {
    actions.updateRegion(name, frame);
  }, [actions]);

  const handleDeleteRegion = useCallback((name: string) => {
    actions.deleteRegion(name);
  }, [actions]);

  const handleRenameRegion = useCallback((oldName: string, newName: string) => {
    actions.renameRegion(oldName, newName);
  }, [actions]);

  const handleClearSelection = useCallback(() => {
    actions.setSelectionRect(null);
  }, [actions]);

  if (state.isLoading) {
    return (
      <div className="app">
        <div className="loading">Loading atlas...</div>
      </div>
    );
  }

  const currentTexture = getCurrentTexture(state);
  const currentImage = getCurrentImage(state);
  const gridSize = state.settings?.gridSize ?? 16;

  return (
    <div className="app">
      <div className="toolbar">
        <span>Texture:</span>
        <select
          value={state.selectedTextureIndex}
          onChange={(e) => actions.selectTexture(parseInt(e.target.value, 10))}
          disabled={!state.atlas || state.atlas.textures.length === 0}
        >
          {state.atlas?.textures.map((texture, index) => (
            <option key={texture.filename} value={index}>
              {texture.filename}
            </option>
          ))}
        </select>
        <button onClick={handleAddTexture}>
          + Add Texture
        </button>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={state.showGrid}
            onChange={() => actions.toggleGrid()}
          />
          Show Grid
        </label>
        <span style={{ marginLeft: 'auto', opacity: 0.7 }}>
          Zoom: {Math.round(zoom * 100)}%
        </span>
      </div>

      <div className="main-content">
        <div className="canvas-container">
          <SpriteCanvas
            image={currentImage}
            texture={currentTexture}
            gridSize={gridSize}
            showGrid={state.showGrid}
            selectedRegionName={state.selectedRegionName}
            selectionRect={state.selectionRect}
            onSelectionChange={handleSelectionChange}
            onRegionClick={handleRegionClick}
            onZoomChange={setZoom}
          />
        </div>

        <PropertiesPanel
          texture={currentTexture}
          selectedRegionName={state.selectedRegionName}
          selectionRect={state.selectionRect}
          onCreateRegion={handleCreateRegion}
          onUpdateRegion={handleUpdateRegion}
          onDeleteRegion={handleDeleteRegion}
          onRenameRegion={handleRenameRegion}
          onSelectRegion={handleRegionClick}
          onClearSelection={handleClearSelection}
        />
      </div>
    </div>
  );
}
EOF
```

---

## Step 5: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 6: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json`
3. Click on an existing region (e.g., "fauna")
4. Verify edit form appears with:
   - Name field pre-filled
   - Editable X, Y, W, H inputs
   - Update, Delete, Deselect buttons
5. Change X coordinate - verify Update button enables
6. Click Update - verify canvas updates
7. Change the name to "fauna_renamed" - verify it works
8. Click Deselect - verify region is deselected
9. Try renaming to an existing name - verify error

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: add edit region form with editable coordinates and rename support"
```
