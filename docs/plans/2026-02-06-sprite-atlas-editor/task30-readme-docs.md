# Task 30: README and Documentation

**Files:**
- Create: `README.md`
- Verify: All features documented

---

## Step 1: Create comprehensive README

```bash
cat > README.md << 'EOF'
# Sprite Atlas Editor for VSCode

A visual editor for creating and editing MonoGame.Extended Texture2DAtlas JSON files.

![Screenshot](docs/screenshot.png)

## Features

- **Visual Region Editor**: Click and drag to define sprite regions on your sprite sheet
- **Grid Snapping**: Regions snap to a configurable grid (default 16px)
- **Multi-Texture Support**: Work with multiple sprite sheets in a single atlas
- **Auto-Save**: Changes are automatically saved to the JSON file
- **Zoom & Pan**: Scroll to zoom, middle-click drag to pan
- **Keyboard Shortcuts**: G (toggle grid), Escape (deselect), Delete (remove region)
- **Region Search**: Quickly find regions in large atlases
- **MonoGame.Extended Format**: Outputs valid JSON for Texture2DAtlas

## Installation

### From VSIX

1. Download the latest `.vsix` from [Releases](https://github.com/your-username/vscode-sprite-atlas-editor/releases)
2. In VSCode: Extensions → ⋮ menu → Install from VSIX

### From Source

```bash
git clone https://github.com/your-username/vscode-sprite-atlas-editor.git
cd vscode-sprite-atlas-editor
npm install
npm run compile
```

Press F5 to launch the extension in development mode.

## Usage

### Creating a New Atlas

1. Right-click on a PNG file in the Explorer
2. Select "Create Sprite Atlas"
3. Choose where to save the `.atlas.json` file
4. The editor opens with your sprite sheet loaded

### Opening an Existing Atlas

Double-click any `.atlas.json` file to open it in the visual editor.

### Defining Regions

1. Click and drag on the canvas to select an area
2. Enter a name for the region (e.g., `hero_idle`)
3. Click "Create Region"

### Editing Regions

- Click on a region to select it
- Modify the name or coordinates in the Properties panel
- Click "Update" to save changes

### Controls

| Action | Control |
|--------|---------|
| Zoom | Scroll wheel |
| Pan | Middle-click + drag, or Alt + left-click + drag |
| Reset view | Double-click |
| Toggle grid | G key |
| Deselect | Escape key |
| Delete region | Delete key |

## Settings

| Setting | Default | Description |
|---------|---------|-------------|
| `spriteAtlas.gridSize` | 16 | Grid size in pixels |
| `spriteAtlas.showGridByDefault` | true | Show grid when opening editor |

## Atlas Format

This extension uses the MonoGame.Extended Texture2DAtlas JSON format:

```json
{
  "textures": [
    {
      "filename": "sprites.png",
      "frames": {
        "hero_idle": {
          "frame": {"x": 0, "y": 0, "w": 32, "h": 32}
        },
        "hero_walk": {
          "frame": {"x": 32, "y": 0, "w": 32, "h": 32}
        }
      }
    }
  ],
  "meta": {
    "dataformat": "monogame-extended",
    "version": "1.2"
  }
}
```

## Loading in MonoGame

```csharp
// Load the atlas
var atlas = Content.Load<Texture2DAtlas>("your-atlas");

// Get a sprite region
var heroSprite = atlas.GetRegion("hero_idle");

// Draw the sprite
spriteBatch.Draw(heroSprite, position, Color.White);
```

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## License

MIT License - see [LICENSE](LICENSE) for details.
EOF
```

---

## Step 2: Create placeholder screenshot

```bash
mkdir -p docs
echo "TODO: Add screenshot.png showing the editor in action" > docs/screenshot.png.todo
```

---

## Step 3: Verify README renders correctly

Preview the README in VSCode to ensure formatting is correct.

---

## Step 4: Commit

```bash
git add -A
git commit -m "docs: add comprehensive README with usage instructions"
```

---

## Step 5: Final verification

1. Run all tests: `npm test`
2. Compile: `npm run compile`
3. Package: `vsce package`
4. Install and test the VSIX
5. Verify all documented features work

---

## Step 6: Tag release

```bash
git tag -a v0.1.0 -m "Initial release"
git push origin v0.1.0
```
