/**
 * Types shared between extension and webview.
 * Must match src/types/ definitions.
 */

export interface AtlasFile {
  textures: Texture[];
  meta: AtlasMeta;
}

export interface Texture {
  filename: string;
  format?: string;
  size?: Dimensions;
  frames: Record<string, Frame>;
}

export interface Frame {
  frame: Rectangle;
  size?: Dimensions;
  offset?: Point;
  pivot?: PivotPoint;
  rotated?: number;
}

export interface Rectangle {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Dimensions {
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface PivotPoint {
  x: number;
  y: number;
}

export interface AtlasMeta {
  dataformat: 'monogame-extended';
  version: string;
  app?: string;
}

export interface ImageInfo {
  base64: string;
  width: number;
  height: number;
  format: string;
}

export type ImageDataMap = Record<string, ImageInfo>;

export interface EditorSettings {
  gridSize: number;
  showGridByDefault: boolean;
  showLabelsByDefault: boolean;
}

// Extension → Webview messages
export type ExtensionMessage =
  | { type: 'init'; atlas: AtlasFile; images: ImageDataMap; settings: EditorSettings }
  | { type: 'atlasUpdated'; atlas: AtlasFile }
  | { type: 'imageLoaded'; filename: string; imageData: ImageInfo }
  | { type: 'settingsChanged'; settings: EditorSettings }
  | { type: 'error'; message: string };

// Webview → Extension messages
export type WebviewMessage =
  | { type: 'ready' }
  | { type: 'updateAtlas'; atlas: AtlasFile }
  | { type: 'addTexture'; filename: string }
  | { type: 'removeTexture'; index: number }
  | { type: 'addRegion'; textureIndex: number; name: string; frame: Frame }
  | { type: 'updateRegion'; textureIndex: number; name: string; frame: Frame }
  | { type: 'deleteRegion'; textureIndex: number; name: string }
  | { type: 'renameRegion'; textureIndex: number; oldName: string; newName: string }
  | { type: 'pickImage' }
  | { type: 'updateSettings'; settings: EditorSettings };
