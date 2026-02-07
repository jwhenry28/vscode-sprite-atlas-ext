/**
 * Selection handling utilities for the sprite canvas.
 * Handles click and drag to select grid cells.
 */

import { snapToGrid } from './GridOverlay';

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
