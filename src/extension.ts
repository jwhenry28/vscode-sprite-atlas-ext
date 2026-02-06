import * as vscode from 'vscode';
import { AtlasEditorProvider } from './atlasEditorProvider';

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

  console.log('Sprite Atlas Editor is now active');
}

export function deactivate(): void {
  // Cleanup handled by disposables
}

/**
 * Creates a new .atlas.json file for a given PNG image.
 */
async function createAtlasForImage(imageUri: vscode.Uri): Promise<void> {
  // Implementation in Task 24
  vscode.window.showInformationMessage(
    `Create atlas for: ${imageUri.fsPath}`
  );
}
