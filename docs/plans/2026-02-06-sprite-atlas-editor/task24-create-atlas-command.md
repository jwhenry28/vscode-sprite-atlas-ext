# Task 24: Create Sprite Atlas Command

**Files:**
- Modify: `src/extension.ts` - Implement createAtlasForImage function
- Verify: `package.json` - Command already registered

---

## Step 1: Implement createAtlasForImage

```bash
cat > src/extension.ts << 'EOF'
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
  const imageName = path.basename(imageUri.fsPath);
  const imageBaseName = path.basename(imageUri.fsPath, path.extname(imageUri.fsPath));

  // Default atlas filename (avoid conflicts with MonoGame content pipeline)
  const defaultAtlasName = `${imageBaseName}.atlas.json`;
  const defaultAtlasPath = path.join(imageDir, defaultAtlasName);

  // Prompt for atlas filename
  const atlasUri = await vscode.window.showSaveDialog({
    defaultUri: vscode.Uri.file(defaultAtlasPath),
    filters: {
      'Atlas Files': ['atlas.json'],
    },
    title: 'Create Sprite Atlas',
  });

  if (!atlasUri) {
    return; // User cancelled
  }

  // Calculate relative path from atlas to image
  const atlasDir = path.dirname(atlasUri.fsPath);
  const relativeImagePath = path.relative(atlasDir, imageUri.fsPath);

  // Create atlas content
  const atlas = createEmptyAtlas();
  atlas.textures.push(createTexture(relativeImagePath));

  const atlasContent = JSON.stringify(atlas, null, 2);

  // Write the file
  const encoder = new TextEncoder();
  await vscode.workspace.fs.writeFile(atlasUri, encoder.encode(atlasContent));

  // Open the newly created atlas in the custom editor
  await vscode.commands.executeCommand('vscode.openWith', atlasUri, 'spriteAtlas.atlasEditor');

  vscode.window.showInformationMessage(`Created atlas: ${path.basename(atlasUri.fsPath)}`);
}
EOF
```

---

## Step 2: Verify package.json has the command

The command and context menu are already defined in package.json from Task 01:

```json
{
  "contributes": {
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
    }
  }
}
```

---

## Step 3: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 4: Manual test

1. Open VSCode with the extension (F5)
2. In the file explorer, right-click on `sprites.png`
3. Verify "Create Sprite Atlas" appears in context menu
4. Click "Create Sprite Atlas"
5. Verify save dialog opens with default name `sprites.atlas.json`
6. Save the file
7. Verify:
   - New atlas file is created
   - Atlas opens in the custom editor
   - The texture is pre-populated with `sprites.png`
   - Image displays correctly

---

## Step 5: Commit

```bash
git add -A
git commit -m "feat: implement 'Create Sprite Atlas' command for PNG files"
```
