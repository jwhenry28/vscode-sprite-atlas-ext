# Task 25: Keyboard Shortcuts

**Files:**
- Modify: `webview/src/App.tsx` - Add global keyboard handler
- Modify: `webview/src/components/Canvas/SpriteCanvas.tsx` - Handle canvas-specific keys

---

## Step 1: Add global keyboard handler to App

```bash
# Add keyboard handler effect to App.tsx:

useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    // Ignore if typing in an input
    if (
      e.target instanceof HTMLInputElement ||
      e.target instanceof HTMLTextAreaElement
    ) {
      return;
    }

    switch (e.key) {
      case 'Delete':
      case 'Backspace':
        // Delete selected region
        if (state.selectedRegionName) {
          e.preventDefault();
          // Trigger delete (will show confirmation via PropertiesPanel)
          // For now, just delete directly
          actions.deleteRegion(state.selectedRegionName);
        }
        break;

      case 'Escape':
        // Clear selection
        e.preventDefault();
        actions.selectRegion(null);
        actions.setSelectionRect(null);
        break;

      case 'g':
        // Toggle grid (when not typing)
        if (!e.ctrlKey && !e.metaKey) {
          e.preventDefault();
          actions.toggleGrid();
        }
        break;
    }
  };

  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, [state.selectedRegionName, actions]);
```

---

## Step 2: Add keyboard hints to UI

Update the toolbar zoom section in `Toolbar.tsx`:

```typescript
<span className="toolbar-zoom" title="Scroll to zoom, middle-click to pan, G to toggle grid">
  Zoom: {Math.round(zoom * 100)}%
</span>
```

Add hint text to PropertiesPanel when no selection:

```typescript
<p className="panel-hint">
  Click and drag to select an area, or click an existing region to edit.
</p>
<p className="panel-hint keyboard-hints">
  <strong>Shortcuts:</strong> G = Toggle Grid, Esc = Deselect, Del = Delete
</p>
```

---

## Step 3: Add keyboard hint styles

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Keyboard Hints */
.keyboard-hints {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
  font-size: 0.85em;
}

.keyboard-hints strong {
  display: block;
  margin-bottom: 4px;
}
EOF
```

---

## Step 4: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 5: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json`
3. Press `G` - verify grid toggles
4. Select a region, press `Escape` - verify deselected
5. Select a region, press `Delete` - verify deleted
6. Draw a selection, press `Escape` - verify selection clears
7. Click in name input field, type `g` - verify it types 'g' (not toggle grid)

---

## Step 6: Commit

```bash
git add -A
git commit -m "feat: add keyboard shortcuts (G=grid, Esc=deselect, Del=delete)"
```
