# Task 11: Grid Overlay Module

**Files:**
- Create: `webview/src/components/Canvas/GridOverlay.ts`
- Modify: `webview/src/components/Canvas/SpriteCanvas.tsx` - Use GridOverlay module

---

## Step 1: Create GridOverlay module

Extract grid rendering logic into its own module for maintainability:

```bash
cat > webview/src/components/Canvas/GridOverlay.ts << 'EOF'
/**
 * Grid overlay rendering utilities for the sprite canvas.
 */

export interface GridOptions {
  width: number;
  height: number;
  gridSize: number;
  color?: string;
  opacity?: number;
}

const DEFAULT_COLOR = 'rgba(255, 255, 255, 0.2)';

/**
 * Draws a grid overlay on the canvas.
 * Grid lines are drawn at scale-independent width.
 */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  options: GridOptions
): void {
  const { width, height, gridSize, color = DEFAULT_COLOR } = options;

  if (gridSize <= 0) return;

  const scale = ctx.getTransform().a;
  const lineWidth = 1 / scale;

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;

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
  ctx.restore();
}

/**
 * Snaps a point to the nearest grid intersection.
 */
export function snapToGrid(
  x: number,
  y: number,
  gridSize: number
): { x: number; y: number } {
  return {
    x: Math.floor(x / gridSize) * gridSize,
    y: Math.floor(y / gridSize) * gridSize,
  };
}

/**
 * Snaps a rectangle to grid boundaries.
 * Ensures width and height are multiples of grid size.
 */
export function snapRectToGrid(
  x: number,
  y: number,
  w: number,
  h: number,
  gridSize: number
): { x: number; y: number; w: number; h: number } {
  const snappedX = Math.floor(x / gridSize) * gridSize;
  const snappedY = Math.floor(y / gridSize) * gridSize;

  // Snap width/height to grid, minimum 1 cell
  const snappedW = Math.max(gridSize, Math.round(w / gridSize) * gridSize);
  const snappedH = Math.max(gridSize, Math.round(h / gridSize) * gridSize);

  return { x: snappedX, y: snappedY, w: snappedW, h: snappedH };
}

/**
 * Gets the grid cell coordinates for a point.
 */
export function getGridCell(
  x: number,
  y: number,
  gridSize: number
): { col: number; row: number } {
  return {
    col: Math.floor(x / gridSize),
    row: Math.floor(y / gridSize),
  };
}

/**
 * Converts grid cell coordinates to pixel coordinates.
 */
export function gridCellToPixels(
  col: number,
  row: number,
  gridSize: number
): { x: number; y: number } {
  return {
    x: col * gridSize,
    y: row * gridSize,
  };
}

/**
 * Draws grid cell highlight on hover.
 */
export function drawCellHighlight(
  ctx: CanvasRenderingContext2D,
  col: number,
  row: number,
  gridSize: number,
  color = 'rgba(255, 255, 255, 0.15)'
): void {
  const { x, y } = gridCellToPixels(col, row, gridSize);

  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, y, gridSize, gridSize);
  ctx.restore();
}
EOF
```

---

## Step 2: Update SpriteCanvas to use GridOverlay module

Update the imports and replace inline grid drawing:

```bash
cat > webview/src/components/Canvas/SpriteCanvas.tsx << 'EOF'
import React, { useRef, useEffect, useCallback } from 'react';
import type { ImageInfo, Texture } from '../../types';
import { useCanvasZoom } from '../../hooks';
import { drawGrid as drawGridOverlay } from './GridOverlay';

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
      drawRegions(ctx, texture, selectedRegionName);
    }

    if (selectionRect) {
      drawSelection(ctx, selectionRect);
    }

    ctx.restore();
  }, [image, texture, gridSize, showGrid, selectedRegionName, selectionRect, zoom, pan]);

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
    handlePanStart(e.nativeEvent);
  }, [handlePanStart]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    handlePanMove(e.nativeEvent);
  }, [handlePanMove]);

  const handleMouseUp = useCallback(() => {
    handlePanEnd();
  }, [handlePanEnd]);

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

## Step 3: Update Canvas index to export GridOverlay

```bash
cat > webview/src/components/Canvas/index.ts << 'EOF'
export { SpriteCanvas } from './SpriteCanvas';
export * from './GridOverlay';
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
3. Verify grid overlay displays correctly
4. Toggle grid on/off - verify it appears/disappears
5. Zoom in/out - verify grid lines stay thin (scale-independent)

---

## Step 6: Commit

```bash
git add -A
git commit -m "refactor: extract grid overlay logic into separate module with snap utilities"
```
