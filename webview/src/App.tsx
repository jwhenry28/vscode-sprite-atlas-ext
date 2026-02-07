import React, { useEffect, useCallback, useState, useRef, useMemo } from 'react';
import type { ExtensionMessage, Frame, AtlasFile } from './types';
import {
  useVSCodeApi,
  signalReady,
  useAtlasState,
  getCurrentTexture,
  getCurrentImage,
} from './hooks';
import { SpriteCanvas, PropertiesPanel, Toolbar, ErrorBanner } from './components';
import { debounce } from './utils/debounce';
import './styles/main.css';

const SAVE_DEBOUNCE_MS = 300;

export function App(): React.ReactElement {
  const [state, actions] = useAtlasState();
  const [zoom, setZoom] = useState(1);

  const handleMessage = useCallback((message: ExtensionMessage) => {
    switch (message.type) {
      case 'init':
        actions.init(message.atlas, message.images, message.settings);
        break;
      case 'atlasUpdated':
        actions.setAtlas(message.atlas);
        break;
      case 'imageLoaded':
        actions.addTexture(message.filename);
        actions.setImage(message.filename, message.imageData);
        break;
      case 'settingsChanged':
        actions.setSettings(message.settings);
        break;
      case 'error':
        console.error('Extension error:', message.message);
        actions.setError(message.message);
        break;
    }
  }, [actions]);

  const { postMessage } = useVSCodeApi({ onMessage: handleMessage });

  // Debounced save function
  const debouncedSave = useMemo(
    () =>
      debounce((atlas: AtlasFile) => {
        postMessage({ type: 'updateAtlas', atlas });
      }, SAVE_DEBOUNCE_MS),
    [postMessage]
  );

  // Track previous atlas to detect changes
  const prevAtlasRef = useRef<AtlasFile | null>(null);
  const isInitializedRef = useRef(false);

  // Auto-save when atlas changes (after initialization)
  useEffect(() => {
    if (!state.atlas) return;

    // Skip the initial load
    if (!isInitializedRef.current) {
      isInitializedRef.current = true;
      prevAtlasRef.current = state.atlas;
      return;
    }

    // Skip if atlas hasn't changed (same reference)
    if (prevAtlasRef.current === state.atlas) return;

    prevAtlasRef.current = state.atlas;
    debouncedSave(state.atlas);
  }, [state.atlas, debouncedSave]);

  useEffect(() => {
    signalReady();
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing in an input
      const isTypingInInput =
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement;
      if (isTypingInInput) return;

      switch (e.key) {
        case 'Delete':
        case 'Backspace':
          // Delete selected region
          if (state.selectedRegionName) {
            e.preventDefault();
            actions.deleteRegion(state.selectedRegionName);
          }
          break;

        case 'Escape':
          // Clear selection
          e.preventDefault();
          actions.selectRegion(null);
          actions.setSelectionRect(null);
          break;

        case 'g':
          // Toggle grid (when not typing)
          const isModifierPressed = e.ctrlKey || e.metaKey;
          if (!isModifierPressed) {
            e.preventDefault();
            actions.toggleGrid();
          }
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [state.selectedRegionName, actions]);

  // Error dismissal handler
  const handleDismissError = useCallback(() => {
    actions.setError(null);
  }, [actions]);

  const handleAddTexture = useCallback(() => {
    postMessage({ type: 'pickImage' });
  }, [postMessage]);

  const handleGridSizeChange = useCallback((gridSize: number) => {
    const newSettings = { ...state.settings!, gridSize };
    actions.setSettings(newSettings);
    postMessage({ type: 'updateSettings', settings: newSettings });
  }, [postMessage, actions, state.settings]);

  const handleToggleLabels = useCallback(() => {
    const newSettings = { ...state.settings!, showLabelsByDefault: !state.showLabels };
    actions.toggleLabels();
    postMessage({ type: 'updateSettings', settings: newSettings });
  }, [postMessage, actions, state.settings, state.showLabels]);

  const handleRemoveTexture = useCallback((index: number) => {
    actions.removeTexture(index);
  }, [actions]);

  const handleSelectionChange = useCallback((rect: { x: number; y: number; w: number; h: number } | null) => {
    actions.setSelectionRect(rect);
  }, [actions]);

  const handleRegionClick = useCallback((name: string) => {
    // Empty string means deselect
    actions.selectRegion(name || null);
  }, [actions]);

  const handleCreateRegion = useCallback((name: string, frame: Frame) => {
    actions.addRegion(name, frame);
  }, [actions]);

  const handleUpdateRegion = useCallback((name: string, frame: Frame) => {
    actions.updateRegion(name, frame);
  }, [actions]);

  const handleDeleteRegion = useCallback((name: string) => {
    actions.deleteRegion(name);
  }, [actions]);

  const handleRenameRegion = useCallback((oldName: string, newName: string) => {
    actions.renameRegion(oldName, newName);
  }, [actions]);

  const handleClearSelection = useCallback(() => {
    actions.setSelectionRect(null);
  }, [actions]);

  if (state.isLoading) {
    return (
      <div className="app">
        <div className="loading">Loading atlas...</div>
      </div>
    );
  }

  const currentTexture = getCurrentTexture(state);
  const currentImage = getCurrentImage(state);
  const gridSize = state.settings?.gridSize ?? 16;

  return (
    <div className="app">
      {state.error && (
        <ErrorBanner
          message={state.error}
          onDismiss={handleDismissError}
        />
      )}

      <Toolbar
        textures={state.atlas?.textures ?? []}
        selectedTextureIndex={state.selectedTextureIndex}
        showGrid={state.showGrid}
        showLabels={state.showLabels}
        zoom={zoom}
        gridSize={gridSize}
        onTextureSelect={actions.selectTexture}
        onAddTexture={handleAddTexture}
        onRemoveTexture={handleRemoveTexture}
        onToggleGrid={actions.toggleGrid}
        onToggleLabels={handleToggleLabels}
        onGridSizeChange={handleGridSizeChange}
      />

      <div className="main-content">
        <div className="canvas-container">
          <SpriteCanvas
            image={currentImage}
            texture={currentTexture}
            gridSize={gridSize}
            showGrid={state.showGrid}
            showLabels={state.showLabels}
            selectedRegionName={state.selectedRegionName}
            selectionRect={state.selectionRect}
            onSelectionChange={handleSelectionChange}
            onRegionClick={handleRegionClick}
            onZoomChange={setZoom}
          />
        </div>

        <PropertiesPanel
          texture={currentTexture}
          selectedRegionName={state.selectedRegionName}
          selectionRect={state.selectionRect}
          onCreateRegion={handleCreateRegion}
          onUpdateRegion={handleUpdateRegion}
          onDeleteRegion={handleDeleteRegion}
          onRenameRegion={handleRenameRegion}
          onSelectRegion={handleRegionClick}
          onClearSelection={handleClearSelection}
        />
      </div>
    </div>
  );
}
