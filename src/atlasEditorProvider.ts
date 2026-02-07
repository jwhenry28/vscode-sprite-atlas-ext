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
import { resolveRelativePath, getRelativePathFromDocument } from './utils/fileUtils';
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
      (message: WebviewMessage) => this.handleMessage(message, document, webviewPanel.webview),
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
      const documentChanged = e.document.uri.toString() === document.uri.toString();
      if (!documentChanged) {
        return;
      }

      const updatedAtlas = this.parseAtlas(e.document);
      this.sendMessage(webviewPanel.webview, {
        type: 'atlasUpdated',
        atlas: updatedAtlas,
      });
    });

    // Watch for settings changes
    const configSubscription = vscode.workspace.onDidChangeConfiguration((e) => {
      const affectsSpriteAtlas = e.affectsConfiguration('spriteAtlas');
      if (!affectsSpriteAtlas) {
        return;
      }

      this.sendMessage(webviewPanel.webview, {
        type: 'settingsChanged',
        settings: this.getSettings(),
      });
    });

    webviewPanel.onDidDispose(() => {
      changeSubscription.dispose();
      configSubscription.dispose();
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
    const content = document.getText();
    const isEmpty = !content.trim();
    if (isEmpty) {
      return createEmptyAtlas();
    }

    try {
      const parsed = JSON.parse(content);
      const isValid = isValidAtlasFile(parsed);
      if (isValid) {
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

      if (!loader) {
        continue;
      }

      try {
        const imageData = await loader.load(imagePath);
        images[texture.filename] = imageData;
      } catch (error) {
        console.error(`Failed to load image: ${imagePath}`, error);
      }
    }

    return images;
  }

  private getSettings(): EditorSettings {
    const config = vscode.workspace.getConfiguration('spriteAtlas');
    return {
      gridSize: config.get('gridSize', 16),
      showGridByDefault: config.get('showGridByDefault', true),
      showLabelsByDefault: config.get('showLabelsByDefault', true),
    };
  }

  private sendMessage(webview: vscode.Webview, message: ExtensionMessage): void {
    webview.postMessage(message);
  }

  private async handleMessage(
    message: WebviewMessage,
    document: vscode.TextDocument,
    webview: vscode.Webview
  ): Promise<void> {
    switch (message.type) {
      case 'updateAtlas':
        await this.updateDocument(document, message.atlas);
        break;
      case 'pickImage':
        await this.handlePickImage(document, webview);
        break;
      case 'updateSettings':
        await this.updateSettings(message.settings);
        break;
    }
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
      this.sendMessage(webview, {
        type: 'imageLoaded',
        filename: relativePath,
        imageData,
      });
    } catch (error) {
      this.sendMessage(webview, {
        type: 'error',
        message: `Failed to load image: ${error}`,
      });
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

  private async updateSettings(settings: EditorSettings): Promise<void> {
    const config = vscode.workspace.getConfiguration('spriteAtlas');
    await config.update('gridSize', settings.gridSize, true);
    await config.update('showGridByDefault', settings.showGridByDefault, true);
    await config.update('showLabelsByDefault', settings.showLabelsByDefault, true);
  }
}
