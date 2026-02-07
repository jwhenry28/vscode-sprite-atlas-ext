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
  hoveredRegionName?: string | null;
  showLabels?: boolean;
  normalStyle?: RegionStyle;
  selectedStyle?: RegionStyle;
  hoverStyle?: RegionStyle;
  gridSize?: number;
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

const DEFAULT_HOVER_STYLE: RegionStyle = {
  fillColor: 'rgba(255, 255, 255, 0.2)',
  strokeColor: 'rgba(255, 255, 255, 0.8)',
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
    hoveredRegionName,
    showLabels = true,
    normalStyle = DEFAULT_NORMAL_STYLE,
    selectedStyle = DEFAULT_SELECTED_STYLE,
    hoverStyle = DEFAULT_HOVER_STYLE,
    gridSize = 16,
  } = options;

  const scale = ctx.getTransform().a;
  const lineWidth = 2 / scale;

  // Draw non-selected regions first, then hovered, then selected on top
  const entries = Object.entries(texture.frames);
  const sortedEntries = entries.sort(([a], [b]) => {
    if (a === selectedRegionName) return 1;
    if (b === selectedRegionName) return -1;
    if (a === hoveredRegionName) return 1;
    if (b === hoveredRegionName) return -1;
    return 0;
  });

  for (const [name, frameData] of sortedEntries) {
    const isSelected = name === selectedRegionName;
    const isHovered = name === hoveredRegionName && !isSelected;

    let style = normalStyle;
    if (isSelected) {
      style = selectedStyle;
    } else if (isHovered) {
      style = hoverStyle;
    }

    drawRegion(ctx, name, frameData, style, lineWidth, showLabels, gridSize);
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
  showLabel: boolean,
  gridSize: number = 16
): void {
  const { x, y, w, h } = frame.frame;

  ctx.save();

  ctx.fillStyle = style.fillColor;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = style.strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.strokeRect(x, y, w, h);

  if (showLabel) {
    const scale = ctx.getTransform().a;
    // Font size proportional to grid size, but clamped to reasonable range
    // At zoom 1: font is ~30% of grid size, min 6px, max 10px
    const baseFontSize = Math.min(Math.max(gridSize * 0.3, 6), 10);
    const fontSize = Math.max(5, baseFontSize / scale);
    ctx.font = `${fontSize}px sans-serif`;
    ctx.fillStyle = style.labelColor;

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
  } = {},
  gridSize: number = 16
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

  ctx.fillStyle = fillColor;
  ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.setLineDash([dashSize, gapSize]);
  ctx.strokeRect(rect.x, rect.y, rect.w, rect.h);
  ctx.setLineDash([]);

  // Font size proportional to grid size, but clamped to reasonable range
  const baseFontSize = Math.min(Math.max(gridSize * 0.3, 6), 10);
  const fontSize = Math.max(5, baseFontSize / scale);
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
  const entries = Object.entries(texture.frames).reverse();

  for (const [name, frameData] of entries) {
    const { x: rx, y: ry, w, h } = frameData.frame;
    const withinBounds = x >= rx && x < rx + w && y >= ry && y < ry + h;
    if (withinBounds) {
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
