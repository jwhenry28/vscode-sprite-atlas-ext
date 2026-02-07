import React, { useState, useCallback, useRef, useEffect, useMemo } from 'react';

interface RegionListProps {
  regionNames: string[];
  selectedName: string | null;
  onSelect?: (name: string) => void;
}

export function RegionList({
  regionNames,
  selectedName,
  onSelect,
}: RegionListProps): React.ReactElement {
  const [searchQuery, setSearchQuery] = useState('');
  const listRef = useRef<HTMLUListElement>(null);
  const selectedRef = useRef<HTMLLIElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Filter regions by search query
  const filteredNames = useMemo(() => {
    if (!searchQuery.trim()) {
      return regionNames;
    }
    const query = searchQuery.toLowerCase();
    return regionNames.filter((name) =>
      name.toLowerCase().includes(query)
    );
  }, [regionNames, searchQuery]);

  // Scroll selected item into view
  useEffect(() => {
    if (!selectedName || !selectedRef.current) return;

    selectedRef.current.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth',
    });
  }, [selectedName]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  const handleSearchKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSearchQuery('');
      searchInputRef.current?.blur();
      return;
    }

    if (e.key === 'ArrowDown' && filteredNames.length > 0) {
      e.preventDefault();
      listRef.current?.focus();
      const hasNoSelection = !selectedName || !filteredNames.includes(selectedName);
      if (hasNoSelection) {
        onSelect?.(filteredNames[0]);
      }
      return;
    }

    if (e.key === 'Enter' && filteredNames.length === 1) {
      e.preventDefault();
      onSelect?.(filteredNames[0]);
    }
  }, [filteredNames, selectedName, onSelect]);

  const handleListKeyDown = useCallback((e: React.KeyboardEvent) => {
    const currentIndex = selectedName
      ? filteredNames.indexOf(selectedName)
      : -1;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        const hasNextItem = currentIndex < filteredNames.length - 1;
        const hasNoCurrentItem = currentIndex === -1 && filteredNames.length > 0;
        if (hasNextItem) {
          onSelect?.(filteredNames[currentIndex + 1]);
        } else if (hasNoCurrentItem) {
          onSelect?.(filteredNames[0]);
        }
        break;

      case 'ArrowUp':
        e.preventDefault();
        const hasPreviousItem = currentIndex > 0;
        if (hasPreviousItem) {
          onSelect?.(filteredNames[currentIndex - 1]);
        } else if (currentIndex === 0) {
          searchInputRef.current?.focus();
        }
        break;

      case 'Home':
        e.preventDefault();
        if (filteredNames.length > 0) {
          onSelect?.(filteredNames[0]);
        }
        break;

      case 'End':
        e.preventDefault();
        if (filteredNames.length > 0) {
          onSelect?.(filteredNames[filteredNames.length - 1]);
        }
        break;
    }
  }, [filteredNames, selectedName, onSelect]);

  if (regionNames.length === 0) {
    return (
      <div className="region-list-empty">
        <p className="panel-hint">No regions defined</p>
        <p className="panel-hint" style={{ marginTop: 4, fontSize: '0.85em' }}>
          Draw a selection on the canvas to create one
        </p>
      </div>
    );
  }

  return (
    <div className="region-list-container">
      {regionNames.length > 5 && (
        <div className="region-search">
          <input
            ref={searchInputRef}
            type="text"
            className="region-search-input"
            placeholder="Search regions..."
            value={searchQuery}
            onChange={handleSearchChange}
            onKeyDown={handleSearchKeyDown}
          />
          {searchQuery && (
            <button
              className="region-search-clear"
              onClick={() => setSearchQuery('')}
              title="Clear search"
            >
              ×
            </button>
          )}
        </div>
      )}

      {filteredNames.length === 0 ? (
        <p className="panel-hint" style={{ padding: '8px 0' }}>
          No regions match &quot;{searchQuery}&quot;
        </p>
      ) : (
        <ul
          ref={listRef}
          className="region-list"
          tabIndex={0}
          onKeyDown={handleListKeyDown}
          role="listbox"
          aria-label="Regions"
          aria-activedescendant={selectedName ? `region-${selectedName}` : undefined}
        >
          {filteredNames.map((name) => {
            const isSelected = name === selectedName;
            const originalIndex = regionNames.indexOf(name);
            return (
              <li
                key={name}
                ref={isSelected ? selectedRef : undefined}
                id={`region-${name}`}
                className={`region-list-item ${isSelected ? 'selected' : ''}`}
                onClick={() => onSelect?.(name)}
                role="option"
                aria-selected={isSelected}
                tabIndex={-1}
              >
                <span className="region-list-item-index">{originalIndex + 1}</span>
                <span className="region-list-item-name">{name}</span>
              </li>
            );
          })}
        </ul>
      )}

      {searchQuery && filteredNames.length > 0 && filteredNames.length < regionNames.length && (
        <p className="region-list-count">
          Showing {filteredNames.length} of {regionNames.length}
        </p>
      )}
    </div>
  );
}
