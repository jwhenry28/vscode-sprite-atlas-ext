# Task 06: Webview Shell and App Component

**Files:**
- Modify: `webview/src/index.tsx`
- Create: `webview/src/App.tsx`
- Create: `webview/src/styles/main.css`
- Create: `webview/src/types/index.ts`

---

## Step 1: Create shared types for webview

These mirror the extension types but are in the webview bundle:

```bash
mkdir -p webview/src/types
cat > webview/src/types/index.ts << 'EOF'
/**
 * Types shared between extension and webview.
 * Must match src/types/ definitions.
 */

export interface AtlasFile {
  textures: Texture[];
  meta: AtlasMeta;
}

export interface Texture {
  filename: string;
  format?: string;
  size?: Dimensions;
  frames: Record<string, Frame>;
}

export interface Frame {
  frame: Rectangle;
  size?: Dimensions;
  offset?: Point;
  pivot?: PivotPoint;
  rotated?: number;
}

export interface Rectangle {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Dimensions {
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface PivotPoint {
  x: number;
  y: number;
}

export interface AtlasMeta {
  dataformat: 'monogame-extended';
  version: string;
  app?: string;
}

export interface ImageInfo {
  base64: string;
  width: number;
  height: number;
  format: string;
}

export type ImageDataMap = Record<string, ImageInfo>;

export interface EditorSettings {
  gridSize: number;
  showGridByDefault: boolean;
}

// Extension → Webview messages
export type ExtensionMessage =
  | { type: 'init'; atlas: AtlasFile; images: ImageDataMap; settings: EditorSettings }
  | { type: 'atlasUpdated'; atlas: AtlasFile }
  | { type: 'imageLoaded'; filename: string; imageData: ImageInfo }
  | { type: 'settingsChanged'; settings: EditorSettings }
  | { type: 'error'; message: string };

// Webview → Extension messages
export type WebviewMessage =
  | { type: 'ready' }
  | { type: 'updateAtlas'; atlas: AtlasFile }
  | { type: 'addTexture'; filename: string }
  | { type: 'removeTexture'; index: number }
  | { type: 'addRegion'; textureIndex: number; name: string; frame: Frame }
  | { type: 'updateRegion'; textureIndex: number; name: string; frame: Frame }
  | { type: 'deleteRegion'; textureIndex: number; name: string }
  | { type: 'renameRegion'; textureIndex: number; oldName: string; newName: string }
  | { type: 'pickImage' };
EOF
```

---

## Step 2: Create main CSS file

```bash
mkdir -p webview/src/styles
cat > webview/src/styles/main.css << 'EOF'
/* CSS Variables using VSCode theme colors */
:root {
  --background: var(--vscode-editor-background);
  --foreground: var(--vscode-editor-foreground);
  --border: var(--vscode-panel-border);
  --input-bg: var(--vscode-input-background);
  --input-fg: var(--vscode-input-foreground);
  --input-border: var(--vscode-input-border);
  --button-bg: var(--vscode-button-background);
  --button-fg: var(--vscode-button-foreground);
  --button-hover: var(--vscode-button-hoverBackground);
  --selection: var(--vscode-editor-selectionBackground);
  --focus-border: var(--vscode-focusBorder);
  --list-hover: var(--vscode-list-hoverBackground);
  --list-active: var(--vscode-list-activeSelectionBackground);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body, #root {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--vscode-font-family);
  font-size: var(--vscode-font-size);
}

/* Layout */
.app {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.canvas-container {
  flex: 1;
  overflow: hidden;
  position: relative;
}

.properties-panel {
  width: 280px;
  border-left: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* Form Elements */
input, select, button {
  font-family: inherit;
  font-size: inherit;
}

input[type="text"],
input[type="number"] {
  background: var(--input-bg);
  color: var(--input-fg);
  border: 1px solid var(--input-border);
  padding: 4px 8px;
  outline: none;
}

input:focus {
  border-color: var(--focus-border);
}

button {
  background: var(--button-bg);
  color: var(--button-fg);
  border: none;
  padding: 6px 12px;
  cursor: pointer;
}

button:hover {
  background: var(--button-hover);
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

select {
  background: var(--input-bg);
  color: var(--input-fg);
  border: 1px solid var(--input-border);
  padding: 4px 8px;
}

/* Checkbox */
.checkbox-label {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

/* Loading State */
.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: var(--foreground);
  opacity: 0.7;
}
EOF
```

---

## Step 3: Create App component

```bash
cat > webview/src/App.tsx << 'EOF'
import React, { useEffect, useState } from 'react';
import type { AtlasFile, EditorSettings, ImageDataMap, ExtensionMessage } from './types';
import './styles/main.css';

interface AppState {
  atlas: AtlasFile | null;
  images: ImageDataMap;
  settings: EditorSettings | null;
  selectedTextureIndex: number;
  isLoading: boolean;
}

// Declare VSCode API type
declare function acquireVsCodeApi(): {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
};

const vscode = acquireVsCodeApi();

export function App(): React.ReactElement {
  const [state, setState] = useState<AppState>({
    atlas: null,
    images: {},
    settings: null,
    selectedTextureIndex: 0,
    isLoading: true,
  });

  useEffect(() => {
    // Signal to extension that webview is ready
    vscode.postMessage({ type: 'ready' });

    // Handle messages from extension
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      const message = event.data;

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
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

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
          onChange={(e) => setState((prev) => ({
            ...prev,
            selectedTextureIndex: parseInt(e.target.value, 10),
          }))}
          disabled={!state.atlas || state.atlas.textures.length === 0}
        >
          {state.atlas?.textures.map((texture, index) => (
            <option key={texture.filename} value={index}>
              {texture.filename}
            </option>
          ))}
        </select>
        <button onClick={() => vscode.postMessage({ type: 'pickImage' })}>
          + Add Texture
        </button>
        <label className="checkbox-label">
          <input
            type="checkbox"
            checked={state.settings?.showGridByDefault ?? true}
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

## Step 4: Update index.tsx entry point

```bash
cat > webview/src/index.tsx << 'EOF'
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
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

Expected: No errors, webview.js and webview.css created in dist/webview/

---

## Step 6: Manual test

1. Open VSCode with the extension in development mode (F5)
2. Open the `atlas.json` file in the project root
3. Verify the custom editor loads
4. Verify "sprites.png" appears in the texture dropdown
5. Verify the image dimensions display correctly

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: add webview shell with App component and basic layout"
```
