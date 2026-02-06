# Task 18: Delete Region with Confirmation

**Files:**
- Modify: `webview/src/components/PropertiesPanel/PropertiesPanel.tsx` - Add confirmation dialog

---

## Step 1: Add confirmation before delete

Update the delete handler in PropertiesPanel to show a confirmation:

```bash
cat > webview/src/components/PropertiesPanel/PropertiesPanel.tsx << 'EOF'
import React, { useState, useCallback } from 'react';
import type { Frame, Texture } from '../../types';
import { RegionForm } from './RegionForm';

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

  // Close confirmation when selection changes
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
  // Focus the cancel button on mount for safety
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  // Handle escape to cancel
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

interface RegionListProps {
  regionNames: string[];
  selectedName: string | null;
  onSelect?: (name: string) => void;
}

function RegionList({ regionNames, selectedName, onSelect }: RegionListProps): React.ReactElement {
  if (regionNames.length === 0) {
    return <p className="panel-hint">No regions defined</p>;
  }

  return (
    <ul className="region-list">
      {regionNames.map((name) => (
        <li
          key={name}
          className={`region-list-item ${name === selectedName ? 'selected' : ''}`}
          onClick={() => onSelect?.(name)}
        >
          {name}
        </li>
      ))}
    </ul>
  );
}
EOF
```

---

## Step 2: Add confirmation styles to main.css

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Delete Confirmation */
.delete-confirmation {
  margin-top: 8px;
  padding: 12px;
  background: rgba(196, 43, 28, 0.1);
  border: 1px solid rgba(196, 43, 28, 0.3);
  border-radius: 4px;
}

.delete-confirmation-message {
  margin-bottom: 8px;
}

.delete-confirmation-warning {
  font-size: 0.85em;
  opacity: 0.8;
  margin-bottom: 12px;
}
EOF
```

---

## Step 3: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 4: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json`
3. Click on an existing region
4. Click "Delete" button
5. Verify confirmation dialog appears with:
   - Region name shown
   - Warning message
   - Delete and Cancel buttons
   - Cancel is focused by default
6. Press Escape - verify confirmation is cancelled
7. Click Delete again, then click Cancel button - verify cancelled
8. Click Delete again, then click Delete in confirmation - verify:
   - Region is removed from canvas
   - Region is removed from list
   - Properties panel shows hint text

---

## Step 5: Commit

```bash
git add -A
git commit -m "feat: add delete confirmation dialog for regions"
```
