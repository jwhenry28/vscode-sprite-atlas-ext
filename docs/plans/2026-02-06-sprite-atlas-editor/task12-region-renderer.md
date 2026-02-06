# Task 12: Region Renderer Module

**Files:**
- Create: `webview/src/components/Canvas/RegionRenderer.ts`
- Modify: `webview/src/components/Canvas/SpriteCanvas.tsx` - Use RegionRenderer module
- Modify: `webview/src/components/Canvas/index.ts` - Export RegionRenderer

---

## Step 1: Create RegionRenderer module

Extract region drawing logic into its own module:

```bash
cat > webview/src/components/Canvas/RegionRenderer.ts << 'EOF'
/**
 * Region rendering utilities for the sprite canvas.
 */

import type { Texture, Frame } from '../../types';

export interface RegionStyle {
  fillColor: string;
  strokeColor: string;
  labelColor: string;
}

export interface RegionRenderOptions {
  selectedRegionName: string | null;
  showLabels?: boolean;
  normalStyle?: RegionStyle;
  selectedStyle?: RegionStyle;
}

const DEFAULT_NORMAL_STYLE: RegionStyle = {
  fillColor: 'rgba(255, 255, 255, 0.1)',
  strokeColor: 'rgba(255, 255, 255, 0.5)',
  labelColor: 'rgba(255, 255, 255, 0.8)',
};

const DEFAULT_SELECTED_STYLE: RegionStyle = {
  fillColor: 'rgba(0, 122, 204, 0.3)',
  strokeColor: '#007acc',
  labelColor: '#ffffff',
};

/**
 * Draws all regions from a texture onto the canvas.
 */
export function drawRegions(
  ctx: CanvasRenderingContext2D,
  texture: Texture,
  options: RegionRenderOptions
): void {
  const {
    selectedRegionName,
    showLabels = true,
    normalStyle = DEFAULT_NORMAL_STYLE,
    selectedStyle = DEFAULT_SELECTED_STYLE,
  } = options;

  const scale = ctx.getTransform().a;
  const lineWidth = 2 / scale;

  // Draw non-selected regions first, then selected on top
  const entries = Object.entries(texture.frames);
  const sortedEntries = entries.sort(([a], [b]) => {
    if (a === selectedRegionName) return 1;
    if (b === selectedRegionName) return -1;
    return 0;
  });

  for (const [name, frameData] of sortedEntries) {
    const isSelected = name === selectedRegionName;
    const style = isSelected ? selectedStyle : normalStyle;

    drawRegion(ctx, name, frameData, style, lineWidth, showLabels);
  }
}

/**
 * Draws a single region rectangle with optional label.
 */
export function drawRegion(
  ctx: CanvasRenderingContext2D,
  name: string,
  frame: Frame,
  style: RegionStyle,
  lineWidth: number,
  showLabel: boolean
): void {
  const { x, y, w, h } = frame.frame;

  ctx.save();

  // Fill
  ctx.fillStyle = style.fillColor;
  ctx.fillRect(x, y, w, h);

  // Border
  ctx.strokeStyle = style.strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.strokeRect(x, y, w, h);

  // Label
  if (showLabel) {
    const scale = ctx.getTransform().a;
    const fontSize = Math.max(10, 12 / scale);
    ctx.font = `${fontSize}px sans-serif`;
    ctx.fillStyle = style.labelColor;

    // Text shadow for better readability
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 2 / scale;
    ctx.shadowOffsetX = 1 / scale;
    ctx.shadowOffsetY = 1 / scale;
    ctx.fillText(name, x + 2 / scale, y + fontSize + 2 / scale);
    ctx.restore();
  }

  ctx.restore();
}

/**
 * Draws the current selection rectangle (new region being created).
 */
export function drawSelection(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  style: {
    fillColor?: string;
    strokeColor?: string;
  } = {}
): void {
  const {
    fillColor = 'rgba(0, 200, 100, 0.3)',
    strokeColor = '#00c864',
  } = style;

  const scale = ctx.getTransform().a;
  const lineWidth = 2 / scale;
  const dashSize = 5 / scale;
  const gapSize = 3 / scale;

  ctx.save();

  // Fill
  ctx.fillStyle = fillColor;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

  // Dashed border
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash([dashSize, gapSize]);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.setLineDash([]);

  // Dimensions label
  const fontSize = Math.max(10, 12 / scale);
  ctx.font = `${fontSize}px sans-serif`;
  ctx.fillStyle = strokeColor;
  const label = `${rect.w} × ${rect.h}`;
  const labelY = rect.y + rect.h + fontSize + 4 / scale;
  ctx.fillText(label, rect.x, labelY);

  ctx.restore();
}

/**
 * Finds which region (if any) contains a given point.
 */
export function findRegionAtPoint(
  texture: Texture,
  x: number,
  y: number
): string | null {
  // Check in reverse order (later entries on top)
  const entries = Object.entries(texture.frames).reverse();

  for (const [name, frameData] of entries) {
    const { x: rx, y: ry, w, h } = frameData.frame;
    if (x >= rx && x < rx + w && y >= ry && y < ry + h) {
      return name;
    }
  }

  return null;
}

/**
 * Checks if two rectangles overlap.
 */
export function rectanglesOverlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number }
): boolean {
  return !(
    a.x + a.w <= b.x ||
    b.x + b.w <= a.x ||
    a.y + a.h <= b.y ||
    b.y + b.h <= a.y
  );
}
EOF
```

---

## Step 2: Update SpriteCanvas to use RegionRenderer module

```bash
cat > webview/src/components/Canvas/SpriteCanvas.tsx << 'EOF'
import React, { useRef, useEffect, useCallback } from 'react';
import type { ImageInfo, Texture } from '../../types';
import { useCanvasZoom } from '../../hooks';
import { drawGrid as drawGridOverlay } from './GridOverlay';
import { drawRegions, drawSelection } from './RegionRenderer';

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
      drawRegions(ctx, texture, { selectedRegionName });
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
EOF
```

---

## Step 3: Update Canvas index exports

```bash
cat > webview/src/components/Canvas/index.ts << 'EOF'
export { SpriteCanvas } from './SpriteCanvas';
export * from './GridOverlay';
export * from './RegionRenderer';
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
3. Verify all existing regions display with labels
4. Click a region in the list - verify it highlights with blue color
5. Verify labels have shadow for readability
6. Zoom in - verify labels stay readable

---

## Step 6: Commit

```bash
git add -A
git commit -m "refactor: extract region rendering into separate module with hit testing"
```
