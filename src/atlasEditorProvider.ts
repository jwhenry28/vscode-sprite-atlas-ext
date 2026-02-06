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
