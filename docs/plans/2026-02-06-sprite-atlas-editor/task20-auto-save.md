# Task 20: Auto-Save Implementation

**Files:**
- Modify: `webview/src/hooks/useAtlasState.ts` - Add save notification
- Modify: `webview/src/App.tsx` - Send updates to extension on atlas changes
- Verify: `src/atlasEditorProvider.ts` - Already handles `updateAtlas` messages

---

## Step 1: Create debounce utility

```bash
mkdir -p webview/src/utils
cat > webview/src/utils/debounce.ts << 'EOF'
export function debounce<T extends (...args: Parameters<T>) => void>(
  fn: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(() => {
      fn(...args);
      timeoutId = null;
    }, delay);
  };
}
EOF
```

---

## Step 2: Update App to auto-save on atlas changes

```bash
cat > webview/src/App.tsx << 'EOF'
import React, { useEffect, useCallback, useState, useRef, useMemo } from 'react';
import type { ExtensionMessage, Frame, AtlasFile } from './types';
import {
  useVSCodeApi,
  signalReady,
  useAtlasState,
  getCurrentTexture,
  getCurrentImage,
} from './hooks';
import { SpriteCanvas, PropertiesPanel } from './components';
import { debounce } from './utils/debounce';
import './styles/main.css';

const SAVE_DEBOUNCE_MS = 300;

export function App(): React.ReactElement {
  const [state, actions] = useAtlasState();
  const [zoom, setZoom] = useState(1);
  const { postMessage } = useVSCodeApi({
    onMessage: useCallback((message: ExtensionMessage) => {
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
    }, [actions]),
  });

  // Debounced save function
  const debouncedSave = useMemo(
    () =>
      debounce((atlas: AtlasFile) => {
        postMessage({ type: 'updateAtlas', atlas });
      }, SAVE_DEBOUNCE_MS),
    [postMessage]
  );

  // Track previous atlas to detect changes
  const prevAtlasRef = useRef<AtlasFile | null>(null);
  const isInitializedRef = useRef(false);

  // Auto-save when atlas changes (after initialization)
  useEffect(() => {
    if (!state.atlas) return;

    // Skip the initial load
    if (!isInitializedRef.current) {
      isInitializedRef.current = true;
      prevAtlasRef.current = state.atlas;
      return;
    }

    // Skip if atlas hasn't changed
    if (prevAtlasRef.current === state.atlas) return;

    prevAtlasRef.current = state.atlas;
    debouncedSave(state.atlas);
  }, [state.atlas, debouncedSave]);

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

## Step 3: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 4: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json`
3. Create a new region - wait 300ms
4. Check the JSON file - verify new region appears
5. Edit a region's coordinates - verify file updates
6. Delete a region - verify file updates
7. Verify no save happens during initial load

---

## Step 5: Commit

```bash
git add -A
git commit -m "feat: implement debounced auto-save on atlas changes"
```
