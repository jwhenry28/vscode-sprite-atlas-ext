import React, { useState, useCallback } from 'react';
import type { Texture } from '../../types';
import { TextureSelector } from './TextureSelector';

interface ToolbarProps {
  textures: Texture[];
  selectedTextureIndex: number;
  showGrid: boolean;
  showLabels: boolean;
  zoom: number;
  gridSize: number;
  onTextureSelect: (index: number) => void;
  onAddTexture: () => void;
  onRemoveTexture: (index: number) => void;
  onToggleGrid: () => void;
  onToggleLabels: () => void;
  onGridSizeChange: (size: number) => void;
}

export function Toolbar({
  textures,
  selectedTextureIndex,
  showGrid,
  showLabels,
  zoom,
  gridSize,
  onTextureSelect,
  onAddTexture,
  onRemoveTexture,
  onToggleGrid,
  onToggleLabels,
  onGridSizeChange,
}: ToolbarProps): React.ReactElement {
  const [showConfirm, setShowConfirm] = useState(false);
  const hasTextures = textures.length > 0;
  const currentTexture = textures[selectedTextureIndex];
  const frameCount = currentTexture ? Object.keys(currentTexture.frames).length : 0;
  const hasFrames = frameCount > 0;

  const handleRemoveClick = useCallback(() => {
    if (!hasFrames) {
      onRemoveTexture(selectedTextureIndex);
      return;
    }
    setShowConfirm(true);
  }, [hasFrames, selectedTextureIndex, onRemoveTexture]);

  const handleConfirmRemove = useCallback(() => {
    onRemoveTexture(selectedTextureIndex);
    setShowConfirm(false);
  }, [selectedTextureIndex, onRemoveTexture]);

  const handleCancelRemove = useCallback(() => {
    setShowConfirm(false);
  }, []);

  const handleGridSizeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value > 0) {
      onGridSizeChange(value);
    }
  }, [onGridSizeChange]);

  return (
    <div className="toolbar">
      <TextureSelector
        textures={textures}
        selectedIndex={selectedTextureIndex}
        onSelect={onTextureSelect}
      />

      <button
        className="toolbar-button"
        onClick={onAddTexture}
        title="Add a new texture from an image file"
      >
        + Add Texture
      </button>

      {hasTextures && (
        <button
          className="toolbar-button toolbar-button-danger"
          onClick={handleRemoveClick}
          title="Remove the current texture"
        >
          Remove
        </button>
      )}

      {showConfirm && (
        <div className="toolbar-confirm">
          <span className="toolbar-confirm-message">
            Remove &quot;{currentTexture?.filename}&quot;? ({frameCount} regions)
          </span>
          <button
            className="toolbar-button toolbar-button-danger"
            onClick={handleConfirmRemove}
          >
            Yes, Remove
          </button>
          <button
            className="toolbar-button"
            onClick={handleCancelRemove}
          >
            Cancel
          </button>
        </div>
      )}

      <div className="toolbar-separator" />

      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={showGrid}
          onChange={onToggleGrid}
        />
        Show Grid
      </label>

      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={showLabels}
          onChange={onToggleLabels}
        />
        Show Labels
      </label>

      <label className="grid-size-label" title="Grid size in pixels for snapping and visualization">
        Grid:
        <input
          type="number"
          className="grid-size-input"
          value={gridSize}
          onChange={handleGridSizeChange}
          min={1}
          max={256}
          step={1}
        />
        px
      </label>

      <span
        className="toolbar-zoom"
        title="Scroll to zoom, middle-click to pan, G to toggle grid"
      >
        Zoom: {Math.round(zoom * 100)}%
      </span>
    </div>
  );
}
