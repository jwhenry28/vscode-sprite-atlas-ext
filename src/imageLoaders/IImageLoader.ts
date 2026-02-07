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
