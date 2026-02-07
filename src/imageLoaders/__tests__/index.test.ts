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
