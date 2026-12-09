import { signalStoreFeature, withHooks, getState } from '@ngrx/signals';

interface DevtoolsConnection {
  subscribe: (listener: (message: { type: string; state?: string }) => void) => void;
  send: (action: string, state: unknown) => void;
  init: (state: unknown) => void;
  error: (error: string) => void;
}

declare global {
  interface Window {
    __REDUX_DEVTOOLS_EXTENSION__?: {
      connect: (options: { name: string; maxAge?: number }) => DevtoolsConnection | undefined;
    };
  }
}

// Global registry of DevTools connections keyed by store name
const devtoolsConnections = new Map<string, DevtoolsConnection>();

/** Send a named action to Redux DevTools with full state snapshot. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function devtoolsSend(store: any, storeName: string, actionName: string) {
  const conn = devtoolsConnections.get(storeName);
  if (conn) {
    conn.send(`${storeName}: ${actionName}`, getState(store));
  }
}

export function withReduxDevtools(name: string) {
  return signalStoreFeature(
    withHooks({
      onInit(store) {
        const conn = typeof window !== 'undefined'
          ? window.__REDUX_DEVTOOLS_EXTENSION__?.connect({ name, maxAge: 50 })
          : undefined;

        if (!conn) return;

        // Register connection globally so devtoolsSend can find it
        devtoolsConnections.set(name, conn);

        // Send initial state
        conn.init(getState(store));

        // Support time-travel debugging
        conn.subscribe((message) => {
          if (message.type === 'DISPATCH' && message.state) {
            // Read-only for signal stores
          }
        });
      },
    })
  );
}
