# Task 28: VSCode Settings Integration

**Files:**
- Modify: `src/atlasEditorProvider.ts` - Watch for settings changes
- Verify: Settings already sent in init message
- Verify: Webview already reads from settings state

---

## Step 1: Add settings change listener in provider

```bash
# Update src/atlasEditorProvider.ts to watch for configuration changes:

# In resolveCustomTextEditor, add after the change subscription:

const configSubscription = vscode.workspace.onDidChangeConfiguration((e) => {
  if (e.affectsConfiguration('spriteAtlas')) {
    this.sendMessage(webviewPanel.webview, {
      type: 'settingsChanged',
      settings: this.getSettings(),
    });
  }
});

webviewPanel.onDidDispose(() => {
  changeSubscription.dispose();
  configSubscription.dispose();
});
```

---

## Step 2: Handle settings changes in webview

The webview already handles `settingsChanged` messages in the App message handler:

```typescript
case 'settingsChanged':
  actions.setSettings(message.settings);
  break;
```

And the grid size is read from settings:
```typescript
const gridSize = state.settings?.gridSize ?? 16;
```

---

## Step 3: Verify grid size applies to new selections

When grid size changes, new selections should snap to the new grid. The current implementation already uses `state.settings.gridSize` passed to SpriteCanvas.

---

## Step 4: Add setting for show names on regions (optional enhancement)

Add to `package.json` contributes.configuration:

```json
{
  "spriteAtlas.showRegionNames": {
    "type": "boolean",
    "default": true,
    "description": "Show region names as labels on the canvas"
  }
}
```

Update EditorSettings type and getSettings to include this.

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
3. Open Settings (Ctrl+,)
4. Search for "sprite atlas"
5. Change grid size from 16 to 32
6. Verify grid updates immediately in the editor
7. Draw a new selection - verify it snaps to 32px grid
8. Toggle "Show Grid By Default" - verify change applies to new editors

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: add live settings change listener for grid size"
```
