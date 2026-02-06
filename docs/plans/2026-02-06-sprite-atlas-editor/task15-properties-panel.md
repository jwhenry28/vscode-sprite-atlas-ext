# Task 15: Properties Panel Layout

**Files:**
- Create: `webview/src/components/PropertiesPanel/PropertiesPanel.tsx`
- Create: `webview/src/components/PropertiesPanel/index.ts`
- Modify: `webview/src/components/index.ts` - Export PropertiesPanel
- Modify: `webview/src/styles/main.css` - Add panel styles
- Modify: `webview/src/App.tsx` - Use PropertiesPanel component

---

## Step 1: Create PropertiesPanel component

```bash
mkdir -p webview/src/components/PropertiesPanel
cat > webview/src/components/PropertiesPanel/PropertiesPanel.tsx << 'EOF'
import React from 'react';
import type { Frame, Texture } from '../../types';

interface PropertiesPanelProps {
  texture: Texture | null;
  selectedRegionName: string | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  onCreateRegion?: (name: string, frame: Frame) => void;
  onUpdateRegion?: (name: string, frame: Frame) => void;
  onDeleteRegion?: (name: string) => void;
  onRenameRegion?: (oldName: string, newName: string) => void;
  onSelectRegion?: (name: string) => void;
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
}: PropertiesPanelProps): React.ReactElement {
  const selectedFrame = selectedRegionName && texture
    ? texture.frames[selectedRegionName]
    : null;

  const regionNames = texture ? Object.keys(texture.frames) : [];

  return (
    <div className="properties-panel">
      <div className="panel-section">
        <h3 className="panel-title">Properties</h3>

        {selectedFrame && selectedRegionName ? (
          <SelectedRegionInfo
            name={selectedRegionName}
            frame={selectedFrame}
          />
        ) : selectionRect ? (
          <NewSelectionInfo rect={selectionRect} />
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
}

function SelectedRegionInfo({ name, frame }: SelectedRegionInfoProps): React.ReactElement {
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
    </div>
  );
}

interface NewSelectionInfoProps {
  rect: { x: number; y: number; w: number; h: number };
}

function NewSelectionInfo({ rect }: NewSelectionInfoProps): React.ReactElement {
  return (
    <div className="region-info">
      <div className="region-name">
        <em>New Selection</em>
      </div>
      <div className="region-coords">
        <CoordRow label="X" value={rect.x} />
        <CoordRow label="Y" value={rect.y} />
        <CoordRow label="W" value={rect.w} />
        <CoordRow label="H" value={rect.h} />
      </div>
      <p className="panel-hint" style={{ marginTop: 8 }}>
        Enter a name to create a region
      </p>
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

## Step 2: Create barrel export

```bash
cat > webview/src/components/PropertiesPanel/index.ts << 'EOF'
export { PropertiesPanel } from './PropertiesPanel';
EOF
```

---

## Step 3: Update components index

```bash
cat > webview/src/components/index.ts << 'EOF'
export { SpriteCanvas } from './Canvas';
export { PropertiesPanel } from './PropertiesPanel';
EOF
```

---

## Step 4: Add panel styles to main.css

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Properties Panel */
.panel-section {
  padding: 12px;
  border-bottom: 1px solid var(--border);
}

.panel-section-fill {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-title {
  font-size: 1.1em;
  font-weight: 600;
  margin-bottom: 12px;
}

.panel-subtitle {
  font-size: 0.95em;
  font-weight: 500;
  margin-bottom: 8px;
}

.panel-hint {
  opacity: 0.7;
  font-size: 0.9em;
}

/* Region Info */
.region-info {
  margin-top: 8px;
}

.region-name {
  margin-bottom: 8px;
}

.region-coords {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px 12px;
  font-size: 0.9em;
}

.coord-row {
  display: flex;
  gap: 8px;
}

.coord-label {
  opacity: 0.7;
  min-width: 20px;
}

.coord-value {
  font-family: monospace;
}

.region-extra {
  margin-top: 8px;
  font-size: 0.85em;
  opacity: 0.8;
}

/* Region List */
.region-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  flex: 1;
}

.region-list-item {
  padding: 6px 8px;
  cursor: pointer;
  border-radius: 3px;
  transition: background-color 0.1s;
}

.region-list-item:hover {
  background: var(--list-hover);
}

.region-list-item.selected {
  background: var(--list-active);
}
EOF
```

---

## Step 5: Update App to use PropertiesPanel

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
3. Verify Properties panel displays on the right
4. Verify "Properties" header shows
5. Verify region list shows all region names
6. Click a region in the list - verify it selects and shows coordinates
7. Create a selection on canvas - verify "New Selection" appears with coordinates

---

## Step 8: Commit

```bash
git add -A
git commit -m "feat: add PropertiesPanel component with region list and info display"
```
