# Task 09: SpriteCanvas Component

**Files:**
- Create: `webview/src/components/Canvas/SpriteCanvas.tsx`
- Create: `webview/src/components/Canvas/index.ts`
- Create: `webview/src/components/index.ts`
- Modify: `webview/src/App.tsx` - Use SpriteCanvas
- Modify: `webview/src/styles/main.css` - Add canvas styles

---

## Step 1: Create SpriteCanvas component

```bash
mkdir -p webview/src/components/Canvas
cat > webview/src/components/Canvas/SpriteCanvas.tsx << 'EOF'
import React, { useRef, useEffect, useCallback } from 'react';
import type { ImageInfo, Texture } from '../../types';

interface SpriteCanvasProps {
  image: ImageInfo | null;
  texture: Texture | null;
  gridSize: number;
  showGrid: boolean;
  selectedRegionName: string | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  zoom: number;
  pan: { x: number; y: number };
  onSelectionChange?: (rect: { x: number; y: number; w: number; h: number } | null) => void;
  onRegionClick?: (name: string) => void;
  onZoomChange?: (zoom: number) => void;
  onPanChange?: (pan: { x: number; y: number }) => void;
}

const CHECKERBOARD_SIZE = 8;
const CHECKERBOARD_COLOR_1 = '#3c3c3c';
const CHECKERBOARD_COLOR_2 = '#2c2c2c';

export function SpriteCanvas({
  image,
  texture,
  gridSize,
  showGrid,
  selectedRegionName,
  selectionRect,
  zoom,
  pan,
  onSelectionChange,
  onRegionClick,
  onZoomChange,
  onPanChange,
}: SpriteCanvasProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  // Load image when base64 changes
  useEffect(() => {
    if (!image) {
      imageRef.current = null;
      return;
    }

    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      draw();
    };
    img.src = image.base64;
  }, [image?.base64]);

  // Draw canvas
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const container = containerRef.current;
    if (!container) return;

    // Set canvas size to match container
    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;

    // Clear
    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!imageRef.current || !image) return;

    // Apply transforms
    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // Draw checkerboard background
    drawCheckerboard(ctx, image.width, image.height);

    // Draw sprite sheet image
    ctx.drawImage(imageRef.current, 0, 0);

    // Draw grid overlay
    if (showGrid) {
      drawGrid(ctx, image.width, image.height, gridSize);
    }

    // Draw existing regions
    if (texture) {
      drawRegions(ctx, texture, selectedRegionName);
    }

    // Draw current selection
    if (selectionRect) {
      drawSelection(ctx, selectionRect);
    }

    ctx.restore();
  }, [image, texture, gridSize, showGrid, selectedRegionName, selectionRect, zoom, pan]);

  // Redraw on dependencies change
  useEffect(() => {
    draw();
  }, [draw]);

  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      draw();
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [draw]);

  return (
    <div ref={containerRef} className="sprite-canvas-container">
      <canvas ref={canvasRef} className="sprite-canvas" />
      {!image && (
        <div className="canvas-placeholder">
          No image loaded
        </div>
      )}
    </div>
  );
}

function drawCheckerboard(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): void {
  for (let y = 0; y < height; y += CHECKERBOARD_SIZE) {
    for (let x = 0; x < width; x += CHECKERBOARD_SIZE) {
      const isEven = ((x / CHECKERBOARD_SIZE) + (y / CHECKERBOARD_SIZE)) % 2 === 0;
      ctx.fillStyle = isEven ? CHECKERBOARD_COLOR_1 : CHECKERBOARD_COLOR_2;
      ctx.fillRect(x, y, CHECKERBOARD_SIZE, CHECKERBOARD_SIZE);
    }
  }
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  gridSize: number
): void {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 1 / ctx.getTransform().a; // Scale-independent line width

  ctx.beginPath();

  // Vertical lines
  for (let x = 0; x <= width; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }

  // Horizontal lines
  for (let y = 0; y <= height; y += gridSize) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }

  ctx.stroke();
}

function drawRegions(
  ctx: CanvasRenderingContext2D,
  texture: Texture,
  selectedName: string | null
): void {
  const lineWidth = 2 / ctx.getTransform().a;

  for (const [name, frameData] of Object.entries(texture.frames)) {
    const { x, y, w, h } = frameData.frame;
    const isSelected = name === selectedName;

    // Fill
    ctx.fillStyle = isSelected
      ? 'rgba(0, 122, 204, 0.3)'
      : 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x, y, w, h);

    // Border
    ctx.strokeStyle = isSelected ? '#007acc' : 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x, y, w, h);

    // Label
    const fontSize = Math.max(10, 12 / ctx.getTransform().a);
    ctx.font = `${fontSize}px sans-serif`;
    ctx.fillStyle = isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.8)';
    ctx.fillText(name, x + 2, y + fontSize + 2);
  }
}

function drawSelection(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number }
): void {
  const lineWidth = 2 / ctx.getTransform().a;

  ctx.fillStyle = 'rgba(0, 200, 100, 0.3)';
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

  ctx.strokeStyle = '#00c864';
  ctx.lineWidth = lineWidth;
  ctx.setLineDash([5 / ctx.getTransform().a, 3 / ctx.getTransform().a]);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.setLineDash([]);
}
EOF
```

---

## Step 2: Create barrel exports

```bash
cat > webview/src/components/Canvas/index.ts << 'EOF'
export { SpriteCanvas } from './SpriteCanvas';
EOF
```

```bash
cat > webview/src/components/index.ts << 'EOF'
export { SpriteCanvas } from './Canvas';
EOF
```

---

## Step 3: Add canvas styles

Add to `webview/src/styles/main.css`:

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Canvas */
.sprite-canvas-container {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

.sprite-canvas {
  display: block;
  width: 100%;
  height: 100%;
}

.canvas-placeholder {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: var(--foreground);
  opacity: 0.5;
}
EOF
```

---

## Step 4: Update App to use SpriteCanvas

```bash
cat > webview/src/App.tsx << 'EOF'
import React, { useEffect, useCallback, useState } from 'react';
import type { ExtensionMessage } from './types';
import {
  useVSCodeApi,
  signalReady,
  useAtlasState,
  getCurrentTexture,
  getCurrentImage,
  getRegionNames,
} from './hooks';
import { SpriteCanvas } from './components';
import './styles/main.css';

export function App(): React.ReactElement {
  const [state, actions] = useAtlasState();
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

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
        <span style={{ marginLeft: 'auto' }}>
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
            zoom={zoom}
            pan={pan}
            onZoomChange={setZoom}
            onPanChange={setPan}
          />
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
3. Verify the sprite sheet image displays on the canvas
4. Verify checkerboard background shows through transparent areas
5. Verify grid overlay toggles with checkbox
6. Verify existing regions display as colored rectangles with labels
7. Click a region in the list - verify it highlights on the canvas

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: add SpriteCanvas component with image, grid, and region rendering"
```
