# Task 23: Remove Texture Flow

**Files:**
- Modify: `webview/src/hooks/useAtlasState.ts` - Add removeTexture action
- Modify: `webview/src/components/Toolbar/Toolbar.tsx` - Add remove button with confirmation
- Modify: `webview/src/App.tsx` - Wire up remove texture callback

---

## Step 1: Add removeTexture action to state

In `webview/src/hooks/useAtlasState.ts`:

```typescript
// Add to AtlasAction union:
| { type: 'REMOVE_TEXTURE'; index: number }

// Add case in reducer:
case 'REMOVE_TEXTURE': {
  if (!state.atlas || state.atlas.textures.length === 0) return state;
  
  const newTextures = state.atlas.textures.filter((_, i) => i !== action.index);
  const newSelectedIndex = Math.min(
    state.selectedTextureIndex,
    Math.max(0, newTextures.length - 1)
  );
  
  return {
    ...state,
    atlas: {
      ...state.atlas,
      textures: newTextures,
    },
    selectedTextureIndex: newSelectedIndex,
    selectedRegionName: null,
    selectionRect: null,
  };
}

// Add to AtlasActions interface:
removeTexture: (index: number) => void;

// Add implementation:
removeTexture: useCallback((index) => {
  dispatch({ type: 'REMOVE_TEXTURE', index });
}, []),
```

---

## Step 2: Update Toolbar with remove button and confirmation

```bash
cat > webview/src/components/Toolbar/Toolbar.tsx << 'EOF'
import React, { useState, useCallback } from 'react';
import type { Texture } from '../../types';
import { TextureSelector } from './TextureSelector';

interface ToolbarProps {
  textures: Texture[];
  selectedTextureIndex: number;
  showGrid: boolean;
  zoom: number;
  onTextureSelect: (index: number) => void;
  onAddTexture: () => void;
  onRemoveTexture: (index: number) => void;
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
  const [showConfirm, setShowConfirm] = useState(false);
  const hasTextures = textures.length > 0;
  const currentTexture = textures[selectedTextureIndex];
  const hasFrames = currentTexture && Object.keys(currentTexture.frames).length > 0;

  const handleRemoveClick = useCallback(() => {
    if (hasFrames) {
      setShowConfirm(true);
    } else {
      onRemoveTexture(selectedTextureIndex);
    }
  }, [hasFrames, selectedTextureIndex, onRemoveTexture]);

  const handleConfirmRemove = useCallback(() => {
    onRemoveTexture(selectedTextureIndex);
    setShowConfirm(false);
  }, [selectedTextureIndex, onRemoveTexture]);

  const handleCancelRemove = useCallback(() => {
    setShowConfirm(false);
  }, []);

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
            Remove "{currentTexture?.filename}"? ({Object.keys(currentTexture?.frames || {}).length} regions)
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

      <span className="toolbar-zoom">
        Zoom: {Math.round(zoom * 100)}%
      </span>
    </div>
  );
}
EOF
```

---

## Step 3: Add toolbar confirm styles

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Toolbar Confirmation */
.toolbar-confirm {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 8px;
  background: rgba(241, 76, 76, 0.1);
  border: 1px solid rgba(241, 76, 76, 0.3);
  border-radius: 4px;
}

.toolbar-confirm-message {
  font-size: 0.9em;
  color: #f14c4c;
}
EOF
```

---

## Step 4: Update App to pass removeTexture

In `App.tsx`, add the handler:

```typescript
const handleRemoveTexture = useCallback((index: number) => {
  actions.removeTexture(index);
}, [actions]);

// In Toolbar props:
onRemoveTexture={handleRemoveTexture}
```

---

## Step 5: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 6: Manual test

1. Open VSCode with the extension (F5)
2. Add a second texture to the atlas
3. Select the new texture
4. Click "Remove" - if no regions, should remove immediately
5. Add a region to a texture
6. Click "Remove" - should show confirmation with region count
7. Click "Cancel" - should dismiss confirmation
8. Click "Remove" again, then "Yes, Remove" - should remove texture
9. Verify JSON file is updated

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: implement remove texture with confirmation for textures with regions"
```
