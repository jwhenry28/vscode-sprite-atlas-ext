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
