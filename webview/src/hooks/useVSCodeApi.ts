import { useCallback, useEffect, useRef } from 'react';
import type { ExtensionMessage, WebviewMessage } from '../types';

interface VSCodeApi {
  postMessage(message: unknown): void;
  getState(): unknown;
  setState(state: unknown): void;
}

declare function acquireVsCodeApi(): VSCodeApi;

// Singleton - VSCode API can only be acquired once
let vscodeApi: VSCodeApi | null = null;

function getVSCodeApi(): VSCodeApi {
  if (!vscodeApi) {
    vscodeApi = acquireVsCodeApi();
  }
  return vscodeApi;
}

interface UseVSCodeApiOptions {
  onMessage?: (message: ExtensionMessage) => void;
}

interface UseVSCodeApiResult {
  postMessage: (message: WebviewMessage) => void;
  getState: <T>() => T | undefined;
  setState: <T>(state: T) => void;
}

/**
 * Hook for communicating with the VSCode extension host.
 */
export function useVSCodeApi(options: UseVSCodeApiOptions = {}): UseVSCodeApiResult {
  const { onMessage } = options;
  const onMessageRef = useRef(onMessage);

  // Keep ref updated to avoid stale closures
  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  // Subscribe to messages from extension
  useEffect(() => {
    const handleMessage = (event: MessageEvent<ExtensionMessage>) => {
      onMessageRef.current?.(event.data);
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const postMessage = useCallback((message: WebviewMessage) => {
    getVSCodeApi().postMessage(message);
  }, []);

  const getState = useCallback(<T>(): T | undefined => {
    return getVSCodeApi().getState() as T | undefined;
  }, []);

  const setState = useCallback(<T>(state: T): void => {
    getVSCodeApi().setState(state);
  }, []);

  return { postMessage, getState, setState };
}

/**
 * Signal to extension that webview is ready.
 * Call once on mount.
 */
export function signalReady(): void {
  getVSCodeApi().postMessage({ type: 'ready' });
}