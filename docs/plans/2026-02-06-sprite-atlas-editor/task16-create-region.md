# Task 16: Create Region Flow

**Files:**
- Create: `webview/src/components/PropertiesPanel/RegionForm.tsx`
- Modify: `webview/src/components/PropertiesPanel/PropertiesPanel.tsx` - Add create form
- Modify: `webview/src/components/PropertiesPanel/index.ts` - Export RegionForm
- Modify: `webview/src/styles/main.css` - Add form styles

---

## Step 1: Create RegionForm component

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
}

export function RegionForm({
  mode,
  initialName = '',
  rect,
  existingNames,
  onSubmit,
  onCancel,
}: RegionFormProps): React.ReactElement {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  // Reset when rect changes (new selection)
  useEffect(() => {
    if (mode === 'create') {
      setName('');
      setError(null);
    }
  }, [rect.x, rect.y, rect.w, rect.h, mode]);

  const validateName = useCallback((value: string): string | null => {
    const trimmed = value.trim();

    if (!trimmed) {
      return 'Name is required';
    }

    if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(trimmed)) {
      return 'Name must start with letter/underscore, contain only letters, numbers, underscores';
    }

    // Check for duplicates (excluding current name in edit mode)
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
  }, [validateName]);

  const handleSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault();

    const validationError = validateName(name);
    if (validationError) {
      setError(validationError);
      return;
    }

    const frame: Frame = {
      frame: { ...rect },
    };

    onSubmit(name.trim(), frame);
    
    if (mode === 'create') {
      setName('');
    }
  }, [name, rect, validateName, onSubmit, mode]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onCancel?.();
    }
  }, [onCancel]);

  const isValid = !error && name.trim().length > 0;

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
        <CoordDisplay label="X" value={rect.x} />
        <CoordDisplay label="Y" value={rect.y} />
        <CoordDisplay label="W" value={rect.w} />
        <CoordDisplay label="H" value={rect.h} />
      </div>

      <div className="form-actions">
        <button
          type="submit"
          className="form-button form-button-primary"
          disabled={!isValid}
        >
          {mode === 'create' ? 'Create Region' : 'Update Region'}
        </button>
        {onCancel && (
          <button
            type="button"
            className="form-button"
            onClick={onCancel}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

interface CoordDisplayProps {
  label: string;
  value: number;
}

function CoordDisplay({ label, value }: CoordDisplayProps): React.ReactElement {
  return (
    <div className="coord-display">
      <span className="coord-display-label">{label}</span>
      <span className="coord-display-value">{value}</span>
    </div>
  );
}
EOF
```

---

## Step 2: Update PropertiesPanel to include create form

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

  return (
    <div className="properties-panel">
      <div className="panel-section">
        <h3 className="panel-title">Properties</h3>

        {selectedFrame && selectedRegionName ? (
          <SelectedRegionInfo
            name={selectedRegionName}
            frame={selectedFrame}
            onDelete={() => onDeleteRegion?.(selectedRegionName)}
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
            Click and drag on the canvas to select an area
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

interface SelectedRegionInfoProps {
  name: string;
  frame: Frame;
  onDelete?: () => void;
}

function SelectedRegionInfo({ name, frame, onDelete }: SelectedRegionInfoProps): React.ReactElement {
  const { x, y, w, h } = frame.frame;

  return (
    <div className="region-info">
      <div className="region-name">
        <strong>{name}</strong>
      </div>
      <div className="region-coords">
        <CoordRow label="X" value={x} />
        <CoordRow label="Y" value={y} />
        <CoordRow label="W" value={w} />
        <CoordRow label="H" value={h} />
      </div>
      {frame.pivot && (
        <div className="region-extra">
          <span>Pivot: ({frame.pivot.x}, {frame.pivot.y})</span>
        </div>
      )}
      {frame.rotated && (
        <div className="region-extra">
          <span>Rotated: {frame.rotated}°</span>
        </div>
      )}
      {onDelete && (
        <div className="region-actions">
          <button
            type="button"
            className="form-button form-button-danger"
            onClick={onDelete}
          >
            Delete Region
          </button>
        </div>
      )}
    </div>
  );
}

interface CoordRowProps {
  label: string;
  value: number;
}

function CoordRow({ label, value }: CoordRowProps): React.ReactElement {
  return (
    <div className="coord-row">
      <span className="coord-label">{label}:</span>
      <span className="coord-value">{value}</span>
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

## Step 3: Update PropertiesPanel index

```bash
cat > webview/src/components/PropertiesPanel/index.ts << 'EOF'
export { PropertiesPanel } from './PropertiesPanel';
export { RegionForm } from './RegionForm';
EOF
```

---

## Step 4: Add form styles to main.css

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Form Styles */
.region-form {
  margin-top: 8px;
}

.form-group {
  margin-bottom: 12px;
}

.form-label {
  display: block;
  margin-bottom: 4px;
  font-size: 0.9em;
  opacity: 0.9;
}

.form-input {
  width: 100%;
  padding: 6px 8px;
  background: var(--input-bg);
  color: var(--input-fg);
  border: 1px solid var(--input-border);
  border-radius: 3px;
  font-size: 0.95em;
}

.form-input:focus {
  outline: none;
  border-color: var(--focus-border);
}

.form-input-error {
  border-color: #f14c4c;
}

.form-error {
  display: block;
  margin-top: 4px;
  color: #f14c4c;
  font-size: 0.85em;
}

.form-coords {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 12px;
}

.coord-display {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  background: var(--input-bg);
  border-radius: 3px;
}

.coord-display-label {
  opacity: 0.7;
  font-size: 0.9em;
  min-width: 16px;
}

.coord-display-value {
  font-family: monospace;
}

.form-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.form-button {
  padding: 6px 12px;
  background: var(--button-bg);
  color: var(--button-fg);
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 0.9em;
}

.form-button:hover {
  background: var(--button-hover);
}

.form-button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.form-button-primary {
  background: #0e639c;
}

.form-button-primary:hover {
  background: #1177bb;
}

.form-button-danger {
  background: #c42b1c;
}

.form-button-danger:hover {
  background: #d63a2c;
}

.region-actions {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
EOF
```

---

## Step 5: Update App to wire up clear selection

```bash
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
    actions.selectRegion(name);
  }, [actions]);

  const handleCreateRegion = useCallback((name: string, frame: Frame) => {
    actions.addRegion(name, frame);
    // Region is auto-selected after creation (handled in reducer)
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

## Step 6: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 7: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json`
3. Draw a selection on the canvas
4. Verify the "Create Region" form appears in properties panel
5. Leave name empty - verify button is disabled
6. Enter invalid name "123abc" - verify error message
7. Enter duplicate name "fauna" - verify error message
8. Enter valid name "test_region" - verify button enables
9. Click "Create Region" - verify:
   - Region appears on canvas
   - Region appears in region list
   - Region is auto-selected
10. Click "Cancel" - verify selection clears

---

## Step 8: Commit

```bash
git add -A
git commit -m "feat: add create region form with validation"
```
