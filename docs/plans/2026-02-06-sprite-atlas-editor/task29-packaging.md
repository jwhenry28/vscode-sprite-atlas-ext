# Task 29: Extension Packaging

**Files:**
- Create: `.vscodeignore`
- Modify: `package.json` - Add publisher, repository, icon
- Create: `CHANGELOG.md`
- Create: `LICENSE`

---

## Step 1: Create .vscodeignore

```bash
cat > .vscodeignore << 'EOF'
.vscode/**
.git/**
.gitignore
node_modules/**
src/**
webview/src/**
webview/tsconfig.json
*.ts
*.tsx
**/*.map
.eslintrc*
jest.config.js
tsconfig.json
webpack.config.js
docs/**
test/**
.pi/**
*.vsix
EOF
```

---

## Step 2: Update package.json with publishing metadata

Add these fields to package.json:

```json
{
  "publisher": "your-publisher-id",
  "repository": {
    "type": "git",
    "url": "https://github.com/your-username/vscode-sprite-atlas-editor"
  },
  "icon": "icon.png",
  "galleryBanner": {
    "color": "#1e1e1e",
    "theme": "dark"
  },
  "keywords": [
    "sprite",
    "atlas",
    "texture",
    "monogame",
    "game development",
    "pixel art"
  ],
  "license": "MIT"
}
```

---

## Step 3: Create CHANGELOG.md

```bash
cat > CHANGELOG.md << 'EOF'
# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-02-06

### Added
- Initial release
- Visual editor for MonoGame.Extended Texture2DAtlas JSON files
- Grid overlay with configurable grid size
- Zoom and pan controls (scroll wheel, middle-click drag)
- Click and drag to select regions
- Region list with search/filter
- Auto-save changes to JSON
- Create atlas from PNG context menu
- Multi-texture support
- Keyboard shortcuts (G=grid, Esc=deselect, Del=delete)
EOF
```

---

## Step 4: Create LICENSE

```bash
cat > LICENSE << 'EOF'
MIT License

Copyright (c) 2026 Your Name

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
EOF
```

---

## Step 5: Create placeholder icon

For now, create a placeholder. Replace with actual 128x128 PNG icon later:

```bash
# Placeholder - create a simple icon or use a tool to generate one
echo "TODO: Add 128x128 icon.png" > icon.png.todo
```

---

## Step 6: Install vsce

```bash
npm install -g @vscode/vsce
```

---

## Step 7: Package the extension

```bash
# First, ensure everything is compiled
npm run compile

# Package
vsce package
```

Expected: Creates `sprite-atlas-editor-0.1.0.vsix`

---

## Step 8: Test the packaged extension

```bash
# Install the VSIX in VSCode
code --install-extension sprite-atlas-editor-0.1.0.vsix

# Or: In VSCode, Extensions view → ⋮ menu → Install from VSIX
```

Verify all features work in the installed extension.

---

## Step 9: Commit

```bash
git add -A
git commit -m "chore: add packaging configuration for VSIX distribution"
```
