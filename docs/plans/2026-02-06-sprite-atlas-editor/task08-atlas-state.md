# Task 08: useAtlasState Hook

**Files:**
- Create: `webview/src/hooks/useAtlasState.ts`
- Modify: `webview/src/hooks/index.ts`
- Modify: `webview/src/App.tsx` - Use the new hook

---

## Step 1: Create useAtlasState hook

This hook encapsulates all atlas state management and provides actions:

```bash
cat > webview/src/hooks/useAtlasState.ts << 'EOF'
import { useCallback, useReducer } from 'react';
import type { AtlasFile, EditorSettings, ImageDataMap, Frame } from '../types';

// State
export interface AtlasState {
  atlas: AtlasFile | null;
  images: ImageDataMap;
  settings: EditorSettings | null;
  selectedTextureIndex: number;
  selectedRegionName: string | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  showGrid: boolean;
  isLoading: boolean;
}

const initialState: AtlasState = {
  atlas: null,
  images: {},
  settings: null,
  selectedTextureIndex: 0,
  selectedRegionName: null,
  selectionRect: null,
  showGrid: true,
  isLoading: true,
};

// Actions
type AtlasAction =
  | { type: 'INIT'; atlas: AtlasFile; images: ImageDataMap; settings: EditorSettings }
  | { type: 'SET_ATLAS'; atlas: AtlasFile }
  | { type: 'SET_IMAGE'; filename: string; imageData: ImageDataMap[string] }
  | { type: 'SET_SETTINGS'; settings: EditorSettings }
  | { type: 'SELECT_TEXTURE'; index: number }
  | { type: 'SELECT_REGION'; name: string | null }
  | { type: 'SET_SELECTION_RECT'; rect: AtlasState['selectionRect'] }
  | { type: 'TOGGLE_GRID' }
  | { type: 'ADD_REGION'; name: string; frame: Frame }
  | { type: 'UPDATE_REGION'; name: string; frame: Frame }
  | { type: 'DELETE_REGION'; name: string }
  | { type: 'RENAME_REGION'; oldName: string; newName: string };

function atlasReducer(state: AtlasState, action: AtlasAction): AtlasState {
  switch (action.type) {
    case 'INIT':
      return {
        ...state,
        atlas: action.atlas,
        images: action.images,
        settings: action.settings,
        showGrid: action.settings.showGridByDefault,
        isLoading: false,
      };

    case 'SET_ATLAS':
      return { ...state, atlas: action.atlas };

    case 'SET_IMAGE':
      return {
        ...state,
        images: { ...state.images, [action.filename]: action.imageData },
      };

    case 'SET_SETTINGS':
      return { ...state, settings: action.settings };

    case 'SELECT_TEXTURE':
      return {
        ...state,
        selectedTextureIndex: action.index,
        selectedRegionName: null,
        selectionRect: null,
      };

    case 'SELECT_REGION':
      return {
        ...state,
        selectedRegionName: action.name,
        selectionRect: null,
      };

    case 'SET_SELECTION_RECT':
      return {
        ...state,
        selectionRect: action.rect,
        selectedRegionName: action.rect ? null : state.selectedRegionName,
      };

    case 'TOGGLE_GRID':
      return { ...state, showGrid: !state.showGrid };

    case 'ADD_REGION': {
      if (!state.atlas) return state;
      const texture = state.atlas.textures[state.selectedTextureIndex];
      if (!texture) return state;

      const updatedAtlas: AtlasFile = {
        ...state.atlas,
        textures: state.atlas.textures.map((t, i) =>
          i === state.selectedTextureIndex
            ? { ...t, frames: { ...t.frames, [action.name]: action.frame } }
            : t
        ),
      };

      return {
        ...state,
        atlas: updatedAtlas,
        selectedRegionName: action.name,
        selectionRect: null,
      };
    }

    case 'UPDATE_REGION': {
      if (!state.atlas) return state;

      const updatedAtlas: AtlasFile = {
        ...state.atlas,
        textures: state.atlas.textures.map((t, i) =>
          i === state.selectedTextureIndex
            ? { ...t, frames: { ...t.frames, [action.name]: action.frame } }
            : t
        ),
      };

      return { ...state, atlas: updatedAtlas };
    }

    case 'DELETE_REGION': {
      if (!state.atlas) return state;

      const updatedAtlas: AtlasFile = {
        ...state.atlas,
        textures: state.atlas.textures.map((t, i) => {
          if (i !== state.selectedTextureIndex) return t;
          const { [action.name]: _, ...remainingFrames } = t.frames;
          return { ...t, frames: remainingFrames };
        }),
      };

      return {
        ...state,
        atlas: updatedAtlas,
        selectedRegionName: null,
      };
    }

    case 'RENAME_REGION': {
      if (!state.atlas) return state;

      const updatedAtlas: AtlasFile = {
        ...state.atlas,
        textures: state.atlas.textures.map((t, i) => {
          if (i !== state.selectedTextureIndex) return t;
          const { [action.oldName]: frame, ...rest } = t.frames;
          if (!frame) return t;
          return { ...t, frames: { ...rest, [action.newName]: frame } };
        }),
      };

      return {
        ...state,
        atlas: updatedAtlas,
        selectedRegionName: action.newName,
      };
    }

    default:
      return state;
  }
}

// Hook
export interface AtlasActions {
  init: (atlas: AtlasFile, images: ImageDataMap, settings: EditorSettings) => void;
  setAtlas: (atlas: AtlasFile) => void;
  setImage: (filename: string, imageData: ImageDataMap[string]) => void;
  setSettings: (settings: EditorSettings) => void;
  selectTexture: (index: number) => void;
  selectRegion: (name: string | null) => void;
  setSelectionRect: (rect: AtlasState['selectionRect']) => void;
  toggleGrid: () => void;
  addRegion: (name: string, frame: Frame) => void;
  updateRegion: (name: string, frame: Frame) => void;
  deleteRegion: (name: string) => void;
  renameRegion: (oldName: string, newName: string) => void;
}

export function useAtlasState(): [AtlasState, AtlasActions] {
  const [state, dispatch] = useReducer(atlasReducer, initialState);

  const actions: AtlasActions = {
    init: useCallback((atlas, images, settings) => {
      dispatch({ type: 'INIT', atlas, images, settings });
    }, []),

    setAtlas: useCallback((atlas) => {
      dispatch({ type: 'SET_ATLAS', atlas });
    }, []),

    setImage: useCallback((filename, imageData) => {
      dispatch({ type: 'SET_IMAGE', filename, imageData });
    }, []),

    setSettings: useCallback((settings) => {
      dispatch({ type: 'SET_SETTINGS', settings });
    }, []),

    selectTexture: useCallback((index) => {
      dispatch({ type: 'SELECT_TEXTURE', index });
    }, []),

    selectRegion: useCallback((name) => {
      dispatch({ type: 'SELECT_REGION', name });
    }, []),

    setSelectionRect: useCallback((rect) => {
      dispatch({ type: 'SET_SELECTION_RECT', rect });
    }, []),

    toggleGrid: useCallback(() => {
      dispatch({ type: 'TOGGLE_GRID' });
    }, []),

    addRegion: useCallback((name, frame) => {
      dispatch({ type: 'ADD_REGION', name, frame });
    }, []),

    updateRegion: useCallback((name, frame) => {
      dispatch({ type: 'UPDATE_REGION', name, frame });
    }, []),

    deleteRegion: useCallback((name) => {
      dispatch({ type: 'DELETE_REGION', name });
    }, []),

    renameRegion: useCallback((oldName, newName) => {
      dispatch({ type: 'RENAME_REGION', oldName, newName });
    }, []),
  };

  return [state, actions];
}

// Derived selectors
export function getCurrentTexture(state: AtlasState) {
  return state.atlas?.textures[state.selectedTextureIndex] ?? null;
}

export function getCurrentImage(state: AtlasState) {
  const texture = getCurrentTexture(state);
  return texture ? state.images[texture.filename] ?? null : null;
}

export function getSelectedFrame(state: AtlasState) {
  const texture = getCurrentTexture(state);
  if (!texture || !state.selectedRegionName) return null;
  return texture.frames[state.selectedRegionName] ?? null;
}

export function getRegionNames(state: AtlasState): string[] {
  const texture = getCurrentTexture(state);
  return texture ? Object.keys(texture.frames) : [];
}
EOF
```

---

## Step 2: Update hooks index

```bash
cat > webview/src/hooks/index.ts << 'EOF'
export { useVSCodeApi, signalReady } from './useVSCodeApi';
export {
  useAtlasState,
  getCurrentTexture,
  getCurrentImage,
  getSelectedFrame,
  getRegionNames,
} from './useAtlasState';
export type { AtlasState, AtlasActions } from './useAtlasState';
EOF
```

---

## Step 3: Update App to use useAtlasState

```bash
cat > webview/src/App.tsx << 'EOF'
import React, { useEffect, useCallback } from 'react';
import type { ExtensionMessage } from './types';
import {
  useVSCodeApi,
  signalReady,
  useAtlasState,
  getCurrentTexture,
  getCurrentImage,
  getRegionNames,
} from './hooks';
import './styles/main.css';

export function App(): React.ReactElement {
  const [state, actions] = useAtlasState();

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

  if (state.isLoading) {
    return (
      <div className="app">
        <div className="loading">Loading atlas...</div>
      </div>
    );
  }

  const currentTexture = getCurrentTexture(state);
  const currentImage = getCurrentImage(state);
  const regionNames = getRegionNames(state);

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
      </div>

      <div className="main-content">
        <div className="canvas-container">
          {currentImage ? (
            <div style={{ padding: 20 }}>
              <p>Canvas placeholder - Image: {currentTexture?.filename}</p>
              <p>Size: {currentImage.width} x {currentImage.height}</p>
              <p>Grid: {state.showGrid ? 'ON' : 'OFF'} ({state.settings?.gridSize}px)</p>
              <p>Regions: {regionNames.length}</p>
              {state.selectedRegionName && (
                <p>Selected: {state.selectedRegionName}</p>
              )}
            </div>
          ) : (
            <div className="loading">
              {state.atlas?.textures.length === 0
                ? 'No textures. Click "+ Add Texture" to add an image.'
                : 'No image loaded for this texture.'}
            </div>
          )}
        </div>

        <div className="properties-panel">
          <div style={{ padding: 12 }}>
            <h3>Properties</h3>
            {state.selectedRegionName ? (
              <p style={{ marginTop: 8 }}>
                Selected: <strong>{state.selectedRegionName}</strong>
              </p>
            ) : state.selectionRect ? (
              <p style={{ marginTop: 8 }}>
                Selection: ({state.selectionRect.x}, {state.selectionRect.y})
                - {state.selectionRect.w}x{state.selectionRect.h}
              </p>
            ) : (
              <p style={{ marginTop: 8, opacity: 0.7 }}>
                Click on the canvas to select a region
              </p>
            )}
          </div>
          <div style={{ padding: 12, borderTop: '1px solid var(--border)' }}>
            <h4>Regions ({regionNames.length})</h4>
            <ul style={{ listStyle: 'none', marginTop: 8 }}>
              {regionNames.map((name) => (
                <li
                  key={name}
                  onClick={() => actions.selectRegion(name)}
                  style={{
                    padding: '4px 8px',
                    cursor: 'pointer',
                    background: state.selectedRegionName === name
                      ? 'var(--list-active)'
                      : undefined,
                  }}
                >
                  {name}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
EOF
```

---

## Step 4: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 5: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json`
3. Verify texture dropdown shows "sprites.png"
4. Click region names in the list - verify "Selected: xxx" updates
5. Toggle grid checkbox - verify Grid status changes

---

## Step 6: Commit

```bash
git add -A
git commit -m "feat: add useAtlasState hook for centralized state management"
```
