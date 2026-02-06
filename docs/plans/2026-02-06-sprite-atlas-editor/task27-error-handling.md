# Task 27: Error Handling and Validation

**Files:**
- Create: `webview/src/components/ErrorBanner.tsx`
- Modify: `webview/src/App.tsx` - Display errors from extension
- Modify: `webview/src/hooks/useAtlasState.ts` - Add error state
- Modify: `webview/src/styles/main.css` - Add error styles

---

## Step 1: Create ErrorBanner component

```bash
cat > webview/src/components/ErrorBanner.tsx << 'EOF'
import React, { useCallback } from 'react';

interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, onDismiss }: ErrorBannerProps): React.ReactElement {
  const handleDismiss = useCallback(() => {
    onDismiss?.();
  }, [onDismiss]);

  return (
    <div className="error-banner" role="alert">
      <span className="error-banner-icon">⚠️</span>
      <span className="error-banner-message">{message}</span>
      {onDismiss && (
        <button
          className="error-banner-dismiss"
          onClick={handleDismiss}
          aria-label="Dismiss error"
        >
          ×
        </button>
      )}
    </div>
  );
}
EOF
```

---

## Step 2: Update components index

```bash
cat > webview/src/components/index.ts << 'EOF'
export { SpriteCanvas } from './Canvas';
export { PropertiesPanel } from './PropertiesPanel';
export { Toolbar } from './Toolbar';
export { ErrorBanner } from './ErrorBanner';
EOF
```

---

## Step 3: Add error state to useAtlasState

Add to `webview/src/hooks/useAtlasState.ts`:

```typescript
// Add to AtlasState:
error: string | null;

// Add to initialState:
error: null,

// Add to AtlasAction:
| { type: 'SET_ERROR'; error: string | null }

// Add case:
case 'SET_ERROR':
  return { ...state, error: action.error };

// Add to AtlasActions:
setError: (error: string | null) => void;

// Add implementation:
setError: useCallback((error) => {
  dispatch({ type: 'SET_ERROR', error });
}, []),
```

---

## Step 4: Update App to handle errors

```typescript
// In message handler, update error case:
case 'error':
  console.error('Extension error:', message.message);
  actions.setError(message.message);
  break;

// Add error dismissal handler:
const handleDismissError = useCallback(() => {
  actions.setError(null);
}, [actions]);

// In JSX, add error banner after toolbar:
{state.error && (
  <ErrorBanner
    message={state.error}
    onDismiss={handleDismissError}
  />
)}
```

---

## Step 5: Add error banner styles

```bash
cat >> webview/src/styles/main.css << 'EOF'

/* Error Banner */
.error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  background: rgba(241, 76, 76, 0.15);
  border-bottom: 1px solid rgba(241, 76, 76, 0.3);
  color: #f14c4c;
}

.error-banner-icon {
  flex-shrink: 0;
}

.error-banner-message {
  flex: 1;
  font-size: 0.9em;
}

.error-banner-dismiss {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  padding: 0;
  background: transparent;
  border: none;
  color: inherit;
  cursor: pointer;
  font-size: 18px;
  opacity: 0.7;
}

.error-banner-dismiss:hover {
  opacity: 1;
}
EOF
```

---

## Step 6: Add validation for region names in the form

The RegionForm already validates names. Ensure it shows errors for:
- Empty name
- Invalid characters
- Duplicate names

This is already implemented in Task 16.

---

## Step 7: Verify compilation

Run:
```bash
npm run compile
```

Expected: No errors

---

## Step 8: Manual test

1. Open VSCode with the extension (F5)
2. Open `atlas.json`
3. Try to add a texture with an unsupported format (if possible) - verify error banner shows
4. Click dismiss (X) on error banner - verify it disappears
5. Create a region with invalid name - verify inline error shows
6. Verify form validation still works (empty, invalid chars, duplicates)

---

## Step 9: Commit

```bash
git add -A
git commit -m "feat: add error banner for extension errors and validation feedback"
```
