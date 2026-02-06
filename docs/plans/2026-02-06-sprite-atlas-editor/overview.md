# Sprite Atlas Editor - VSCode Extension Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a VSCode extension with a visual editor for creating/editing MonoGame.Extended Texture2DAtlas JSON files.

**Architecture:** Custom text editor provider opens `.atlas.json` files in a React-based webview. The extension host handles file I/O and sends image data as base64 to the webview. The webview renders a zoomable canvas with grid overlay, region rectangles, and a properties panel. Changes auto-save via debounced postMessage back to the extension.

**Tech Stack:** TypeScript, VSCode Extension API, React 18, Webpack 5, HTML5 Canvas

## Tasks

### Phase 1: Core Infrastructure
1. [task01-project-setup.md](./task01-project-setup.md) - Initialize npm, TypeScript, webpack, React, and VSCode extension structure
2. [task02-types.md](./task02-types.md) - Define atlas JSON types and message types for extension↔webview communication
3. [task03-extension-entry.md](./task03-extension-entry.md) - Create extension.ts with activation and command registration
4. [task04-editor-provider.md](./task04-editor-provider.md) - Implement CustomTextEditorProvider for .atlas.json files
5. [task05-image-loader.md](./task05-image-loader.md) - Create PNG loader to convert images to base64 data URLs

### Phase 2: Webview Foundation
6. [task06-webview-shell.md](./task06-webview-shell.md) - Create React entry point, App component, and basic webview HTML
7. [task07-vscode-messaging.md](./task07-vscode-messaging.md) - Implement useVSCodeApi hook for bidirectional messaging
8. [task08-atlas-state.md](./task08-atlas-state.md) - Create useAtlasState hook for managing atlas data

### Phase 3: Canvas Rendering
9. [task09-sprite-canvas.md](./task09-sprite-canvas.md) - Render sprite sheet image on canvas with checkerboard background
10. [task10-canvas-zoom-pan.md](./task10-canvas-zoom-pan.md) - Add zoom (scroll wheel) and pan (middle-click drag) controls
11. [task11-grid-overlay.md](./task11-grid-overlay.md) - Render configurable grid overlay on canvas
12. [task12-region-renderer.md](./task12-region-renderer.md) - Draw existing regions as colored rectangles with labels

### Phase 4: Selection & Interaction
13. [task13-selection-handler.md](./task13-selection-handler.md) - Handle click and drag to select grid cells
14. [task14-region-click-select.md](./task14-region-click-select.md) - Click on existing region to select it

### Phase 5: Properties Panel
15. [task15-properties-panel.md](./task15-properties-panel.md) - Create properties panel layout with region form
16. [task16-create-region.md](./task16-create-region.md) - Implement create region flow (name input → save)
17. [task17-edit-region.md](./task17-edit-region.md) - Implement edit existing region flow
18. [task18-delete-region.md](./task18-delete-region.md) - Implement delete region with confirmation
19. [task19-region-list.md](./task19-region-list.md) - Create scrollable region list with click-to-select

### Phase 6: Auto-Save & Sync
20. [task20-auto-save.md](./task20-auto-save.md) - Implement debounced auto-save via VSCode document model

### Phase 7: Multi-Texture Support
21. [task21-texture-selector.md](./task21-texture-selector.md) - Add texture dropdown to switch between textures
22. [task22-add-texture.md](./task22-add-texture.md) - Implement add texture flow with file picker
23. [task23-remove-texture.md](./task23-remove-texture.md) - Implement remove texture with confirmation

### Phase 8: Commands & Context Menu
24. [task24-create-atlas-command.md](./task24-create-atlas-command.md) - Right-click PNG → Create Sprite Atlas command

### Phase 9: Polish
25. [task25-keyboard-shortcuts.md](./task25-keyboard-shortcuts.md) - Add keyboard shortcuts (Delete, Enter, Escape)
26. [task26-region-search.md](./task26-region-search.md) - Add search/filter to region list
27. [task27-error-handling.md](./task27-error-handling.md) - Add error handling and validation feedback
28. [task28-settings-integration.md](./task28-settings-integration.md) - Read grid size and show grid from VSCode settings

### Phase 10: Distribution
29. [task29-packaging.md](./task29-packaging.md) - Package extension with vsce, create VSIX
30. [task30-readme-docs.md](./task30-readme-docs.md) - Write README with installation and usage instructions

---
