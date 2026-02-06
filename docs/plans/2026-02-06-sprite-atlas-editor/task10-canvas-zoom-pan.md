# Task 10: Canvas Zoom and Pan Controls

**Files:**
- Create: `webview/src/hooks/useCanvasZoom.ts`
- Modify: `webview/src/hooks/index.ts`
- Modify: `webview/src/components/Canvas/SpriteCanvas.tsx` - Add zoom/pan handlers

---

## Step 1: Create useCanvasZoom hook

```bash
cat > webview/src/hooks/useCanvasZoom.ts << 'EOF'
import { useState, useCallback, useRef, useEffect } from 'react';

interface ZoomState {
  zoom: number;
  pan: { x: number; y: number };
}

interface UseCanvasZoomOptions {
  minZoom?: number;
  maxZoom?: number;
  zoomStep?: number;
}

interface UseCanvasZoomResult extends ZoomState {
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  resetView: () => void;
  handleWheel: (event: WheelEvent, containerRect: DOMRect) => void;
  handlePanStart: (event: MouseEvent) => void;
  handlePanMove: (event: MouseEvent) => void;
  handlePanEnd: () => void;
  isPanning: boolean;
}

const DEFAULT_OPTIONS: Required<UseCanvasZoomOptions> = {
  minZoom: 0.1,
  maxZoom: 10,
  zoomStep: 0.1,
};

export function useCanvasZoom(options: UseCanvasZoomOptions = {}): UseCanvasZoomResult {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  const [zoom, setZoomState] = useState(1);
  const [pan, setPanState] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const panStartRef = useRef<{ x: number; y: number } | null>(null);
  const panOriginRef = useRef({ x: 0, y: 0 });

  const setZoom = useCallback((newZoom: number) => {
    setZoomState(Math.max(opts.minZoom, Math.min(opts.maxZoom, newZoom)));
  }, [opts.minZoom, opts.maxZoom]);

  const setPan = useCallback((newPan: { x: number; y: number }) => {
    setPanState(newPan);
  }, []);

  const resetView = useCallback(() => {
    setZoomState(1);
    setPanState({ x: 0, y: 0 });
  }, []);

  const handleWheel = useCallback((event: WheelEvent, containerRect: DOMRect) => {
    event.preventDefault();

    // Get cursor position relative to container
    const cursorX = event.clientX - containerRect.left;
    const cursorY = event.clientY - containerRect.top;

    // Calculate zoom
    const delta = event.deltaY > 0 ? -opts.zoomStep : opts.zoomStep;
    const newZoom = Math.max(opts.minZoom, Math.min(opts.maxZoom, zoom + delta * zoom));

    if (newZoom === zoom) return;

    // Zoom towards cursor position
    const zoomRatio = newZoom / zoom;
    const newPanX = cursorX - (cursorX - pan.x) * zoomRatio;
    const newPanY = cursorY - (cursorY - pan.y) * zoomRatio;

    setZoomState(newZoom);
    setPanState({ x: newPanX, y: newPanY });
  }, [zoom, pan, opts.minZoom, opts.maxZoom, opts.zoomStep]);

  const handlePanStart = useCallback((event: MouseEvent) => {
    // Middle mouse button (button === 1) or Alt+Left click
    if (event.button === 1 || (event.button === 0 && event.altKey)) {
      event.preventDefault();
      setIsPanning(true);
      panStartRef.current = { x: event.clientX, y: event.clientY };
      panOriginRef.current = { ...pan };
    }
  }, [pan]);

  const handlePanMove = useCallback((event: MouseEvent) => {
    if (!isPanning || !panStartRef.current) return;

    const dx = event.clientX - panStartRef.current.x;
    const dy = event.clientY - panStartRef.current.y;

    setPanState({
      x: panOriginRef.current.x + dx,
      y: panOriginRef.current.y + dy,
    });
  }, [isPanning]);

  const handlePanEnd = useCallback(() => {
    setIsPanning(false);
    panStartRef.current = null;
  }, []);

  // Global mouse up listener for pan end
  useEffect(() => {
    const handleGlobalMouseUp = () => {
      if (isPanning) {
        handlePanEnd();
      }
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => window.removeEventListener('mouseup', handleGlobalMouseUp);
  }, [isPanning, handlePanEnd]);

  return {
    zoom,
    pan,
    setZoom,
    setPan,
    resetView,
    handleWheel,
    handlePanStart,
    handlePanMove,
    handlePanEnd,
    isPanning,
  };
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
export { useCanvasZoom } from './useCanvasZoom';
EOF
```

---

## Step 3: Update SpriteCanvas to use zoom/pan hook

```bash
cat > webview/src/components/Canvas/SpriteCanvas.tsx << 'EOF'
import React, { useRef, useEffect, useCallback } from 'react';
import type { ImageInfo, Texture } from '../../types';
import { useCanvasZoom } from '../../hooks';

interface SpriteCanvasProps {
  image: ImageInfo | null;
  texture: Texture | null;
  gridSize: number;
  showGrid: boolean;
  selectedRegionName: string | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  onSelectionChange?: (rect: { x: number; y: number; w: number; h: number } | null) => void;
  onRegionClick?: (name: string) => void;
  onZoomChange?: (zoom: number) => void;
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
  onSelectionChange,
  onRegionClick,
  onZoomChange,
}: SpriteCanvasProps): React.ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);

  const {
    zoom,
    pan,
    handleWheel,
    handlePanStart,
    handlePanMove,
    handlePanEnd,
    isPanning,
    resetView,
  } = useCanvasZoom();

  // Notify parent of zoom changes
  useEffect(() => {
    onZoomChange?.(zoom);
  }, [zoom, onZoomChange]);

  // Load image when base64 changes
  useEffect(() => {
    if (!image) {
      imageRef.current = null;
      return;
    }

    const img = new Image();
    img.onload = () => {
      imageRef.current = img;
      requestAnimationFrame(draw);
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
    if (canvas.width !== rect.width || canvas.height !== rect.height) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }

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
    requestAnimationFrame(draw);
  }, [draw]);

  // Resize observer
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(draw);
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [draw]);

  // Wheel handler
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const onWheel = (e: WheelEvent) => {
      const rect = container.getBoundingClientRect();
      handleWheel(e, rect);
    };

    container.addEventListener('wheel', onWheel, { passive: false });
    return () => container.removeEventListener('wheel', onWheel);
  }, [handleWheel]);

  // Mouse handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    handlePanStart(e.nativeEvent);
  }, [handlePanStart]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    handlePanMove(e.nativeEvent);
  }, [handlePanMove]);

  const handleMouseUp = useCallback(() => {
    handlePanEnd();
  }, [handlePanEnd]);

  // Double-click to reset view
  const handleDoubleClick = useCallback(() => {
    resetView();
  }, [resetView]);

  return (
    <div
      ref={containerRef}
      className="sprite-canvas-container"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      style={{ cursor: isPanning ? 'grabbing' : 'default' }}
    >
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
  ctx.lineWidth = 1 / ctx.getTransform().a;

  ctx.beginPath();

  for (let x = 0; x <= width; x += gridSize) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }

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

    ctx.fillStyle = isSelected
      ? 'rgba(0, 122, 204, 0.3)'
      : 'rgba(255, 255, 255, 0.1)';
    ctx.fillRect(x, y, w, h);

    ctx.strokeStyle = isSelected ? '#007acc' : 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = lineWidth;
    ctx.strokeRect(x, y, w, h);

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

## Step 4: Update App to handle zoom changes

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
        <span style={{ marginLeft: 'auto', opacity: 0.7 }}>
          Zoom: {Math.round(zoom * 100)}% (scroll to zoom, middle-click to pan, double-click to reset)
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
            onZoomChange={setZoom}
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
3. Scroll wheel on canvas - verify zoom in/out centered on cursor
4. Middle-click and drag - verify panning works
5. Alt+Left-click and drag - verify panning works (alternative)
6. Double-click canvas - verify view resets to 100% zoom at origin
7. Verify zoom percentage updates in toolbar

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: add zoom (scroll) and pan (middle-click) controls to canvas"
```
