# Task 05: PNG Image Loader

**Files:**
- Modify: `src/imageLoaders/index.ts`
- Create: `src/imageLoaders/PngLoader.ts`
- Create: `src/imageLoaders/IImageLoader.ts`
- Test: `src/imageLoaders/__tests__/PngLoader.test.ts`

---

## Step 1: Write test for PNG loader

```bash
mkdir -p src/imageLoaders/__tests__
cat > src/imageLoaders/__tests__/PngLoader.test.ts << 'EOF'
import * as fs from 'fs';
import * as path from 'path';
import { PngLoader } from '../PngLoader';

// Create a minimal valid PNG buffer (1x1 transparent pixel)
const MINIMAL_PNG = Buffer.from([
  0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
  0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52, // IHDR chunk
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, // 1x1
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4,
  0x89, 0x00, 0x00, 0x00, 0x0A, 0x49, 0x44, 0x41,
  0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00,
  0x00, 0x00, 0x00, 0x49, 0x45, 0x4E, 0x44, 0xAE,
  0x42, 0x60, 0x82, // IEND chunk
]);

describe('PngLoader', () => {
  let loader: PngLoader;
  let tempFilePath: string;

  beforeEach(() => {
    loader = new PngLoader();
    tempFilePath = path.join(__dirname, 'test-image.png');
  });

  afterEach(() => {
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
  });

  describe('canLoad', () => {
    it('returns true for .png files', () => {
      expect(loader.canLoad('sprite.png')).toBe(true);
      expect(loader.canLoad('path/to/sprite.PNG')).toBe(true);
    });

    it('returns false for non-png files', () => {
      expect(loader.canLoad('sprite.jpg')).toBe(false);
      expect(loader.canLoad('sprite.gif')).toBe(false);
      expect(loader.canLoad('sprite.json')).toBe(false);
    });
  });

  describe('supportedExtensions', () => {
    it('includes .png', () => {
      expect(loader.supportedExtensions).toContain('.png');
    });
  });

  describe('load', () => {
    it('returns base64 data URL for valid PNG', async () => {
      fs.writeFileSync(tempFilePath, MINIMAL_PNG);

      const result = await loader.load(tempFilePath);

      expect(result.base64).toMatch(/^data:image\/png;base64,/);
      expect(result.format).toBe('png');
    });

    it('throws for non-existent file', async () => {
      await expect(loader.load('/nonexistent/file.png')).rejects.toThrow();
    });
  });
});
EOF
```

---

## Step 2: Run test to verify it fails

Run:
```bash
npm test -- src/imageLoaders/__tests__/PngLoader.test.ts
```

Expected: FAIL - Cannot find module '../PngLoader'

---

## Step 3: Create IImageLoader interface

```bash
cat > src/imageLoaders/IImageLoader.ts << 'EOF'
import type { ImageInfo } from '../types';

/**
 * Interface for image loaders that convert image files to base64 data URLs.
 */
export interface IImageLoader {
  /** File extensions this loader supports (e.g., ['.png']) */
  readonly supportedExtensions: string[];

  /** Check if this loader can handle the given file path */
  canLoad(filePath: string): boolean;

  /** Load the image and return its data */
  load(filePath: string): Promise<ImageInfo>;
}
EOF
```

---

## Step 4: Implement PngLoader

```bash
cat > src/imageLoaders/PngLoader.ts << 'EOF'
import * as fs from 'fs';
import * as path from 'path';
import type { ImageInfo } from '../types';
import type { IImageLoader } from './IImageLoader';

/**
 * Loads PNG images and converts them to base64 data URLs.
 */
export class PngLoader implements IImageLoader {
  readonly supportedExtensions = ['.png'];

  canLoad(filePath: string): boolean {
    const ext = path.extname(filePath).toLowerCase();
    return this.supportedExtensions.includes(ext);
  }

  async load(filePath: string): Promise<ImageInfo> {
    const buffer = await fs.promises.readFile(filePath);
    const base64 = buffer.toString('base64');
    const dimensions = this.parsePngDimensions(buffer);

    return {
      base64: `data:image/png;base64,${base64}`,
      width: dimensions.width,
      height: dimensions.height,
      format: 'png',
    };
  }

  /**
   * Parses PNG IHDR chunk to extract image dimensions.
   * PNG format: https://www.w3.org/TR/PNG/#11IHDR
   */
  private parsePngDimensions(buffer: Buffer): { width: number; height: number } {
    // PNG signature is 8 bytes, IHDR chunk starts at byte 8
    // IHDR: 4 bytes length + 4 bytes type + 4 bytes width + 4 bytes height + ...
    const IHDR_OFFSET = 8; // After PNG signature
    const WIDTH_OFFSET = IHDR_OFFSET + 8; // After length and type
    const HEIGHT_OFFSET = WIDTH_OFFSET + 4;

    if (buffer.length < HEIGHT_OFFSET + 4) {
      return { width: 0, height: 0 };
    }

    const width = buffer.readUInt32BE(WIDTH_OFFSET);
    const height = buffer.readUInt32BE(HEIGHT_OFFSET);

    return { width, height };
  }
}
EOF
```

---

## Step 5: Update index to export loader factory

```bash
cat > src/imageLoaders/index.ts << 'EOF'
export type { IImageLoader } from './IImageLoader';
export { PngLoader } from './PngLoader';

import type { IImageLoader } from './IImageLoader';
import { PngLoader } from './PngLoader';

const loaders: IImageLoader[] = [
  new PngLoader(),
  // Add more loaders here as needed
];

/**
 * Returns the appropriate image loader for a file, or null if unsupported.
 */
export function getLoaderForFile(filePath: string): IImageLoader | null {
  return loaders.find((loader) => loader.canLoad(filePath)) ?? null;
}
EOF
```

---

## Step 6: Run test to verify it passes

Run:
```bash
npm test -- src/imageLoaders/__tests__/PngLoader.test.ts
```

Expected: PASS - All tests pass

---

## Step 7: Add test for getLoaderForFile factory

```bash
cat > src/imageLoaders/__tests__/index.test.ts << 'EOF'
import { getLoaderForFile, PngLoader } from '../index';

describe('getLoaderForFile', () => {
  it('returns PngLoader for .png files', () => {
    const loader = getLoaderForFile('sprites.png');
    expect(loader).toBeInstanceOf(PngLoader);
  });

  it('returns null for unsupported extensions', () => {
    expect(getLoaderForFile('sprites.jpg')).toBeNull();
    expect(getLoaderForFile('sprites.gif')).toBeNull();
    expect(getLoaderForFile('data.json')).toBeNull();
  });

  it('handles paths with directories', () => {
    const loader = getLoaderForFile('/path/to/sprites.png');
    expect(loader).toBeInstanceOf(PngLoader);
  });
});
EOF
```

---

## Step 8: Run all image loader tests

Run:
```bash
npm test -- src/imageLoaders/__tests__
```

Expected: PASS - All tests pass

---

## Step 9: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 10: Commit

```bash
git add -A
git commit -m "feat: add PNG image loader with base64 conversion"
```
