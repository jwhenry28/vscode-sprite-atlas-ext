# Task 07: useVSCodeApi Hook

**Files:**
- Create: `webview/src/hooks/useVSCodeApi.ts`
- Create: `webview/src/hooks/index.ts`
- Modify: `webview/src/App.tsx` - Use the hook

---

## Step 1: Create useVSCodeApi hook

Extract VSCode API interaction into a reusable hook:

```bash
mkdir -p webview/src/hooks
cat > webview/src/hooks/useVSCodeApi.ts << 'EOF'
import { useCallback, useEffect, useRef } from 'react';
import type { ExtensionMessage, WebviewMessage } from '../types';

interface VSCodeApi {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
}

declare function acquireVsCodeApi(): VSCodeApi;

// Singleton - VSCode API can only be acquired once
let vscodeApi: VSCodeApi | null = null;

function getVSCodeApi(): VSCodeApi {
  if (!vscodeApi) {
    vscodeApi = acquireVsCodeApi();
  }
  return vscodeApi;
}

interface UseVSCodeApiOptions {
  onMessage?: (message: ExtensionMessage) => void;
}

interface UseVSCodeApiResult {
  postMessage: (message: WebviewMessage) => void;
  getState: <T>() => T | undefined;
  setState: <T>(state: T) => void;
}

/**
 * Hook for communicating with the VSCode extension host.
 */
export function useVSCodeApi(options: UseVSCodeApiOptions = {}): UseVSCodeApiResult {
  const { onMessage } = options;
  const onMessageRef = useRef(onMessage);

  // Keep ref updated to avoid stale closures
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  // Subscribe to messages from extension
  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      onMessageRef.current?.(event.data);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const postMessage = useCallback((message: WebviewMessage) => {
    getVSCodeApi().postMessage(message);
  }, []);

  const getState = useCallback(<T>(): T | undefined => {
    return getVSCodeApi().getState() as T | undefined;
  }, []);

  const setState = useCallback(<T>(state: T): void => {
    getVSCodeApi().setState(state);
  }, []);

  return { postMessage, getState, setState };
}

/**
 * Signal to extension that webview is ready.
 * Call once on mount.
 */
export function signalReady(): void {
  getVSCodeApi().postMessage({ type: 'ready' });
}
EOF
```

---

## Step 2: Create hooks barrel export

```bash
cat > webview/src/hooks/index.ts << 'EOF'
export { useVSCodeApi, signalReady } from './useVSCodeApi';
EOF
```

---

## Step 3: Update App to use the hook

```bash
cat > webview/src/App.tsx << 'EOF'
import React, { useEffect, useState, useCallback } from 'react';
import type { AtlasFile, EditorSettings, ImageDataMap, ExtensionMessage } from './types';
import { useVSCodeApi, signalReady } from './hooks';
import './styles/main.css';

interface AppState {
  atlas: AtlasFile | null;
  images: ImageDataMap;
  settings: EditorSettings | null;
  selectedTextureIndex: number;
  isLoading: boolean;
}

const initialState: AppState = {
  atlas: null,
  images: {},
  settings: null,
  selectedTextureIndex: 0,
  isLoading: true,
};

export function App(): React.ReactElement {
  const [state, setState] = useState<AppState>(initialState);

  const handleMessage = useCallback((message: ExtensionMessage) => {
    switch (message.type) {
      case 'init':
        setState({
          atlas: message.atlas,
          images: message.images,
          settings: message.settings,
          selectedTextureIndex: 0,
          isLoading: false,
        });
        break;

      case 'atlasUpdated':
        setState((prev) => ({
          ...prev,
          atlas: message.atlas,
        }));
        break;

      case 'imageLoaded':
        setState((prev) => ({
          ...prev,
          images: {
            ...prev.images,
            [message.filename]: message.imageData,
          },
        }));
        break;

      case 'settingsChanged':
        setState((prev) => ({
          ...prev,
          settings: message.settings,
        }));
        break;

      case 'error':
        console.error('Extension error:', message.message);
        break;
    }
  }, []);

  const { postMessage } = useVSCodeApi({ onMessage: handleMessage });

  useEffect(() => {
    signalReady();
  }, []);

  const handleTextureChange = useCallback((index: number) => {
    setState((prev) => ({ ...prev, selectedTextureIndex: index }));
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

  const currentTexture = state.atlas?.textures[state.selectedTextureIndex];
  const currentImage = currentTexture ? state.images[currentTexture.filename] : null;

  return (
    <div className="app">
      <div className="toolbar">
        <span>Texture:</span>
        <select
          value={state.selectedTextureIndex}
          onChange={(e) => handleTextureChange(parseInt(e.target.value, 10))}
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
            checked={state.settings?.showGridByDefault ?? true}
            readOnly
          />
          Show Grid
        </label>
      </div>

      <div className="main-content">
        <div className="canvas-container">
          {currentImage ? (
            <div style={{ padding: 20 }}>
              <p>Canvas placeholder - Image loaded: {currentTexture?.filename}</p>
              <p>Size: {currentImage.width} x {currentImage.height}</p>
              <p>Regions: {Object.keys(currentTexture?.frames || {}).length}</p>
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
            <p style={{ marginTop: 8, opacity: 0.7 }}>
              Click on the canvas to select a region
            </p>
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

## Step 5: Commit

```bash
git add -A
git commit -m "feat: add useVSCodeApi hook for extension communication"
```
