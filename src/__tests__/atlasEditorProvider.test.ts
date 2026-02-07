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
