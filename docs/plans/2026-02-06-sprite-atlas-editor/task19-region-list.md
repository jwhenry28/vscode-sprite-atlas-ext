# Task 19: Region List with Click-to-Select

**Files:**
- Create: `webview/src/components/PropertiesPanel/RegionList.tsx`
- Modify: `webview/src/components/PropertiesPanel/PropertiesPanel.tsx` - Use new RegionList
- Modify: `webview/src/components/PropertiesPanel/index.ts` - Export RegionList
- Modify: `webview/src/styles/main.css` - Add enhanced list styles

---

## Step 1: Create enhanced RegionList component

```bash
cat > webview/src/components/PropertiesPanel/RegionList.tsx << 'EOF'
import React, { useCallback, useRef, useEffect } from 'react';

interface RegionListProps {
  regionNames: string[];
  selectedName: string | null;
  onSelect?: (name: string) => void;
}

export function RegionList({
  regionNames,
  selectedName,
  onSelect,
}: RegionListProps): React.ReactElement {
  const listRef = useRef<HTMLUListElement>(null);
  const selectedRef = useRef<HTMLLIElement>(null);

  // Scroll selected item into view
  useEffect(() => {
    if (selectedName && selectedRef.current) {
      selectedRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedName]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!regionNames.length || !onSelect) return;

    const currentIndex = selectedName
      ? regionNames.indexOf(selectedName)
      : -1;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (currentIndex < regionNames.length - 1) {
          onSelect(regionNames[currentIndex + 1]);
        } else if (currentIndex === -1 && regionNames.length > 0) {
          onSelect(regionNames[0]);
        }
        break;

      case 'ArrowUp':
        e.preventDefault();
        if (currentIndex > 0) {
          onSelect(regionNames[currentIndex - 1]);
        }
        break;

      case 'Home':
        e.preventDefault();
        if (regionNames.length > 0) {
          onSelect(regionNames[0]);
        }
        break;

      case 'End':
        e.preventDefault();
        if (regionNames.length > 0) {
          onSelect(regionNames[regionNames.length - 1]);
        }
        break;

      case 'Enter':
      case ' ':
        e.preventDefault();
        if (selectedName) {
          // Already selected, could trigger edit focus
        }
        break;
    }
  }, [regionNames, selectedName, onSelect]);

  if (regionNames.length === 0) {
    return (
      <div className="region-list-empty">
        <p className="panel-hint">No regions defined</p>
        <p className="panel-hint" style={{ marginTop: 4, fontSize: '0.85em' }}>
          Draw a selection on the canvas to create one
        </p>
      </div>
    );
  }

  return (
    <ul
      ref={listRef}
      className="region-list"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      role="listbox"
      aria-label="Regions"
      aria-activedescendant={selectedName ? `region-${selectedName}` : undefined}
    >
      {regionNames.map((name, index) => {
        const isSelected = name === selectedName;
        return (
          <li
            key={name}
            ref={isSelected ? selectedRef : undefined}
            id={`region-${name}`}
            className={`region-list-item ${isSelected ? 'selected' : ''}`}
            onClick={() => onSelect?.(name)}
            role="option"
            aria-selected={isSelected}
            tabIndex={-1}
          >
            <span className="region-list-item-index">{index + 1}</span>
            <span className="region-list-item-name">{name}</span>
          </li>
        );
      })}
    </ul>
  );
}
EOF
```

---

## Step 2: Update PropertiesPanel to use new RegionList

```bash
cat > webview/src/components/PropertiesPanel/PropertiesPanel.tsx << 'EOF'
import React, { useState, useCallback } from 'react';
import type { Frame, Texture } from '../../types';
import { RegionForm } from './RegionForm';
import { RegionList } from './RegionList';

interface PropertiesPanelProps {
  texture: Texture | null;
  selectedRegionName: string | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  onCreateRegion?: (name: string, frame: Frame) => void;
  onUpdateRegion?: (name: string, frame: Frame) => void;
  onDeleteRegion?: (name: string) => void;
  onRenameRegion?: (oldName: string, newName: string) => void;
  onSelectRegion?: (name: string) => void;
  onClearSelection?: () => void;
}

export function PropertiesPanel({
  texture,
  selectedRegionName,
  selectionRect,
  onCreateRegion,
  onUpdateRegion,
  onDeleteRegion,
  onRenameRegion,
  onSelectRegion,
  onClearSelection,
}: PropertiesPanelProps): React.ReactElement {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const selectedFrame = selectedRegionName && texture
    ? texture.frames[selectedRegionName]
    : null;

  const regionNames = texture ? Object.keys(texture.frames) : [];

  const handleCreateRegion = (name: string, frame: Frame) => {
    onCreateRegion?.(name, frame);
  };

  const handleUpdateRegion = (name: string, frame: Frame) => {
    if (selectedRegionName && name !== selectedRegionName) {
      onRenameRegion?.(selectedRegionName, name);
      onUpdateRegion?.(name, frame);
    } else {
      onUpdateRegion?.(name, frame);
    }
  };

  const handleRequestDelete = useCallback(() => {
    setShowDeleteConfirm(true);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (selectedRegionName) {
      onDeleteRegion?.(selectedRegionName);
    }
    setShowDeleteConfirm(false);
  }, [selectedRegionName, onDeleteRegion]);

  const handleCancelDelete = useCallback(() => {
    setShowDeleteConfirm(false);
  }, []);

  const handleDeselect = () => {
    onSelectRegion?.('');
    onClearSelection?.();
    setShowDeleteConfirm(false);
  };

  React.useEffect(() => {
    setShowDeleteConfirm(false);
  }, [selectedRegionName]);

  return (
    <div className="properties-panel">
      <div className="panel-section">
        <h3 className="panel-title">Properties</h3>

        {showDeleteConfirm && selectedRegionName ? (
          <DeleteConfirmation
            regionName={selectedRegionName}
            onConfirm={handleConfirmDelete}
            onCancel={handleCancelDelete}
          />
        ) : selectedFrame && selectedRegionName ? (
          <RegionForm
            mode="edit"
            initialName={selectedRegionName}
            rect={selectedFrame.frame}
            existingNames={regionNames}
            onSubmit={handleUpdateRegion}
            onDelete={handleRequestDelete}
            onCancel={handleDeselect}
          />
        ) : selectionRect ? (
          <RegionForm
            mode="create"
            rect={selectionRect}
            existingNames={regionNames}
            onSubmit={handleCreateRegion}
            onCancel={onClearSelection}
          />
        ) : (
          <p className="panel-hint">
            Click and drag on the canvas to select an area, or click an existing region to edit it
          </p>
        )}
      </div>

      <div className="panel-section panel-section-fill">
        <h4 className="panel-subtitle">Regions ({regionNames.length})</h4>
        <RegionList
          regionNames={regionNames}
          selectedName={selectedRegionName}
          onSelect={onSelectRegion}
        />
      </div>
    </div>
  );
}

interface DeleteConfirmationProps {
  regionName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteConfirmation({
  regionName,
  onConfirm,
  onCancel,
}: DeleteConfirmationProps): React.ReactElement {
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div className="delete-confirmation">
      <p className="delete-confirmation-message">
        Delete region <strong>"{regionName}"</strong>?
      </p>
      <p className="delete-confirmation-warning">
        This action cannot be undone.
      </p>
      <div className="form-actions">
        <button
          type="button"
          className="form-button form-button-danger"
          onClick={onConfirm}
        >
          Delete
        </button>
        <button
          ref={cancelRef}
          type="button"
          className="form-button"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
EOF
```

---

## Step 3: Update PropertiesPanel index

```bash
cat > webview/src/components/PropertiesPanel/index.ts << 'EOF'
export { PropertiesPanel } from './PropertiesPanel';
export { RegionForm } from './RegionForm';
export { RegionList } from './RegionList';
EOF
```

---

## Step 4: Add enhanced list styles

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Enhanced Region List */
.region-list-empty {
  padding: 12px 0;
  text-align: center;
}

.region-list:focus {
  outline: 1px solid var(--focus-border);
  outline-offset: -1px;
}

.region-list-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.region-list-item-index {
  min-width: 24px;
  text-align: right;
  opacity: 0.5;
  font-size: 0.85em;
  font-family: monospace;
}

.region-list-item-name {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.region-list-item.selected .region-list-item-index {
  opacity: 0.8;
}
EOF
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
2. Open `atlas.json`
3. Verify region list shows numbered items
4. Click on a region - verify:
   - Canvas highlights it
   - List item is highlighted
   - Properties form shows
5. Click the region list area to focus it
6. Press Arrow Down - verify next region selects
7. Press Arrow Up - verify previous region selects
8. Press Home - verify first region selects
9. Press End - verify last region selects
10. Select a region, then select another - verify selected item scrolls into view

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: add enhanced region list with keyboard navigation and scroll-into-view"
```
