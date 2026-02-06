# Task 04: Custom Text Editor Provider

**Files:**
- Modify: `src/atlasEditorProvider.ts`
- Create: `src/utils/fileUtils.ts`
- Create: `webview/index.html`
- Test: `src/__tests__/atlasEditorProvider.test.ts`

---

## Step 1: Write test for editor provider

```bash
cat > src/__tests__/atlasEditorProvider.test.ts << 'EOF'
import * as vscode from 'vscode';
import { AtlasEditorProvider } from '../atlasEditorProvider';

// Mock vscode module
jest.mock('vscode', () => ({
  Uri: {
    joinPath: jest.fn((base, ...paths) => ({
      fsPath: `${base.fsPath}/${paths.join('/')}`,
      with: jest.fn().mockReturnThis(),
    })),
    file: jest.fn((path) => ({ fsPath: path })),
  },
  workspace: {
    getConfiguration: jest.fn(() => ({
      get: jest.fn((key: string) => {
        if (key === 'gridSize') return 16;
        if (key === 'showGridByDefault') return true;
        return undefined;
      }),
    })),
  },
  ViewColumn: { One: 1 },
}), { virtual: true });

describe('AtlasEditorProvider', () => {
  let provider: AtlasEditorProvider;
  let mockContext: vscode.ExtensionContext;

  beforeEach(() => {
    mockContext = {
      extensionUri: { fsPath: '/ext' } as vscode.Uri,
    } as vscode.ExtensionContext;
    provider = new AtlasEditorProvider(mockContext);
  });

  describe('getWebviewContent', () => {
    it('returns HTML with correct script and style paths', () => {
      const mockWebview = {
        asWebviewUri: jest.fn((uri) => `vscode-resource:${uri.fsPath}`),
        cspSource: 'vscode-webview:',
      } as unknown as vscode.Webview;

      // Access private method for testing via any
      const html = (provider as any).getWebviewContent(mockWebview);

      expect(html).toContain('vscode-resource:/ext/dist/webview/webview.js');
      expect(html).toContain('vscode-resource:/ext/dist/webview/webview.css');
      expect(html).toContain('Content-Security-Policy');
    });
  });

  describe('getSettings', () => {
    it('reads grid size from configuration', () => {
      const settings = (provider as any).getSettings();
      
      expect(settings.gridSize).toBe(16);
      expect(settings.showGridByDefault).toBe(true);
    });
  });
});
EOF
```

---

## Step 2: Run test to verify it fails

Run:
```bash
npm test -- src/__tests__/atlasEditorProvider.test.ts
```

Expected: FAIL - getWebviewContent is not a function (method doesn't exist yet)

---

## Step 3: Create file utilities

```bash
mkdir -p src/utils
cat > src/utils/fileUtils.ts << 'EOF'
import * as vscode from 'vscode';
import * as path from 'path';

/**
 * Resolves a relative path from a document's directory.
 */
export function resolveRelativePath(
  documentUri: vscode.Uri,
  relativePath: string
): string {
  const documentDir = path.dirname(documentUri.fsPath);
  return path.resolve(documentDir, relativePath);
}

/**
 * Gets the relative path from a document to a file.
 */
export function getRelativePathFromDocument(
  documentUri: vscode.Uri,
  filePath: string
): string {
  const documentDir = path.dirname(documentUri.fsPath);
  return path.relative(documentDir, filePath);
}

/**
 * Extracts the filename without extension.
 */
export function getBaseName(filePath: string): string {
  return path.basename(filePath, path.extname(filePath));
}
EOF
```

---

## Step 4: Create webview HTML template

```bash
cat > webview/index.html << 'EOF'
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="{{csp}}">
  <link rel="stylesheet" href="{{styleUri}}">
  <title>Sprite Atlas Editor</title>
</head>
<body>
  <div id="root"></div>
  <script src="{{scriptUri}}"></script>
</body>
</html>
EOF
```

---

## Step 5: Implement AtlasEditorProvider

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
import { isValidAtlasFile, createEmptyAtlas } from './types/atlas';
import { resolveRelativePath } from './utils/fileUtils';
import { getLoaderForFile } from './imageLoaders';

export class AtlasEditorProvider implements vscode.CustomTextEditorProvider {
  private static readonly viewType = 'spriteAtlas.atlasEditor';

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

    // Parse atlas from document
    const atlas = this.parseAtlas(document);

    // Load all images referenced in the atlas
    const images = await this.loadAllImages(document, atlas);

    // Handle messages from webview
    webviewPanel.webview.onDidReceiveMessage(
      (message: WebviewMessage) => this.handleMessage(message, document),
      undefined,
      this.context.subscriptions
    );

    // Send initial data when webview is ready
    webviewPanel.webview.onDidReceiveMessage(
      (message: WebviewMessage) => {
        if (message.type === 'ready') {
          this.sendMessage(webviewPanel.webview, {
            type: 'init',
            atlas,
            images,
            settings: this.getSettings(),
          });
        }
      },
      undefined,
      this.context.subscriptions
    );

    // Update webview when document changes externally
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
      console.warn('Invalid atlas format, creating empty atlas');
      return createEmptyAtlas();
    } catch (error) {
      console.error('Failed to parse atlas JSON:', error);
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

  private async handleMessage(
    message: WebviewMessage,
    document: vscode.TextDocument
  ): Promise<void> {
    switch (message.type) {
      case 'updateAtlas':
        await this.updateDocument(document, message.atlas);
        break;
      case 'pickImage':
        // Implementation in Task 22
        break;
      // Other message handlers added in later tasks
    }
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

## Step 6: Create stub image loader

The provider imports `getLoaderForFile`. Create a stub:

```bash
mkdir -p src/imageLoaders
cat > src/imageLoaders/index.ts << 'EOF'
import type { ImageInfo } from '../types';

export interface IImageLoader {
  readonly supportedExtensions: string[];
  canLoad(filePath: string): boolean;
  load(filePath: string): Promise<ImageInfo>;
}

// Stub - implemented in Task 05
export function getLoaderForFile(filePath: string): IImageLoader | null {
  return null;
}
EOF
```

---

## Step 7: Run test to verify it passes

Run:
```bash
npm test -- src/__tests__/atlasEditorProvider.test.ts
```

Expected: PASS - All tests pass

---

## Step 8: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 9: Commit

```bash
git add -A
git commit -m "feat: implement CustomTextEditorProvider for .atlas.json files"
```
