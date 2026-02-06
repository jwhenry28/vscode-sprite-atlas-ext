/**
 * MonoGame.Extended Texture2DAtlas JSON schema types.
 * @see https://www.monogameextended.net/docs/features/texture-handling/texture2datlas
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

/**
 * Validates that an object matches the AtlasFile schema.
 */
export function isValidAtlasFile(obj: unknown): obj is AtlasFile {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }

  const atlas = obj as Record<string, unknown>;

  if (!Array.isArray(atlas.textures)) {
    return false;
  }

  if (typeof atlas.meta !== 'object' || atlas.meta === null) {
    return false;
  }

  const meta = atlas.meta as Record<string, unknown>;
  if (meta.dataformat !== 'monogame-extended') {
    return false;
  }

  return true;
}

/**
 * Creates a new empty atlas with correct meta fields.
 */
export function createEmptyAtlas(): AtlasFile {
  return {
    textures: [],
    meta: {
      dataformat: 'monogame-extended',
      version: '1.2',
    },
  };
}

/**
 * Creates a new texture entry with no frames.
 */
export function createTexture(filename: string): Texture {
  return {
    filename,
    frames: {},
  };
}

/**
 * Creates a new frame with just the required rectangle.
 */
export function createFrame(x: number, y: number, w: number, h: number): Frame {
  return {
    frame: { x, y, w, h },
  };
}
