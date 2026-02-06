# Sprite Atlas Editor - VSCode Extension Design Document

## Overview

A VSCode extension that provides a visual editor for creating and editing MonoGame.Extended Texture2DAtlas JSON files. Users can load a sprite sheet image, visually define regions by clicking/dragging on a grid, and export to the exact JSON format required by MonoGame.Extended.

---

## Goals

1. **Eliminate manual JSON editing** - No more counting pixels and typing coordinates
2. **Visual feedback** - See all defined regions overlaid on the sprite sheet
3. **Fast workflow** - Grid snapping, click-to-select, keyboard shortcuts
4. **Format correctness** - Always output valid MonoGame.Extended JSON schema
5. **Auto-save** - Changes persist immediately to the JSON file

---

## Target Atlas Format

MonoGame.Extended requires this exact structure:

```json
{
  "textures": [
    {
      "filename": "path/to/spritesheet.png",
      "frames": {
        "sprite_name": {
          "frame": {"x": 0, "y": 0, "w": 32, "h": 32},
          "size": {"w": 32, "h": 32},           // optional
          "offset": {"x": 0, "y": 0},           // optional
          "pivot": {"x": 0.5, "y": 0.5},        // optional
          "rotated": 90                          // optional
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

---

## Architecture

### High-Level Components

```
┌─────────────────────────────────────────────────────────────────┐
│                      VSCode Extension Host                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────┐    ┌──────────────────┐                   │
│  │  Extension Core  │◄──►│  Atlas Document  │                   │
│  │  (TypeScript)    │    │  Provider        │                   │
│  └────────┬─────────┘    └──────────────────┘                   │
│           │                                                      │
│           │ postMessage / onDidReceiveMessage                    │
│           ▼                                                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │                    Webview Panel                          │   │
│  │  ┌────────────────────────┐  ┌────────────────────────┐  │   │
│  │  │     Canvas Viewer      │  │     Properties Panel   │  │   │
│  │  │  - Image display       │  │  - Region name         │  │   │
│  │  │  - Grid overlay        │  │  - Frame x/y/w/h       │  │   │
│  │  │  - Region rectangles   │  │  - Optional fields     │  │   │
│  │  │  - Selection handling  │  │  - Region list         │  │   │
│  │  └────────────────────────┘  └────────────────────────┘  │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
           │                    │
           ▼                    ▼
    ┌─────────────┐      ┌─────────────┐
    │  PNG File   │      │  JSON File  │
    │ (read-only) │      │ (read/write)│
    └─────────────┘      └─────────────┘
```

### Directory Structure

```
vscode-sprite-atlas-ext/
├── package.json                 # Extension manifest
├── tsconfig.json
├── webpack.config.js            # Bundle extension + webview
├── src/
│   ├── extension.ts             # Extension entry point
│   ├── atlasEditorProvider.ts   # Custom editor provider
│   ├── atlasDocument.ts         # Document model
│   ├── imageLoaders/
│   │   ├── IImageLoader.ts      # Interface for image loading
│   │   ├── PngLoader.ts         # PNG implementation
│   │   └── index.ts             # Loader factory
│   ├── types/
│   │   ├── atlas.ts             # Atlas JSON type definitions
│   │   └── messages.ts          # Webview message types
│   └── utils/
│       └── fileUtils.ts         # Path resolution helpers
├── webview/
│   ├── index.html               # Webview HTML shell
│   ├── src/
│   │   ├── index.tsx            # React entry point
│   │   ├── App.tsx              # Main app component
│   │   ├── components/
│   │   │   ├── Canvas/
│   │   │   │   ├── SpriteCanvas.tsx      # Main canvas component
│   │   │   │   ├── GridOverlay.ts        # Grid rendering logic
│   │   │   │   ├── RegionRenderer.ts     # Region rectangle drawing
│   │   │   │   └── SelectionHandler.ts   # Mouse interaction
│   │   │   ├── PropertiesPanel/
│   │   │   │   ├── PropertiesPanel.tsx   # Right sidebar
│   │   │   │   ├── RegionForm.tsx        # Edit region details
│   │   │   │   └── RegionList.tsx        # List of all regions
│   │   │   └── Toolbar/
│   │   │       └── Toolbar.tsx           # Top toolbar (grid size, etc)
│   │   ├── hooks/
│   │   │   ├── useAtlasState.ts          # Atlas data management
│   │   │   ├── useCanvasZoom.ts          # Zoom/pan controls
│   │   │   └── useVSCodeApi.ts           # VSCode messaging
│   │   ├── types/
│   │   │   └── index.ts                  # Shared types
│   │   └── styles/
│   │       └── main.css                  # Styling
│   └── tsconfig.json
├── docs/
│   └── DESIGN.md                # This document
└── test/
    └── ...                      # Tests
```

---

## Core Components

### 1. Extension Core (`src/extension.ts`)

**Responsibilities:**
- Register the custom editor provider for `.atlas.json` files
- Register commands (create new atlas, open atlas for image)
- Handle file system operations

**Activation Events:**
- `onCustomEditor:spriteAtlas.atlasEditor`
- `onCommand:spriteAtlas.createAtlas`
- `onCommand:spriteAtlas.openAtlasForImage`

### 2. Atlas Editor Provider (`src/atlasEditorProvider.ts`)

Implements `vscode.CustomTextEditorProvider`:

```typescript
interface AtlasEditorProvider extends CustomTextEditorProvider {
  resolveCustomTextEditor(
    document: TextDocument,
    webviewPanel: WebviewPanel,
    token: CancellationToken
  ): void;
}
```

**Responsibilities:**
- Create and manage webview panels
- Sync document changes ↔ webview state
- Handle save operations
- Load associated PNG image and send to webview as base64

### 3. Image Loaders (`src/imageLoaders/`)

**Interface:**
```typescript
interface IImageLoader {
  readonly supportedExtensions: string[];
  canLoad(filePath: string): boolean;
  load(filePath: string): Promise<ImageData>;
}

interface ImageData {
  base64: string;      // Data URL for webview display
  width: number;
  height: number;
  format: string;      // 'png', 'jpeg', etc.
}
```

**Implementations:**
- `PngLoader` - Uses `fs` to read PNG, converts to base64 data URL
- Future: `JpegLoader`, `WebpLoader`, etc.

**Factory:**
```typescript
function getLoaderForFile(filePath: string): IImageLoader | null {
  const loaders: IImageLoader[] = [new PngLoader(), /* future loaders */];
  return loaders.find(l => l.canLoad(filePath)) ?? null;
}
```

### 4. Atlas Types (`src/types/atlas.ts`)

```typescript
// Matches MonoGame.Extended JSON schema exactly
interface AtlasFile {
  textures: Texture[];
  meta: AtlasMeta;
}

interface Texture {
  filename: string;
  format?: string;           // e.g., "RGBA8888"
  size?: Dimensions;         // Overall texture size
  frames: Record<string, Frame>;
}

interface Frame {
  frame: Rectangle;          // Required: x, y, w, h
  size?: Dimensions;         // Original size before trimming
  offset?: Point;            // Trim offset
  pivot?: PivotPoint;        // Origin point (0-1 range)
  rotated?: number;          // Degrees (typically 90)
}

interface Rectangle {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Dimensions {
  w: number;
  h: number;
}

interface Point {
  x: number;
  y: number;
}

interface PivotPoint {
  x: number;  // 0-1 range
  y: number;  // 0-1 range
}

interface AtlasMeta {
  dataformat: "monogame-extended";
  version: string;           // "1.2"
  app?: string;              // Optional: tool identifier
}
```

### 5. Message Types (`src/types/messages.ts`)

```typescript
// Extension → Webview
type ExtensionMessage =
  | { type: 'init'; atlas: AtlasFile; images: Map<string, ImageData>; settings: Settings }
  | { type: 'atlasUpdated'; atlas: AtlasFile }
  | { type: 'imageLoaded'; filename: string; imageData: ImageData }
  | { type: 'settingsChanged'; settings: Settings }
  | { type: 'error'; message: string };

interface Settings {
  gridSize: number;
  showGridByDefault: boolean;
}

// Webview → Extension
type WebviewMessage =
  | { type: 'ready' }
  | { type: 'updateAtlas'; atlas: AtlasFile }
  | { type: 'addTexture'; filename: string }       // Request to add new texture
  | { type: 'removeTexture'; index: number }       // Remove texture at index
  | { type: 'addRegion'; textureIndex: number; name: string; frame: Frame }
  | { type: 'updateRegion'; textureIndex: number; name: string; frame: Frame }
  | { type: 'deleteRegion'; textureIndex: number; name: string }
  | { type: 'renameRegion'; textureIndex: number; oldName: string; newName: string }
  | { type: 'pickImage' };                         // Request file picker
```

---

## Webview Components

### 1. App Structure (`webview/src/App.tsx`)

```
┌───────────────────────────────────────────────────────────────────┐
│ Toolbar                                                            │
│ Texture: [spritesheet.png      ▼] [+ Add Texture] [Delete Texture] │
│ [☑ Show Grid] [☑ Show Names] [Zoom: 100%]                          │
├─────────────────────────────────────┬─────────────────────────────┤
│                                     │ Properties Panel             │
│                                     │                              │
│        Sprite Canvas                │ ┌──────────────────────────┐ │
│                                     │ │ Selected: hero_idle      │ │
│   ┌─────┬─────┬─────┐               │ │                          │ │
│   │     │     │     │               │ │ Frame                    │ │
│   ├─────┼─────┼─────┤               │ │ X: [32]  Y: [0]          │ │
│   │█████│     │     │ ◄── selected  │ │ W: [16]  H: [16]         │ │
│   ├─────┼─────┼─────┤               │ │                          │ │
│   │     │     │     │               │ │ ☐ Use Size/Offset        │ │
│   └─────┴─────┴─────┘               │ │ ☐ Use Pivot              │ │
│                                     │ │ ☐ Rotated                │ │
│   [existing regions shown with      │ │                          │ │
│    colored outlines]                │ │ [Delete Region]          │ │
│                                     │ └──────────────────────────┘ │
│                                     │                              │
│                                     │ ──────────────────────────── │
│                                     │ Regions (14)                 │
│                                     │ ┌──────────────────────────┐ │
│                                     │ │ • hero_idle              │ │
│                                     │ │ • hero_walk_0            │ │
│                                     │ │ • hero_walk_1            │ │
│                                     │ │ • enemy_idle             │ │
│                                     │ │ • ...                    │ │
│                                     │ └──────────────────────────┘ │
└─────────────────────────────────────┴─────────────────────────────┘
```

**Texture Selector Dropdown:**
- Lists all textures in `textures[]` array by their `filename`
- Selecting a texture loads that image and shows its frames
- "+ Add Texture" opens file picker to add a new PNG to the atlas
- "Delete Texture" removes current texture (with confirmation if it has frames)

### 2. SpriteCanvas Component

**State:**
- `zoom: number` (1 = 100%)
- `pan: {x, y}` (viewport offset)
- `selection: Rectangle | null` (current selection)
- `hoverCell: {col, row} | null`

**Rendering Layers (bottom to top):**
1. Background (checkerboard for transparency)
2. Sprite sheet image
3. Grid overlay (if enabled)
4. Existing region rectangles (with labels)
5. Current selection rectangle
6. Hover highlight

**Interactions:**
- **Click**: Select single grid cell
- **Click + Drag**: Select rectangular area of cells
- **Scroll**: Zoom in/out (centered on cursor)
- **Middle-click + Drag**: Pan viewport
- **Click on existing region**: Select it for editing

### 3. PropertiesPanel Component

**When no selection:**
- Show "Click on the canvas to select a region"
- Show list of all existing regions

**When creating new region (selection on canvas):**
- Name input (required, must be unique)
- Read-only frame coordinates (from selection)
- Optional fields (collapsed by default):
  - Size (w, h)
  - Offset (x, y)  
  - Pivot (x, y) with presets: Center (0.5, 0.5), Bottom-Center (0.5, 1), etc.
  - Rotated checkbox (90°)
- [Create Region] button

**When existing region selected:**
- Name input (editable, validates uniqueness)
- Frame coordinates (editable)
- Optional fields
- [Delete Region] button

### 4. RegionList Component

- Scrollable list of all region names
- Click to select (highlights on canvas)
- Visual indicator for currently selected
- Search/filter input for large atlases
- Keyboard navigation (↑/↓)

---

## User Workflows

### Workflow 1: Create New Atlas for Existing Image

1. Right-click on `spritesheet.png` in Explorer
2. Select "Create Sprite Atlas"
3. Prompted for atlas filename (default: `atlas.json` in same directory)
4. New JSON file created with one texture entry (the selected PNG), empty frames
5. Editor opens automatically

### Workflow 2: Open Existing Atlas

1. Double-click on `*.atlas.json` file
2. Custom editor opens
3. All images loaded from `textures[].filename` paths
4. First texture selected by default
5. All existing regions for selected texture displayed

### Workflow 3: Add New Texture to Atlas

1. Click "+ Add Texture" in toolbar
2. File picker opens (filtered to PNG files)
3. Select image file
4. New texture entry added to `textures[]` array
5. New texture automatically selected in dropdown
6. Canvas shows the new image (with no regions yet)

### Workflow 4: Switch Between Textures

1. Click texture dropdown in toolbar
2. Select different texture by filename
3. Canvas updates to show that texture's image
4. Region list updates to show that texture's frames

### Workflow 5: Add New Region

1. Ensure correct texture is selected in dropdown
2. Click or drag on canvas to select tiles (snaps to grid)
3. Enter region name in properties panel
4. Optionally set pivot/offset/etc.
5. Click "Create Region" (or press Enter)
6. JSON auto-saves immediately

### Workflow 6: Edit Existing Region

1. Click on highlighted region in canvas (or click name in list)
2. Modify properties in panel
3. Changes auto-save to JSON

### Workflow 7: Delete Region

1. Select region
2. Click "Delete Region" (or press Delete key)
3. Confirm deletion
4. JSON auto-saves

### Workflow 8: Delete Texture

1. Select texture in dropdown
2. Click "Delete Texture" button
3. If texture has frames, confirm deletion
4. Texture removed from `textures[]` array
5. If other textures exist, switch to first one; otherwise show empty state

---

## Technical Details

### Image Loading Strategy

The PNG file is read by the extension host and sent to the webview as a base64 data URL. This avoids CSP issues and works with VSCode's webview security model.

```typescript
// In extension
const imageBuffer = await fs.promises.readFile(imagePath);
const base64 = imageBuffer.toString('base64');
const dataUrl = `data:image/png;base64,${base64}`;
```

### Auto-Save Implementation

Changes are debounced (300ms) and written via the VSCode document model:

```typescript
// In webview
const debouncedSave = useMemo(
  () => debounce((atlas: AtlasFile) => {
    vscode.postMessage({ type: 'updateAtlas', atlas });
  }, 300),
  []
);

// In extension
webview.onDidReceiveMessage((msg) => {
  if (msg.type === 'updateAtlas') {
    const edit = new vscode.WorkspaceEdit();
    edit.replace(
      document.uri,
      new vscode.Range(0, 0, document.lineCount, 0),
      JSON.stringify(msg.atlas, null, 2)
    );
    vscode.workspace.applyEdit(edit);
  }
});
```

### Grid Snapping

When grid is enabled, selections snap to grid boundaries:

```typescript
function snapToGrid(point: Point, gridSize: number): Point {
  return {
    x: Math.floor(point.x / gridSize) * gridSize,
    y: Math.floor(point.y / gridSize) * gridSize,
  };
}
```

### Canvas Rendering Performance

- Use `requestAnimationFrame` for smooth updates
- Only re-render changed layers
- Cache region rectangles as paths
- Use `OffscreenCanvas` for heavy operations if needed

---

## Extension Manifest (`package.json`)

```json
{
  "name": "sprite-atlas-editor",
  "displayName": "Sprite Atlas Editor",
  "description": "Visual editor for MonoGame.Extended sprite atlas files",
  "version": "0.1.0",
  "engines": { "vscode": "^1.74.0" },
  "categories": ["Other"],
  "activationEvents": [],
  "main": "./dist/extension.js",
  "contributes": {
    "customEditors": [
      {
        "viewType": "spriteAtlas.atlasEditor",
        "displayName": "Sprite Atlas Editor",
        "selector": [
          { "filenamePattern": "*.atlas.json" }
        ],
        "priority": "default"
      }
    ],
    "commands": [
      {
        "command": "spriteAtlas.createAtlas",
        "title": "Create Sprite Atlas",
        "category": "Sprite Atlas"
      }
    ],
    "menus": {
      "explorer/context": [
        {
          "command": "spriteAtlas.createAtlas",
          "when": "resourceExtname == .png",
          "group": "navigation"
        }
      ]
    },
    "configuration": {
      "title": "Sprite Atlas Editor",
      "properties": {
        "spriteAtlas.gridSize": {
          "type": "number",
          "default": 16,
          "description": "Grid size (in pixels) for the atlas editor"
        },
        "spriteAtlas.showGridByDefault": {
          "type": "boolean",
          "default": true,
          "description": "Show grid overlay by default"
        }
      }
    }
  }
}
```

---

## Future Enhancements (Out of Scope for v1)

1. **Animation preview** - Play back animation sequences
2. **Import from Aseprite** - Parse Aseprite JSON export and convert
3. **Batch operations** - Select multiple regions, bulk rename
4. **Undo/Redo** - Integrate with VSCode's undo stack
5. **9-slice editor** - Define 9-slice regions for UI elements
6. **Collision shapes** - Define hitboxes alongside sprites
7. **Per-tile grid sizes** - Different grid sizes for different textures

---

## Development Phases

### Phase 1: Core Infrastructure
- [ ] Project setup (TypeScript, webpack, React)
- [ ] Custom editor provider registration
- [ ] Basic webview with image display
- [ ] JSON parsing and type definitions

### Phase 2: Canvas Interaction  
- [ ] Grid overlay rendering
- [ ] Zoom and pan controls
- [ ] Click-to-select grid cells
- [ ] Drag to select rectangular regions

### Phase 3: Region Management
- [ ] Display existing regions as overlays
- [ ] Properties panel UI
- [ ] Create new region flow
- [ ] Edit existing region flow
- [ ] Delete region flow
- [ ] Auto-save to JSON

### Phase 4: Multi-Texture Support
- [ ] Texture selector dropdown
- [ ] Add texture flow (file picker)
- [ ] Remove texture flow
- [ ] Load all images on init
- [ ] Switch canvas/regions when texture changes

### Phase 5: Polish
- [ ] Keyboard shortcuts
- [ ] Region list with search
- [ ] Visual feedback and animations
- [ ] Error handling and validation
- [ ] Settings integration

### Phase 6: Distribution
- [ ] Extension packaging
- [ ] Marketplace publishing
- [ ] Documentation and README

---

## Design Decisions

1. **File association**: Use `*.atlas.json` pattern for explicit opt-in. Default filename when creating from PNG is `atlas.json` in same directory as image.

2. **Multi-texture support**: ✅ Supported in v1. Toolbar has texture dropdown to switch between textures, plus buttons to add/remove textures.

3. **Relative path handling**: Resolve `filename` paths relative to the JSON file's directory.

4. **Grid size persistence**: Use VSCode workspace settings (`spriteAtlas.gridSize`). Single grid size per project - keeps JSON clean and provides consistency across all atlases in a project.
