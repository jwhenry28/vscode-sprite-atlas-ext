import React, { useState, useCallback, useRef, useEffect } from 'react';
import type { Frame, Texture } from '../../types';
import { RegionForm } from './RegionForm';
import { RegionList } from './RegionList';

interface PropertiesPanelProps {
  texture: Texture | null;
  selectedRegionName: string | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  onCreateRegion?: (name: string, frame: Frame) => void;
  onUpdateRegion?: (name: string, frame: Frame) => void;
  onDeleteRegion?: (name: string) => void;
  onRenameRegion?: (oldName: string, newName: string) => void;
  onSelectRegion?: (name: string) => void;
  onClearSelection?: () => void;
}

export function PropertiesPanel({
  texture,
  selectedRegionName,
  selectionRect,
  onCreateRegion,
  onUpdateRegion,
  onDeleteRegion,
  onRenameRegion,
  onSelectRegion,
  onClearSelection,
}: PropertiesPanelProps): React.ReactElement {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const selectedFrame = selectedRegionName && texture
    ? texture.frames[selectedRegionName]
    : null;

  const regionNames = texture ? Object.keys(texture.frames) : [];

  // Close confirmation when selection changes
  useEffect(() => {
    setShowDeleteConfirm(false);
  }, [selectedRegionName]);

  const handleCreateRegion = useCallback((name: string, frame: Frame) => {
    onCreateRegion?.(name, frame);
  }, [onCreateRegion]);

  const handleUpdateRegion = useCallback((name: string, frame: Frame) => {
    const isRenamed = selectedRegionName && name !== selectedRegionName;
    if (isRenamed) {
      onRenameRegion?.(selectedRegionName, name);
      onUpdateRegion?.(name, frame);
      return;
    }

    onUpdateRegion?.(name, frame);
  }, [selectedRegionName, onRenameRegion, onUpdateRegion]);

  const handleRequestDelete = useCallback(() => {
    setShowDeleteConfirm(true);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (!selectedRegionName) return;

    onDeleteRegion?.(selectedRegionName);
    setShowDeleteConfirm(false);
  }, [selectedRegionName, onDeleteRegion]);

  const handleCancelDelete = useCallback(() => {
    setShowDeleteConfirm(false);
  }, []);

  const handleDeselect = useCallback(() => {
    onSelectRegion?.('');
    onClearSelection?.();
    setShowDeleteConfirm(false);
  }, [onSelectRegion, onClearSelection]);

  return (
    <div className="properties-panel">
      <div className="panel-section">
        <h3 className="panel-title">Properties</h3>

        <PanelContent
          showDeleteConfirm={showDeleteConfirm}
          selectedRegionName={selectedRegionName}
          selectedFrame={selectedFrame}
          selectionRect={selectionRect}
          regionNames={regionNames}
          onCreateRegion={handleCreateRegion}
          onUpdateRegion={handleUpdateRegion}
          onRequestDelete={handleRequestDelete}
          onConfirmDelete={handleConfirmDelete}
          onCancelDelete={handleCancelDelete}
          onDeselect={handleDeselect}
          onClearSelection={onClearSelection}
        />
      </div>

      <div className="panel-section panel-section-fill">
        <h4 className="panel-subtitle">Regions ({regionNames.length})</h4>
        <RegionList
          regionNames={regionNames}
          selectedName={selectedRegionName}
          onSelect={onSelectRegion}
        />
      </div>
    </div>
  );
}

interface PanelContentProps {
  showDeleteConfirm: boolean;
  selectedRegionName: string | null;
  selectedFrame: Frame | null;
  selectionRect: { x: number; y: number; w: number; h: number } | null;
  regionNames: string[];
  onCreateRegion: (name: string, frame: Frame) => void;
  onUpdateRegion: (name: string, frame: Frame) => void;
  onRequestDelete: () => void;
  onConfirmDelete: () => void;
  onCancelDelete: () => void;
  onDeselect: () => void;
  onClearSelection?: () => void;
}

function PanelContent({
  showDeleteConfirm,
  selectedRegionName,
  selectedFrame,
  selectionRect,
  regionNames,
  onCreateRegion,
  onUpdateRegion,
  onRequestDelete,
  onConfirmDelete,
  onCancelDelete,
  onDeselect,
  onClearSelection,
}: PanelContentProps): React.ReactElement {
  if (showDeleteConfirm && selectedRegionName) {
    return (
      <DeleteConfirmation
        regionName={selectedRegionName}
        onConfirm={onConfirmDelete}
        onCancel={onCancelDelete}
      />
    );
  }

  if (selectedFrame && selectedRegionName) {
    return (
      <RegionForm
        mode="edit"
        initialName={selectedRegionName}
        rect={selectedFrame.frame}
        existingNames={regionNames}
        onSubmit={onUpdateRegion}
        onDelete={onRequestDelete}
        onCancel={onDeselect}
      />
    );
  }

  if (selectionRect) {
    return (
      <RegionForm
        mode="create"
        rect={selectionRect}
        existingNames={regionNames}
        onSubmit={onCreateRegion}
        onCancel={onClearSelection}
      />
    );
  }

  return (
    <>
      <p className="panel-hint">
        Click and drag on the canvas to select an area, or click an existing region to edit it
      </p>
      <p className="panel-hint keyboard-hints">
        <strong>Shortcuts:</strong> G = Toggle Grid, Esc = Deselect, Del = Delete
      </p>
    </>
  );
}

interface DeleteConfirmationProps {
  regionName: string;
  onConfirm: () => void;
  onCancel: () => void;
}

function DeleteConfirmation({
  regionName,
  onConfirm,
  onCancel,
}: DeleteConfirmationProps): React.ReactElement {
  const cancelRef = useRef<HTMLButtonElement>(null);

  // Focus the cancel button on mount for safety
  useEffect(() => {
    cancelRef.current?.focus();
  }, []);

  // Handle escape to cancel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      onCancel();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onCancel]);

  return (
    <div className="delete-confirmation">
      <p className="delete-confirmation-message">
        Delete region <strong>&quot;{regionName}&quot;</strong>?
      </p>
      <p className="delete-confirmation-warning">
        This action cannot be undone.
      </p>
      <div className="form-actions">
        <button
          type="button"
          className="form-button form-button-danger"
          onClick={onConfirm}
        >
          Delete
        </button>
        <button
          ref={cancelRef}
          type="button"
          className="form-button"
          onClick={onCancel}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
