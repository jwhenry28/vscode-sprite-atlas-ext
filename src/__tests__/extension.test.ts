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
