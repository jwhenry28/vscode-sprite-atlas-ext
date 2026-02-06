# Task 03: Extension Entry Point

**Files:**
- Modify: `src/extension.ts`
- Test: `src/__tests__/extension.test.ts`

---

## Step 1: Write test for extension activation

```bash
mkdir -p src/__tests__
cat > src/__tests__/extension.test.ts << 'EOF'
import * as vscode from 'vscode';
import { activate, deactivate } from '../extension';

// Mock vscode module
jest.mock('vscode', () => ({
  commands: {
    registerCommand: jest.fn(),
  },
  window: {
    registerCustomEditorProvider: jest.fn(),
  },
  ExtensionMode: {
    Development: 1,
    Test: 2,
    Production: 3,
  },
}), { virtual: true });

describe('Extension', () => {
  let mockContext: vscode.ExtensionContext;

  beforeEach(() => {
    jest.clearAllMocks();
    mockContext = {
      subscriptions: [],
      extensionUri: { fsPath: '/test/path' } as vscode.Uri,
      extensionMode: 1, // Development
    } as unknown as vscode.ExtensionContext;
  });

  describe('activate', () => {
    it('registers the custom editor provider', () => {
      activate(mockContext);

      expect(vscode.window.registerCustomEditorProvider).toHaveBeenCalledWith(
        'spriteAtlas.atlasEditor',
        expect.any(Object),
        expect.objectContaining({
          webviewOptions: { retainContextWhenHidden: true },
        })
      );
    });

    it('registers the createAtlas command', () => {
      activate(mockContext);

      expect(vscode.commands.registerCommand).toHaveBeenCalledWith(
        'spriteAtlas.createAtlas',
        expect.any(Function)
      );
    });

    it('adds disposables to context subscriptions', () => {
      activate(mockContext);

      expect(mockContext.subscriptions.length).toBeGreaterThan(0);
    });
  });

  describe('deactivate', () => {
    it('does not throw', () => {
      expect(() => deactivate()).not.toThrow();
    });
  });
});
EOF
```

---

## Step 2: Run test to verify it fails

Run:
```bash
npm test -- src/__tests__/extension.test.ts
```

Expected: FAIL - registerCustomEditorProvider not called (current extension.ts is minimal)

---

## Step 3: Implement extension entry point

```bash
cat > src/extension.ts << 'EOF'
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
EOF
```

---

## Step 4: Create stub AtlasEditorProvider

The test needs the provider to exist. Create a minimal stub:

```bash
cat > src/atlasEditorProvider.ts << 'EOF'
import * as vscode from 'vscode';

export class AtlasEditorProvider implements vscode.CustomTextEditorProvider {
  constructor(private readonly context: vscode.ExtensionContext) {}

  async resolveCustomTextEditor(
    document: vscode.TextDocument,
    webviewPanel: vscode.WebviewPanel,
    _token: vscode.CancellationToken
  ): Promise<void> {
    // Implementation in Task 04
    webviewPanel.webview.html = '<html><body>Loading...</body></html>';
  }
}
EOF
```

---

## Step 5: Run test to verify it passes

Run:
```bash
npm test -- src/__tests__/extension.test.ts
```

Expected: PASS - All 4 tests pass

---

## Step 6: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 7: Commit

```bash
git add -A
git commit -m "feat: add extension entry point with editor provider and command registration"
```
