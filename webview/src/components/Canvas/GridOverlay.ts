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
