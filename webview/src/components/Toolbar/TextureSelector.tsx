import React from 'react';
import type { Texture } from '../../types';

interface TextureSelectorProps {
  textures: Texture[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  disabled?: boolean;
}

export function TextureSelector({
  textures,
  selectedIndex,
  onSelect,
  disabled,
}: TextureSelectorProps): React.ReactElement {
  const isDisabled = disabled || textures.length === 0;

  return (
    <div className="texture-selector">
      <label htmlFor="texture-select" className="toolbar-label">
        Texture:
      </label>
      <select
        id="texture-select"
        className="toolbar-select"
        value={selectedIndex}
        onChange={(e) => onSelect(parseInt(e.target.value, 10))}
        disabled={isDisabled}
      >
        {textures.length === 0 ? (
          <option value={0}>No textures</option>
        ) : (
          textures.map((texture, index) => (
            <option key={texture.filename} value={index}>
              {texture.filename}
            </option>
          ))
        )}
      </select>
    </div>
  );
}
