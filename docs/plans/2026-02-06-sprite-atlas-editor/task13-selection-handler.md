# Task 13: Selection Handler

**Files:**
- Create: `webview/src/components/Canvas/SelectionHandler.ts`
- Modify: `webview/src/components/Canvas/SpriteCanvas.tsx` - Add selection interaction
- Modify: `webview/src/components/Canvas/index.ts` - Export SelectionHandler

---

## Step 1: Create SelectionHandler module

```bash
cat > webview/src/components/Canvas/SelectionHandler.ts << 'EOF'
/**
 * Selection handling utilities for the sprite canvas.
 * Handles click and drag to select grid cells.
 */

import { snapToGrid, snapRectToGrid } from './GridOverlay';

export interface SelectionState {
  isSelecting: boolean;
  startPoint: { x: number; y: number } | null;
  currentRect: { x: number; y: number; w: number; h: number } | null;
}

export const initialSelectionState: SelectionState = {
  isSelecting: false,
  startPoint: null,
  currentRect: null,
};

/**
 * Converts screen coordinates to canvas image coordinates.
 */
export function screenToImage(
  screenX: number,
  screenY: number,
  containerRect: DOMRect,
  pan: { x: number; y: number },
  zoom: number
): { x: number; y: number } {
  const canvasX = screenX - containerRect.left;
  const canvasY = screenY - containerRect.top;

  return {
    x: (canvasX - pan.x) / zoom,
    y: (canvasY - pan.y) / zoom,
  };
}

/**
 * Starts a new selection at the given screen position.
 */
export function startSelection(
  screenX: number,
  screenY: number,
  containerRect: DOMRect,
  pan: { x: number; y: number },
  zoom: number,
  gridSize: number
): SelectionState {
  const imagePoint = screenToImage(screenX, screenY, containerRect, pan, zoom);
  const snapped = snapToGrid(imagePoint.x, imagePoint.y, gridSize);

  return {
    isSelecting: true,
    startPoint: snapped,
    currentRect: { x: snapped.x, y: snapped.y, w: gridSize, h: gridSize },
  };
}

/**
 * Updates the selection as the mouse moves.
 */
export function updateSelection(
  state: SelectionState,
  screenX: number,
  screenY: number,
  containerRect: DOMRect,
  pan: { x: number; y: number },
  zoom: number,
  gridSize: number
): SelectionState {
  if (!state.isSelecting || !state.startPoint) {
    return state;
  }

  const imagePoint = screenToImage(screenX, screenY, containerRect, pan, zoom);
  const snapped = snapToGrid(imagePoint.x, imagePoint.y, gridSize);

  // Calculate rectangle from start to current position
  const minX = Math.min(state.startPoint.x, snapped.x);
  const minY = Math.min(state.startPoint.y, snapped.y);
  const maxX = Math.max(state.startPoint.x, snapped.x) + gridSize;
  const maxY = Math.max(state.startPoint.y, snapped.y) + gridSize;

  return {
    ...state,
    currentRect: {
      x: minX,
      y: minY,
      w: maxX - minX,
      h: maxY - minY,
    },
  };
}

/**
 * Finalizes the selection and returns the rectangle.
 */
export function endSelection(
  state: SelectionState
): { rect: { x: number; y: number; w: number; h: number } | null; newState: SelectionState } {
  return {
    rect: state.currentRect,
    newState: initialSelectionState,
  };
}

/**
 * Cancels the current selection.
 */
export function cancelSelection(): SelectionState {
  return initialSelectionState;
}

/**
 * Clamps a rectangle to image bounds.
 */
export function clampToImage(
  rect: { x: number; y: number; w: number; h: number },
  imageWidth: number,
  imageHeight: number
): { x: number; y: number; w: number; h: number } {
  const x = Math.max(0, Math.min(rect.x, imageWidth - 1));
  const y = Math.max(0, Math.min(rect.y, imageHeight - 1));
  const w = Math.min(rect.w, imageWidth - x);
  const h = Math.min(rect.h, imageHeight - y);

  return { x, y, w, h };
}
EOF
```

---

## Step 2: Update SpriteCanvas with selection interaction

```bash
cat > webview/src/components/Canvas/SpriteCanvas.tsx << 'EOF'
import React, { useRef, useEffect, useCallback, useState } from 'react';
import type { ImageInfo, Texture } from '../../types';
import { useCanvasZoom } from '../../hooks';
import { drawGrid as drawGridOverlay } from './GridOverlay';
import { drawRegions, drawSelection, findRegionAtPoint } from './RegionRenderer';
import {
  SelectionState,
  initialSelectionState,
  screenToImage,
  startSelection,
  updateSelection,
  endSelection,
  clampToImage,
} from './SelectionHandler';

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

  const [selectionState, setSelectionState] = useState<SelectionState>(initialSelectionState);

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

  useEffect(() => {
    onZoomChange?.(zoom);
  }, [zoom, onZoomChange]);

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

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    if (canvas.width !== rect.width || canvas.height !== rect.height) {
      canvas.width = rect.width;
      canvas.height = rect.height;
    }

    ctx.fillStyle = '#1e1e1e';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (!imageRef.current || !image) return;

    ctx.save();
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    drawCheckerboard(ctx, image.width, image.height);
    ctx.drawImage(imageRef.current, 0, 0);

    if (showGrid) {
      drawGridOverlay(ctx, {
        width: image.width,
        height: image.height,
        gridSize,
      });
    }

    if (texture) {
      drawRegions(ctx, texture, { selectedRegionName });
    }

    // Draw either the active selection or the committed selection
    const rectToDraw = selectionState.currentRect || selectionRect;
    if (rectToDraw) {
      drawSelection(ctx, rectToDraw);
    }

    ctx.restore();
  }, [image, texture, gridSize, showGrid, selectedRegionName, selectionRect, selectionState.currentRect, zoom, pan]);

  useEffect(() => {
    requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(draw);
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [draw]);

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

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    const container = containerRef.current;
    if (!container || !image) return;

    // Middle mouse or Alt+click for panning
    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      handlePanStart(e.nativeEvent);
      return;
    }

    // Left click for selection/region click
    if (e.button === 0) {
      const containerRect = container.getBoundingClientRect();
      const imagePoint = screenToImage(
        e.clientX,
        e.clientY,
        containerRect,
        pan,
        zoom
      );

      // Check if clicking on an existing region
      if (texture) {
        const clickedRegion = findRegionAtPoint(texture, imagePoint.x, imagePoint.y);
        if (clickedRegion) {
          onRegionClick?.(clickedRegion);
          return;
        }
      }

      // Start new selection
      const newState = startSelection(
        e.clientX,
        e.clientY,
        containerRect,
        pan,
        zoom,
        gridSize
      );
      setSelectionState(newState);
    }
  }, [image, texture, pan, zoom, gridSize, handlePanStart, onRegionClick]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const container = containerRef.current;
    if (!container) return;

    if (isPanning) {
      handlePanMove(e.nativeEvent);
      return;
    }

    if (selectionState.isSelecting) {
      const containerRect = container.getBoundingClientRect();
      const newState = updateSelection(
        selectionState,
        e.clientX,
        e.clientY,
        containerRect,
        pan,
        zoom,
        gridSize
      );
      setSelectionState(newState);
    }
  }, [isPanning, selectionState, pan, zoom, gridSize, handlePanMove]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    if (isPanning) {
      handlePanEnd();
      return;
    }

    if (selectionState.isSelecting && image) {
      const { rect, newState } = endSelection(selectionState);
      setSelectionState(newState);

      if (rect && rect.w > 0 && rect.h > 0) {
        const clampedRect = clampToImage(rect, image.width, image.height);
        onSelectionChange?.(clampedRect);
      }
    }
  }, [isPanning, selectionState, image, handlePanEnd, onSelectionChange]);

  const handleDoubleClick = useCallback(() => {
    resetView();
  }, [resetView]);

  // Determine cursor
  let cursor = 'crosshair';
  if (isPanning) {
    cursor = 'grabbing';
  } else if (selectionState.isSelecting) {
    cursor = 'crosshair';
  }

  return (
    <div
      ref={containerRef}
      className="sprite-canvas-container"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      style={{ cursor }}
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
EOF
```

---

## Step 3: Update App to wire up selection changes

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

  const handleSelectionChange = useCallback((rect: { x: number; y: number; w: number; h: number } | null) => {
    actions.setSelectionRect(rect);
  }, [actions]);

  const handleRegionClick = useCallback((name: string) => {
    actions.selectRegion(name);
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

        <div className="properties-panel">
          <div style={{ padding: 12 }}>
            <h3>Properties</h3>
            {state.selectedRegionName ? (
              <div style={{ marginTop: 8 }}>
                <p>Selected: <strong>{state.selectedRegionName}</strong></p>
                {currentTexture?.frames[state.selectedRegionName] && (
                  <div style={{ marginTop: 8, fontSize: '0.9em', opacity: 0.8 }}>
                    <p>X: {currentTexture.frames[state.selectedRegionName].frame.x}</p>
                    <p>Y: {currentTexture.frames[state.selectedRegionName].frame.y}</p>
                    <p>W: {currentTexture.frames[state.selectedRegionName].frame.w}</p>
                    <p>H: {currentTexture.frames[state.selectedRegionName].frame.h}</p>
                  </div>
                )}
              </div>
            ) : state.selectionRect ? (
              <div style={{ marginTop: 8 }}>
                <p>New Selection:</p>
                <div style={{ marginTop: 8, fontSize: '0.9em', opacity: 0.8 }}>
                  <p>X: {state.selectionRect.x}</p>
                  <p>Y: {state.selectionRect.y}</p>
                  <p>W: {state.selectionRect.w}</p>
                  <p>H: {state.selectionRect.h}</p>
                </div>
                <p style={{ marginTop: 8, opacity: 0.7, fontSize: '0.9em' }}>
                  Enter a name below to create a region
                </p>
              </div>
            ) : (
              <p style={{ marginTop: 8, opacity: 0.7 }}>
                Click and drag on the canvas to select an area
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

## Step 4: Update Canvas index exports

```bash
cat > webview/src/components/Canvas/index.ts << 'EOF'
export { SpriteCanvas } from './SpriteCanvas';
export * from './GridOverlay';
export * from './RegionRenderer';
export * from './SelectionHandler';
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
3. Click and drag on empty canvas area - verify green dashed selection rectangle
4. Release mouse - verify selection persists and shows coordinates in properties panel
5. Click on an existing region - verify it selects (blue highlight) and clears the selection rect
6. Verify selections snap to grid

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: add click and drag selection with grid snapping"
```
