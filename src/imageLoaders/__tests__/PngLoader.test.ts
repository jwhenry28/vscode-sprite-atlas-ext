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
