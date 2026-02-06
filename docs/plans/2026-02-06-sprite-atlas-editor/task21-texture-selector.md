# Task 21: Texture Selector Dropdown

**Files:**
- Create: `webview/src/components/Toolbar/Toolbar.tsx`
- Create: `webview/src/components/Toolbar/TextureSelector.tsx`
- Create: `webview/src/components/Toolbar/index.ts`
- Modify: `webview/src/components/index.ts`
- Modify: `webview/src/App.tsx` - Use Toolbar component

---

## Step 1: Create TextureSelector component

```bash
mkdir -p webview/src/components/Toolbar
cat > webview/src/components/Toolbar/TextureSelector.tsx << 'EOF'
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
        disabled={disabled || textures.length === 0}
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
EOF
```

---

## Step 2: Create Toolbar component

```bash
cat > webview/src/components/Toolbar/Toolbar.tsx << 'EOF'
import React from 'react';
import type { Texture } from '../../types';
import { TextureSelector } from './TextureSelector';

interface ToolbarProps {
  textures: Texture[];
  selectedTextureIndex: number;
  showGrid: boolean;
  zoom: number;
  onTextureSelect: (index: number) => void;
  onAddTexture: () => void;
  onRemoveTexture?: () => void;
  onToggleGrid: () => void;
}

export function Toolbar({
  textures,
  selectedTextureIndex,
  showGrid,
  zoom,
  onTextureSelect,
  onAddTexture,
  onRemoveTexture,
  onToggleGrid,
}: ToolbarProps): React.ReactElement {
  const hasTextures = textures.length > 0;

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

      {hasTextures && onRemoveTexture && (
        <button
          className="toolbar-button toolbar-button-danger"
          onClick={onRemoveTexture}
          title="Remove the current texture"
        >
          Remove
        </button>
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

      <span className="toolbar-zoom">
        Zoom: {Math.round(zoom * 100)}%
      </span>
    </div>
  );
}
EOF
```

---

## Step 3: Create barrel exports

```bash
cat > webview/src/components/Toolbar/index.ts << 'EOF'
export { Toolbar } from './Toolbar';
export { TextureSelector } from './TextureSelector';
EOF
```

---

## Step 4: Update components index

```bash
cat > webview/src/components/index.ts << 'EOF'
export { SpriteCanvas } from './Canvas';
export { PropertiesPanel } from './PropertiesPanel';
export { Toolbar } from './Toolbar';
EOF
```

---

## Step 5: Add toolbar styles

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Toolbar Enhancements */
.toolbar-label {
  opacity: 0.9;
}

.toolbar-select {
  min-width: 150px;
  max-width: 250px;
}

.toolbar-button {
  padding: 4px 10px;
  background: var(--button-bg);
  color: var(--button-fg);
  border: none;
  border-radius: 3px;
  cursor: pointer;
  font-size: 0.9em;
}

.toolbar-button:hover {
  background: var(--button-hover);
}

.toolbar-button-danger {
  background: transparent;
  color: #f14c4c;
  border: 1px solid #f14c4c;
}

.toolbar-button-danger:hover {
  background: rgba(241, 76, 76, 0.1);
}

.toolbar-separator {
  width: 1px;
  height: 20px;
  background: var(--border);
  margin: 0 4px;
}

.toolbar-zoom {
  margin-left: auto;
  opacity: 0.7;
  font-size: 0.9em;
}

.texture-selector {
  display: flex;
  align-items: center;
  gap: 8px;
}
EOF
```

---

## Step 6: Update App to use Toolbar

```bash
# Update the toolbar section in App.tsx to use the new Toolbar component
# The full App.tsx was already updated in task20, just need to swap the toolbar section
```

Update `webview/src/App.tsx` to import and use `Toolbar`:

```typescript
import { SpriteCanvas, PropertiesPanel, Toolbar } from './components';

// In the return statement, replace the toolbar div with:
<Toolbar
  textures={state.atlas?.textures ?? []}
  selectedTextureIndex={state.selectedTextureIndex}
  showGrid={state.showGrid}
  zoom={zoom}
  onTextureSelect={actions.selectTexture}
  onAddTexture={handleAddTexture}
  onToggleGrid={actions.toggleGrid}
/>
```

---

## Step 7: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 8: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json`
3. Verify toolbar shows texture dropdown with "sprites.png"
4. Verify "+ Add Texture" button exists
5. Verify "Show Grid" checkbox works
6. Verify zoom percentage displays

---

## Step 9: Commit

```bash
git add -A
git commit -m "feat: add Toolbar component with TextureSelector"
```
