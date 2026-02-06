# Task 26: Region Search/Filter

**Files:**
- Modify: `webview/src/components/PropertiesPanel/RegionList.tsx` - Add search input
- Modify: `webview/src/styles/main.css` - Add search styles

---

## Step 1: Add search to RegionList

```bash
cat > webview/src/components/PropertiesPanel/RegionList.tsx << 'EOF'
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
    if (selectedName && selectedRef.current) {
      selectedRef.current.scrollIntoView({
        block: 'nearest',
        behavior: 'smooth',
      });
    }
  }, [selectedName]);

  // Clear search when region list changes significantly
  useEffect(() => {
    if (searchQuery && filteredNames.length === 0 && regionNames.length > 0) {
      // Keep search, user might be in the middle of typing
    }
  }, [regionNames, searchQuery, filteredNames.length]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  }, []);

  const handleSearchKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setSearchQuery('');
      searchInputRef.current?.blur();
    } else if (e.key === 'ArrowDown' && filteredNames.length > 0) {
      e.preventDefault();
      listRef.current?.focus();
      if (!selectedName || !filteredNames.includes(selectedName)) {
        onSelect?.(filteredNames[0]);
      }
    } else if (e.key === 'Enter' && filteredNames.length === 1) {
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
        if (currentIndex < filteredNames.length - 1) {
          onSelect?.(filteredNames[currentIndex + 1]);
        } else if (currentIndex === -1 && filteredNames.length > 0) {
          onSelect?.(filteredNames[0]);
        }
        break;

      case 'ArrowUp':
        e.preventDefault();
        if (currentIndex > 0) {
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
          No regions match "{searchQuery}"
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
          {filteredNames.map((name, index) => {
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
EOF
```

---

## Step 2: Add search styles

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Region Search */
.region-list-container {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

.region-search {
  position: relative;
  margin-bottom: 8px;
  flex-shrink: 0;
}

.region-search-input {
  width: 100%;
  padding: 6px 28px 6px 8px;
  background: var(--input-bg);
  color: var(--input-fg);
  border: 1px solid var(--input-border);
  border-radius: 3px;
  font-size: 0.9em;
}

.region-search-input:focus {
  outline: none;
  border-color: var(--focus-border);
}

.region-search-input::placeholder {
  opacity: 0.6;
}

.region-search-clear {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  width: 20px;
  height: 20px;
  padding: 0;
  background: transparent;
  border: none;
  color: var(--foreground);
  opacity: 0.6;
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
}

.region-search-clear:hover {
  opacity: 1;
}

.region-list-count {
  padding: 4px 0;
  font-size: 0.8em;
  opacity: 0.6;
  text-align: center;
  flex-shrink: 0;
}
EOF
```

---

## Step 3: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 4: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json` (with many regions)
3. Verify search input appears when more than 5 regions
4. Type in search - verify list filters
5. Press Escape - verify search clears
6. Type and press Enter when 1 result - verify it selects
7. Clear search with X button - verify list resets

---

## Step 5: Commit

```bash
git add -A
git commit -m "feat: add search/filter to region list"
```
