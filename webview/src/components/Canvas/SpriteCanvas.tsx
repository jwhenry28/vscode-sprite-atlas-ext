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
  showLabels: boolean;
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
  showLabels,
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
  const [hoveredRegion, setHoveredRegion] = useState<string | null>(null);
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 });

  const {
    zoom,
    pan,
    handleWheel,
    handlePanStart,
    handlePanMove,
    handlePanEnd,
    isPanning,
    resetView,
  } = useCanvasZoom({
    imageWidth: image?.width ?? 0,
    imageHeight: image?.height ?? 0,
    containerWidth: containerSize.width,
    containerHeight: containerSize.height,
  });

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

    // Disable image smoothing for crisp pixel art rendering
    ctx.imageSmoothingEnabled = false;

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
      drawRegions(ctx, texture, {
        selectedRegionName,
        hoveredRegionName: hoveredRegion,
        showLabels,
        gridSize,
      });
    }

    // Draw either the active drag selection or the committed selection
    const rectToDraw = selectionState.currentRect || selectionRect;
    if (rectToDraw) {
      drawSelection(ctx, rectToDraw, {}, gridSize);
    }

    ctx.restore();
  }, [image, texture, gridSize, showGrid, showLabels, selectedRegionName, hoveredRegion, selectionRect, selectionState.currentRect, zoom, pan]);

  useEffect(() => {
    requestAnimationFrame(draw);
  }, [draw]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setContainerSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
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
    const isPanAction = e.button === 1 || (e.button === 0 && e.altKey);
    if (isPanAction) {
      handlePanStart(e.nativeEvent);
      return;
    }

    if (e.button !== 0) return;

    const containerRect = container.getBoundingClientRect();
    const imagePoint = screenToImage(e.clientX, e.clientY, containerRect, pan, zoom);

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
  }, [image, texture, pan, zoom, gridSize, handlePanStart, onRegionClick]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const container = containerRef.current;
    if (!container || !image) return;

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
      return;
    }

    // Check for region hover
    if (!texture) return;

    const containerRect = container.getBoundingClientRect();
    const imagePoint = screenToImage(e.clientX, e.clientY, containerRect, pan, zoom);
    const region = findRegionAtPoint(texture, imagePoint.x, imagePoint.y);
    setHoveredRegion(region);
  }, [image, texture, isPanning, selectionState, pan, zoom, gridSize, handlePanMove]);

  const handleMouseUp = useCallback(() => {
    if (isPanning) {
      handlePanEnd();
      return;
    }

    if (!selectionState.isSelecting || !image) return;

    const { rect, newState } = endSelection(selectionState);
    setSelectionState(newState);

    const hasValidRect = rect && rect.w > 0 && rect.h > 0;
    if (!hasValidRect) return;

    const clampedRect = clampToImage(rect!, image.width, image.height);
    onSelectionChange?.(clampedRect);
  }, [isPanning, selectionState, image, handlePanEnd, onSelectionChange]);

  const handleMouseLeave = useCallback(() => {
    setHoveredRegion(null);

    if (isPanning) {
      handlePanEnd();
    }

    if (!selectionState.isSelecting || !image) return;

    const { rect, newState } = endSelection(selectionState);
    setSelectionState(newState);

    const hasValidRect = rect && rect.w > 0 && rect.h > 0;
    if (!hasValidRect) return;

    const clampedRect = clampToImage(rect!, image.width, image.height);
    onSelectionChange?.(clampedRect);
  }, [isPanning, selectionState, image, handlePanEnd, onSelectionChange]);

  const handleDoubleClick = useCallback(() => {
    resetView();
  }, [resetView]);

  let cursor = 'crosshair';
  if (isPanning) {
    cursor = 'grabbing';
  } else if (hoveredRegion) {
    cursor = 'pointer';
  }

  return (
    <div
      ref={containerRef}
      className="sprite-canvas-container"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseLeave}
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
