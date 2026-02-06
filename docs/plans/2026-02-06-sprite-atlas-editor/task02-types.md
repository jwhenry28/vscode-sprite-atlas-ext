# Task 02: Atlas JSON Types and Message Types

**Files:**
- Create: `src/types/atlas.ts`
- Create: `src/types/messages.ts`
- Create: `src/types/index.ts`
- Test: `src/types/__tests__/atlas.test.ts`

---

## Step 1: Write test for atlas type validation

```bash
mkdir -p src/types/__tests__
cat > src/types/__tests__/atlas.test.ts << 'EOF'
import { isValidAtlasFile, createEmptyAtlas } from '../atlas';

describe('Atlas Types', () => {
  describe('isValidAtlasFile', () => {
    it('returns true for valid atlas with required fields', () => {
      const atlas = {
        textures: [{
          filename: 'sprites.png',
          frames: {
            hero: { frame: { x: 0, y: 0, w: 32, h: 32 } }
          }
        }],
        meta: {
          dataformat: 'monogame-extended',
          version: '1.2'
        }
      };
      expect(isValidAtlasFile(atlas)).toBe(true);
    });

    it('returns false when textures is missing', () => {
      const atlas = {
        meta: { dataformat: 'monogame-extended', version: '1.2' }
      };
      expect(isValidAtlasFile(atlas)).toBe(false);
    });

    it('returns false when meta is missing', () => {
      const atlas = {
        textures: []
      };
      expect(isValidAtlasFile(atlas)).toBe(false);
    });

    it('returns false when dataformat is wrong', () => {
      const atlas = {
        textures: [],
        meta: { dataformat: 'texturepacker', version: '1.0' }
      };
      expect(isValidAtlasFile(atlas)).toBe(false);
    });
  });

  describe('createEmptyAtlas', () => {
    it('creates atlas with correct meta fields', () => {
      const atlas = createEmptyAtlas();
      expect(atlas.meta.dataformat).toBe('monogame-extended');
      expect(atlas.meta.version).toBe('1.2');
    });

    it('creates atlas with empty textures array', () => {
      const atlas = createEmptyAtlas();
      expect(atlas.textures).toEqual([]);
    });
  });
});
EOF
```

---

## Step 2: Run test to verify it fails

Run:
```bash
npm test -- src/types/__tests__/atlas.test.ts
```

Expected: FAIL - Cannot find module '../atlas'

---

## Step 3: Create Jest config

```bash
cat > jest.config.js << 'EOF'
/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json'],
  collectCoverageFrom: ['src/**/*.ts', '!src/**/*.d.ts'],
};
EOF
```

---

## Step 4: Create atlas types

```bash
cat > src/types/atlas.ts << 'EOF'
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
EOF
```

---

## Step 5: Run test to verify it passes

Run:
```bash
npm test -- src/types/__tests__/atlas.test.ts
```

Expected: PASS - All 4 tests pass

---

## Step 6: Create message types

```bash
cat > src/types/messages.ts << 'EOF'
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
  | PickImageMessage;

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
}
EOF
```

---

## Step 7: Create index barrel export

```bash
cat > src/types/index.ts << 'EOF'
export * from './atlas';
export * from './messages';
EOF
```

---

## Step 8: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors, `dist/extension.js` updated

---

## Step 9: Commit

```bash
git add -A
git commit -m "feat: add atlas JSON types and message types for extension-webview communication"
```
