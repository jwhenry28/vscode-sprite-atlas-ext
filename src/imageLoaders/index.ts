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
