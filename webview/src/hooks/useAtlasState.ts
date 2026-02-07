import { useCallback, useReducer } from 'react';
import type { AtlasFile, Texture, EditorSettings, ImageDataMap, Frame } from '../types';

// State
export interface AtlasState {
  atlas: AtlasFile | null;
  images: ImageDataMap;
  settings: EditorSettings | null;
  selectedTextureIndex: number;
  selectedRegionName: string | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  showGrid: boolean;
  showLabels: boolean;
  isLoading: boolean;
  error: string | null;
}

const initialState: AtlasState = {
  atlas: null,
  images: {},
  settings: null,
  selectedTextureIndex: 0,
  selectedRegionName: null,
  selectionRect: null,
  showGrid: true,
  showLabels: true,
  isLoading: true,
  error: null,
};

// Actions
type AtlasAction =
  | { type: 'INIT'; atlas: AtlasFile; images: ImageDataMap; settings: EditorSettings }
  | { type: 'SET_ATLAS'; atlas: AtlasFile }
  | { type: 'SET_IMAGE'; filename: string; imageData: ImageDataMap[string] }
  | { type: 'SET_SETTINGS'; settings: EditorSettings }
  | { type: 'SELECT_TEXTURE'; index: number }
  | { type: 'SELECT_REGION'; name: string | null }
  | { type: 'SET_SELECTION_RECT'; rect: AtlasState['selectionRect'] }
  | { type: 'TOGGLE_GRID' }
  | { type: 'TOGGLE_LABELS' }
  | { type: 'ADD_REGION'; name: string; frame: Frame }
  | { type: 'UPDATE_REGION'; name: string; frame: Frame }
  | { type: 'DELETE_REGION'; name: string }
  | { type: 'RENAME_REGION'; oldName: string; newName: string }
  | { type: 'ADD_TEXTURE'; filename: string }
  | { type: 'REMOVE_TEXTURE'; index: number }
  | { type: 'SET_ERROR'; error: string | null };

function atlasReducer(state: AtlasState, action: AtlasAction): AtlasState {
  switch (action.type) {
    case 'INIT':
      return {
        ...state,
        atlas: action.atlas,
        images: action.images,
        settings: action.settings,
        showGrid: action.settings.showGridByDefault,
        showLabels: action.settings.showLabelsByDefault,
        isLoading: false,
      };

    case 'SET_ATLAS':
      return { ...state, atlas: action.atlas };

    case 'SET_IMAGE':
      return {
        ...state,
        images: { ...state.images, [action.filename]: action.imageData },
      };

    case 'SET_SETTINGS':
      return { ...state, settings: action.settings };

    case 'SELECT_TEXTURE':
      return {
        ...state,
        selectedTextureIndex: action.index,
        selectedRegionName: null,
        selectionRect: null,
      };

    case 'SELECT_REGION':
      return {
        ...state,
        selectedRegionName: action.name,
        selectionRect: null,
      };

    case 'SET_SELECTION_RECT':
      return {
        ...state,
        selectionRect: action.rect,
        selectedRegionName: action.rect ? null : state.selectedRegionName,
      };

    case 'TOGGLE_GRID':
      return { ...state, showGrid: !state.showGrid };

    case 'TOGGLE_LABELS':
      return { ...state, showLabels: !state.showLabels };

    case 'ADD_REGION': {
      if (!state.atlas) return state;
      const texture = state.atlas.textures[state.selectedTextureIndex];
      if (!texture) return state;

      const updatedAtlas: AtlasFile = {
        ...state.atlas,
        textures: state.atlas.textures.map((t, i) =>
          i === state.selectedTextureIndex
            ? { ...t, frames: { ...t.frames, [action.name]: action.frame } }
            : t
        ),
      };

      return {
        ...state,
        atlas: updatedAtlas,
        selectedRegionName: action.name,
        selectionRect: null,
      };
    }

    case 'UPDATE_REGION': {
      if (!state.atlas) return state;

      const updatedAtlas: AtlasFile = {
        ...state.atlas,
        textures: state.atlas.textures.map((t, i) =>
          i === state.selectedTextureIndex
            ? { ...t, frames: { ...t.frames, [action.name]: action.frame } }
            : t
        ),
      };

      return { ...state, atlas: updatedAtlas };
    }

    case 'DELETE_REGION': {
      if (!state.atlas) return state;

      const updatedAtlas: AtlasFile = {
        ...state.atlas,
        textures: state.atlas.textures.map((t, i) => {
          if (i !== state.selectedTextureIndex) return t;
          const { [action.name]: _, ...remainingFrames } = t.frames;
          return { ...t, frames: remainingFrames };
        }),
      };

      return {
        ...state,
        atlas: updatedAtlas,
        selectedRegionName: null,
      };
    }

    case 'RENAME_REGION': {
      if (!state.atlas) return state;

      const updatedAtlas: AtlasFile = {
        ...state.atlas,
        textures: state.atlas.textures.map((t, i) => {
          if (i !== state.selectedTextureIndex) return t;
          const { [action.oldName]: frame, ...rest } = t.frames;
          if (!frame) return t;
          return { ...t, frames: { ...rest, [action.newName]: frame } };
        }),
      };

      return {
        ...state,
        atlas: updatedAtlas,
        selectedRegionName: action.newName,
      };
    }

    case 'ADD_TEXTURE': {
      if (!state.atlas) return state;
      const newTexture: Texture = {
        filename: action.filename,
        frames: {},
      };
      return {
        ...state,
        atlas: {
          ...state.atlas,
          textures: [...state.atlas.textures, newTexture],
        },
        selectedTextureIndex: state.atlas.textures.length,
      };
    }

    case 'REMOVE_TEXTURE': {
      if (!state.atlas || state.atlas.textures.length === 0) return state;
      const newTextures = state.atlas.textures.filter((_, i) => i !== action.index);
      const newSelectedIndex = Math.min(
        state.selectedTextureIndex,
        Math.max(0, newTextures.length - 1)
      );
      return {
        ...state,
        atlas: {
          ...state.atlas,
          textures: newTextures,
        },
        selectedTextureIndex: newSelectedIndex,
        selectedRegionName: null,
        selectionRect: null,
      };
    }

    case 'SET_ERROR':
      return { ...state, error: action.error };

    default:
      return state;
  }
}

// Hook
export interface AtlasActions {
  init: (atlas: AtlasFile, images: ImageDataMap, settings: EditorSettings) => void;
  setAtlas: (atlas: AtlasFile) => void;
  setImage: (filename: string, imageData: ImageDataMap[string]) => void;
  setSettings: (settings: EditorSettings) => void;
  selectTexture: (index: number) => void;
  selectRegion: (name: string | null) => void;
  setSelectionRect: (rect: AtlasState['selectionRect']) => void;
  toggleGrid: () => void;
  toggleLabels: () => void;
  addRegion: (name: string, frame: Frame) => void;
  updateRegion: (name: string, frame: Frame) => void;
  deleteRegion: (name: string) => void;
  renameRegion: (oldName: string, newName: string) => void;
  addTexture: (filename: string) => void;
  removeTexture: (index: number) => void;
  setError: (error: string | null) => void;
}

export function useAtlasState(): [AtlasState, AtlasActions] {
  const [state, dispatch] = useReducer(atlasReducer, initialState);

  const actions: AtlasActions = {
    init: useCallback((atlas, images, settings) => {
      dispatch({ type: 'INIT', atlas, images, settings });
    }, []),

    setAtlas: useCallback((atlas) => {
      dispatch({ type: 'SET_ATLAS', atlas });
    }, []),

    setImage: useCallback((filename, imageData) => {
      dispatch({ type: 'SET_IMAGE', filename, imageData });
    }, []),

    setSettings: useCallback((settings) => {
      dispatch({ type: 'SET_SETTINGS', settings });
    }, []),

    selectTexture: useCallback((index) => {
      dispatch({ type: 'SELECT_TEXTURE', index });
    }, []),

    selectRegion: useCallback((name) => {
      dispatch({ type: 'SELECT_REGION', name });
    }, []),

    setSelectionRect: useCallback((rect) => {
      dispatch({ type: 'SET_SELECTION_RECT', rect });
    }, []),

    toggleGrid: useCallback(() => {
      dispatch({ type: 'TOGGLE_GRID' });
    }, []),

    toggleLabels: useCallback(() => {
      dispatch({ type: 'TOGGLE_LABELS' });
    }, []),

    addRegion: useCallback((name, frame) => {
      dispatch({ type: 'ADD_REGION', name, frame });
    }, []),

    updateRegion: useCallback((name, frame) => {
      dispatch({ type: 'UPDATE_REGION', name, frame });
    }, []),

    deleteRegion: useCallback((name) => {
      dispatch({ type: 'DELETE_REGION', name });
    }, []),

    renameRegion: useCallback((oldName, newName) => {
      dispatch({ type: 'RENAME_REGION', oldName, newName });
    }, []),

    addTexture: useCallback((filename) => {
      dispatch({ type: 'ADD_TEXTURE', filename });
    }, []),

    removeTexture: useCallback((index) => {
      dispatch({ type: 'REMOVE_TEXTURE', index });
    }, []),

    setError: useCallback((error) => {
      dispatch({ type: 'SET_ERROR', error });
    }, []),
  };

  return [state, actions];
}

// Derived selectors
export function getCurrentTexture(state: AtlasState) {
  return state.atlas?.textures[state.selectedTextureIndex] ?? null;
}

export function getCurrentImage(state: AtlasState) {
  const texture = getCurrentTexture(state);
  return texture ? state.images[texture.filename] ?? null : null;
}

export function getSelectedFrame(state: AtlasState) {
  const texture = getCurrentTexture(state);
  if (!texture || !state.selectedRegionName) return null;
  return texture.frames[state.selectedRegionName] ?? null;
}

export function getRegionNames(state: AtlasState): string[] {
  const texture = getCurrentTexture(state);
  return texture ? Object.keys(texture.frames) : [];
}