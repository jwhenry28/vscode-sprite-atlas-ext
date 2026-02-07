import { useState, useCallback, useRef, useEffect } from 'react';

interface ZoomState {
  zoom: number;
  pan: { x: number; y: number };
}

interface UseCanvasZoomOptions {
  minZoom?: number;
  maxZoom?: number;
  zoomStep?: number;
  imageWidth?: number;
  imageHeight?: number;
  containerWidth?: number;
  containerHeight?: number;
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
  imageWidth: 0,
  imageHeight: 0,
  containerWidth: 0,
  containerHeight: 0,
};

/**
 * Calculate the zoom level that fits the image exactly within the container bounds.
 * Returns 1 if image or container dimensions are not available.
 */
function calculateFitZoom(imageWidth: number, imageHeight: number, containerWidth: number, containerHeight: number): number {
  if (!imageWidth || !imageHeight || !containerWidth || !containerHeight) {
    return 1;
  }

  const scaleX = containerWidth / imageWidth;
  const scaleY = containerHeight / imageHeight;
  return Math.min(scaleX, scaleY);
}

export function useCanvasZoom(options: UseCanvasZoomOptions = {}): UseCanvasZoomResult {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  const [zoom, setZoomState] = useState(1);
  const [pan, setPanState] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);

  const panStartRef = useRef<{ x: number; y: number } | null>(null);
  const panOriginRef = useRef({ x: 0, y: 0 });
  const lastFitZoomRef = useRef(1);

  const setZoom = useCallback((newZoom: number) => {
    setZoomState(Math.max(opts.minZoom, Math.min(opts.maxZoom, newZoom)));
  }, [opts.minZoom, opts.maxZoom]);

  const setPan = useCallback((newPan: { x: number; y: number }) => {
    setPanState(newPan);
  }, []);

  const resetView = useCallback(() => {
    // Calculate zoom to fit image exactly in bounds
    const fitZoom = calculateFitZoom(opts.imageWidth, opts.imageHeight, opts.containerWidth, opts.containerHeight);
    lastFitZoomRef.current = fitZoom;

    setZoomState(fitZoom);

    // Center the image in the container
    if (opts.imageWidth && opts.imageHeight && opts.containerWidth && opts.containerHeight) {
      const scaledWidth = opts.imageWidth * fitZoom;
      const scaledHeight = opts.imageHeight * fitZoom;
      const panX = (opts.containerWidth - scaledWidth) / 2;
      const panY = (opts.containerHeight - scaledHeight) / 2;
      setPanState({ x: panX, y: panY });
    } else {
      setPanState({ x: 0, y: 0 });
    }
  }, [opts.imageWidth, opts.imageHeight, opts.containerWidth, opts.containerHeight]);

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

  // Auto-reset view when image or container dimensions change
  useEffect(() => {
    const fitZoom = calculateFitZoom(opts.imageWidth, opts.imageHeight, opts.containerWidth, opts.containerHeight);
    // Only auto-reset if we have valid dimensions and the zoom hasn't been manually changed
    if (opts.imageWidth && opts.imageHeight && opts.containerWidth && opts.containerHeight) {
      if (fitZoom !== lastFitZoomRef.current) {
        lastFitZoomRef.current = fitZoom;
        setZoomState(fitZoom);

        // Center the image
        const scaledWidth = opts.imageWidth * fitZoom;
        const scaledHeight = opts.imageHeight * fitZoom;
        const panX = (opts.containerWidth - scaledWidth) / 2;
        const panY = (opts.containerHeight - scaledHeight) / 2;
        setPanState({ x: panX, y: panY });
      }
    }
  }, [opts.imageWidth, opts.imageHeight, opts.containerWidth, opts.containerHeight]);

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
