import * as vscode from 'vscode';
import * as path from 'path';
import { AtlasEditorProvider } from './atlasEditorProvider';
import { createEmptyAtlas, createTexture } from './types/atlas';

export function activate(context: vscode.ExtensionContext): void {
  // Register custom editor for .atlas.json files
  const editorProvider = new AtlasEditorProvider(context);
  const editorDisposable = vscode.window.registerCustomEditorProvider(
    'spriteAtlas.atlasEditor',
    editorProvider,
    {
      webviewOptions: { retainContextWhenHidden: true },
    }
  );
  context.subscriptions.push(editorDisposable);

  // Register command to create atlas from PNG
  const createAtlasDisposable = vscode.commands.registerCommand(
    'spriteAtlas.createAtlas',
    async (uri: vscode.Uri) => {
      await createAtlasForImage(uri);
    }
  );
  context.subscriptions.push(createAtlasDisposable);

  // Register command to open atlas as raw JSON
  const openRawDisposable = vscode.commands.registerCommand(
    'spriteAtlas.openRaw',
    async (uri: vscode.Uri) => {
      await vscode.commands.executeCommand('vscode.openWith', uri, 'default');
    }
  );
  context.subscriptions.push(openRawDisposable);

  console.log('Sprite Atlas Editor is now active');
}

export function deactivate(): void {
  // Cleanup handled by disposables
}

/**
 * Creates a new .atlas.json file for a given PNG image.
 */
async function createAtlasForImage(imageUri: vscode.Uri): Promise<void> {
  const imageDir = path.dirname(imageUri.fsPath);
  const imageBaseName = path.basename(imageUri.fsPath, path.extname(imageUri.fsPath));

  const defaultAtlasName = `${imageBaseName}.atlas.json`;
  const defaultAtlasPath = path.join(imageDir, defaultAtlasName);

  const atlasUri = await vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.file(defaultAtlasPath),
    filters: {
      'Atlas Files': ['atlas.json'],
    },
    title: 'Create Sprite Atlas',
  });

  if (!atlasUri) {
    return;
  }

  const atlasDir = path.dirname(atlasUri.fsPath);
  const relativeImagePath = path.relative(atlasDir, imageUri.fsPath);

  const atlas = createEmptyAtlas();
  atlas.textures.push(createTexture(relativeImagePath));

  const atlasContent = JSON.stringify(atlas, null, 2);
  const encoder = new TextEncoder();
  await vscode.workspace.fs.writeFile(atlasUri, encoder.encode(atlasContent));

  await vscode.commands.executeCommand('vscode.openWith', atlasUri, 'spriteAtlas.atlasEditor');

  vscode.window.showInformationMessage(`Created atlas: ${path.basename(atlasUri.fsPath)}`);
}
