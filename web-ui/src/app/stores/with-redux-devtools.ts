import { signalStoreFeature, withHooks, patchState, watchState, getState } from '@ngrx/signals';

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

export function withReduxDevtools(name: string) {
  return signalStoreFeature(
    withHooks({
      onInit(store) {
        const conn = typeof window !== 'undefined'
          ? window.__REDUX_DEVTOOLS_EXTENSION__?.connect({ name, maxAge: 50 })
          : undefined;

        if (!conn) return;

        // Send initial state
        conn.init(getState(store));

        // Watch for state changes and send to DevTools
        watchState(store, (state) => {
          conn.send('@ngrx/signals: update', state);
        });

        // Support time-travel debugging
        conn.subscribe((message) => {
          if (message.type === 'DISPATCH' && message.state) {
            try {
              const parsedState = JSON.parse(message.state);
              // Remove internal devtools state if present
              const { __devtoolsName, ...rest } = parsedState;
              patchState(store, rest as Record<string, unknown>);
            } catch {
              // Ignore parse errors
            }
          }
        });
      },
    })
  );
}
