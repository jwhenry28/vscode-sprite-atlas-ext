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

    const bufferTooSmall = buffer.length < HEIGHT_OFFSET + 4;
    if (bufferTooSmall) {
      return { width: 0, height: 0 };
    }

    const width = buffer.readUInt32BE(WIDTH_OFFSET);
    const height = buffer.readUInt32BE(HEIGHT_OFFSET);

    return { width, height };
  }
}
