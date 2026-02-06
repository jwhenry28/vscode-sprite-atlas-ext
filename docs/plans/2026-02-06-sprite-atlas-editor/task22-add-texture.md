# Task 22: Add Texture Flow

**Files:**
- Modify: `src/atlasEditorProvider.ts` - Handle pickImage message and add texture
- Modify: `webview/src/hooks/useAtlasState.ts` - Add addTexture action
- Modify: `webview/src/App.tsx` - Wire up add texture callback

---

## Step 1: Add addTexture action to state

```bash
# Update webview/src/hooks/useAtlasState.ts to add ADD_TEXTURE action:

# Add to AtlasAction union type:
| { type: 'ADD_TEXTURE'; filename: string }

# Add case in reducer:
case 'ADD_TEXTURE': {
  if (!state.atlas) return state;
  const newTexture: Texture = {
    filename: action.filename,
    frames: {},
  };
  return {
    ...state,
    atlas: {
      ...state.atlas,
      textures: [...state.atlas.textures, newTexture],
    },
    selectedTextureIndex: state.atlas.textures.length, // Select the new texture
  };
}

# Add to AtlasActions interface:
addTexture: (filename: string) => void;

# Add implementation in useAtlasState:
addTexture: useCallback((filename) => {
  dispatch({ type: 'ADD_TEXTURE', filename });
}, []),
```

---

## Step 2: Handle pickImage in extension

```bash
cat > src/atlasEditorProvider.ts << 'EOF'
import * as vscode from 'vscode';
import * as path from 'path';
import type {
  AtlasFile,
  EditorSettings,
  ExtensionMessage,
  WebviewMessage,
  ImageDataMap,
} from './types';
import { isValidAtlasFile, createEmptyAtlas, createTexture } from './types/atlas';
import { resolveRelativePath, getRelativePathFromDocument } from './utils/fileUtils';
import { getLoaderForFile } from './imageLoaders';

export class AtlasEditorProvider implements vscode.CustomTextEditorProvider {
  constructor(private readonly context: vscode.ExtensionContext) {}

  async resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    webviewPanel.webview.options = {
      enableScripts: true,
      localResourceRoots: [
        vscode.Uri.joinPath(this.context.extensionUri, 'dist', 'webview'),
      ],
    };

    webviewPanel.webview.html = this.getWebviewContent(webviewPanel.webview);

    const atlas = this.parseAtlas(document);
    const images = await this.loadAllImages(document, atlas);

    // Combined message handler
    const messageHandler = async (message: WebviewMessage) => {
      switch (message.type) {
        case 'ready':
          this.sendMessage(webviewPanel.webview, {
            type: 'init',
            atlas,
            images,
            settings: this.getSettings(),
          });
          break;

        case 'updateAtlas':
          await this.updateDocument(document, message.atlas);
          break;

        case 'pickImage':
          await this.handlePickImage(document, webviewPanel.webview);
          break;
      }
    };

    webviewPanel.webview.onDidReceiveMessage(
      messageHandler,
      undefined,
      this.context.subscriptions
    );

    const changeSubscription = vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document.uri.toString() === document.uri.toString()) {
        const updatedAtlas = this.parseAtlas(e.document);
        this.sendMessage(webviewPanel.webview, {
          type: 'atlasUpdated',
          atlas: updatedAtlas,
        });
      }
    });

    webviewPanel.onDidDispose(() => {
      changeSubscription.dispose();
    });
  }

  private async handlePickImage(
    document: vscode.TextDocument,
    webview: vscode.Webview
  ): Promise<void> {
    const documentDir = path.dirname(document.uri.fsPath);

    const result = await vscode.window.showOpenDialog({
      canSelectFiles: true,
      canSelectFolders: false,
      canSelectMany: false,
      filters: {
        'Images': ['png', 'jpg', 'jpeg'],
      },
      defaultUri: vscode.Uri.file(documentDir),
      title: 'Select Sprite Sheet Image',
    });

    if (!result || result.length === 0) {
      return;
    }

    const selectedFile = result[0];
    const relativePath = getRelativePathFromDocument(document.uri, selectedFile.fsPath);

    // Load the image
    const loader = getLoaderForFile(selectedFile.fsPath);
    if (!loader) {
      this.sendMessage(webview, {
        type: 'error',
        message: `Unsupported image format: ${path.extname(selectedFile.fsPath)}`,
      });
      return;
    }

    try {
      const imageData = await loader.load(selectedFile.fsPath);

      // Send the image data to webview
      this.sendMessage(webview, {
        type: 'imageLoaded',
        filename: relativePath,
        imageData,
      });

      // The webview will handle adding the texture to the atlas state
      // and triggering an updateAtlas message
    } catch (error) {
      this.sendMessage(webview, {
        type: 'error',
        message: `Failed to load image: ${error}`,
      });
    }
  }

  private getWebviewContent(webview: vscode.Webview): string {
    const scriptUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'dist', 'webview', 'webview.js')
    );
    const styleUri = webview.asWebviewUri(
      vscode.Uri.joinPath(this.context.extensionUri, 'dist', 'webview', 'webview.css')
    );

    const csp = [
      `default-src 'none'`,
      `style-src ${webview.cspSource} 'unsafe-inline'`,
      `script-src ${webview.cspSource}`,
      `img-src ${webview.cspSource} data:`,
    ].join('; ');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="${csp}">
  <link rel="stylesheet" href="${styleUri}">
  <title>Sprite Atlas Editor</title>
</head>
<body>
  <div id="root"></div>
  <script src="${scriptUri}"></script>
</body>
</html>`;
  }

  private parseAtlas(document: vscode.TextDocument): AtlasFile {
    try {
      const content = document.getText();
      if (!content.trim()) {
        return createEmptyAtlas();
      }
      const parsed = JSON.parse(content);
      if (isValidAtlasFile(parsed)) {
        return parsed;
      }
      return createEmptyAtlas();
    } catch {
      return createEmptyAtlas();
    }
  }

  private async loadAllImages(
    document: vscode.TextDocument,
    atlas: AtlasFile
  ): Promise<ImageDataMap> {
    const images: ImageDataMap = {};

    for (const texture of atlas.textures) {
      const imagePath = resolveRelativePath(document.uri, texture.filename);
      const loader = getLoaderForFile(imagePath);

      if (loader) {
        try {
          const imageData = await loader.load(imagePath);
          images[texture.filename] = imageData;
        } catch (error) {
          console.error(`Failed to load image: ${imagePath}`, error);
        }
      }
    }

    return images;
  }

  private getSettings(): EditorSettings {
    const config = vscode.workspace.getConfiguration('spriteAtlas');
    return {
      gridSize: config.get('gridSize', 16),
      showGridByDefault: config.get('showGridByDefault', true),
    };
  }

  private sendMessage(webview: vscode.Webview, message: ExtensionMessage): void {
    webview.postMessage(message);
  }

  private async updateDocument(
    document: vscode.TextDocument,
    atlas: AtlasFile
  ): Promise<void> {
    const edit = new vscode.WorkspaceEdit();
    edit.replace(
      document.uri,
      new vscode.Range(0, 0, document.lineCount, 0),
      JSON.stringify(atlas, null, 2)
    );
    await vscode.workspace.applyEdit(edit);
  }
}
EOF
```

---

## Step 3: Update App to handle imageLoaded and add texture

In `App.tsx`, update the message handler to add texture when image is loaded:

```typescript
case 'imageLoaded':
  // Add the texture to atlas and store image
  actions.addTexture(message.filename);
  actions.setImage(message.filename, message.imageData);
  break;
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
3. Click "+ Add Texture"
4. Select a PNG file
5. Verify:
   - New texture appears in dropdown
   - New texture is auto-selected
   - Image displays on canvas
   - JSON file is updated with new texture entry

---

## Step 6: Commit

```bash
git add -A
git commit -m "feat: implement add texture flow with file picker"
```
