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
