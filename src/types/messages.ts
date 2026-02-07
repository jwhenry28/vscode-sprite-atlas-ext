/**
 * Message types for extension ↔ webview communication.
 */

import type { AtlasFile, Frame } from './atlas';

// Extension → Webview messages
export type ExtensionMessage =
  | InitMessage
  | AtlasUpdatedMessage
  | ImageLoadedMessage
  | SettingsChangedMessage
  | ErrorMessage;

export interface InitMessage {
  type: 'init';
  atlas: AtlasFile;
  images: ImageDataMap;
  settings: EditorSettings;
}

export interface AtlasUpdatedMessage {
  type: 'atlasUpdated';
  atlas: AtlasFile;
}

export interface ImageLoadedMessage {
  type: 'imageLoaded';
  filename: string;
  imageData: ImageInfo;
}

export interface SettingsChangedMessage {
  type: 'settingsChanged';
  settings: EditorSettings;
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

// Webview → Extension messages
export type WebviewMessage =
  | ReadyMessage
  | UpdateAtlasMessage
  | AddTextureMessage
  | RemoveTextureMessage
  | AddRegionMessage
  | UpdateRegionMessage
  | DeleteRegionMessage
  | RenameRegionMessage
  | PickImageMessage
  | UpdateSettingsMessage;

export interface ReadyMessage {
  type: 'ready';
}

export interface UpdateAtlasMessage {
  type: 'updateAtlas';
  atlas: AtlasFile;
}

export interface AddTextureMessage {
  type: 'addTexture';
  filename: string;
}

export interface RemoveTextureMessage {
  type: 'removeTexture';
  index: number;
}

export interface AddRegionMessage {
  type: 'addRegion';
  textureIndex: number;
  name: string;
  frame: Frame;
}

export interface UpdateRegionMessage {
  type: 'updateRegion';
  textureIndex: number;
  name: string;
  frame: Frame;
}

export interface DeleteRegionMessage {
  type: 'deleteRegion';
  textureIndex: number;
  name: string;
}

export interface RenameRegionMessage {
  type: 'renameRegion';
  textureIndex: number;
  oldName: string;
  newName: string;
}

export interface PickImageMessage {
  type: 'pickImage';
}

export interface UpdateSettingsMessage {
  type: 'updateSettings';
  settings: EditorSettings;
}

// Shared types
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
