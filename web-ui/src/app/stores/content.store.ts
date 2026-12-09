import { inject } from '@angular/core';
import { catchError, tap, throwError } from 'rxjs';
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withReduxDevtools, devtoolsSend } from './with-redux-devtools';
import { ContentService, ContentEntry } from '../shared/services/content.service';

export const ContentStore = signalStore(
  { providedIn: 'root' },
  withState({
    entries: new Map<string, string>(),
    isLoaded: false,
    isLoading: false,
  }),
  withReduxDevtools('ContentStore'),
  withMethods((store) => {
    const contentService = inject(ContentService);

    return {
      content(key: string): string {
        return store.entries().get(key) ?? key;
      },

      contentWithParams(key: string, params: Record<string, string | number> = {}): string {
        let value = store.entries().get(key) ?? key;
        for (const [paramKey, paramValue] of Object.entries(params)) {
          value = value.replace(new RegExp(`{{${paramKey}}}`, 'g'), String(paramValue));
        }
        return value;
      },

      loadAll() {
        patchState(store, { isLoading: true });

        return contentService.loadAll().pipe(
          tap((entries: ContentEntry[]) => {
            const map = new Map<string, string>();
            for (const entry of entries) {
              map.set(entry.key, entry.value);
            }
            patchState(store, { entries: map, isLoaded: true, isLoading: false });
            devtoolsSend(store, 'ContentStore', 'loadAll success');
          }),
          catchError((error) => {
            patchState(store, { isLoading: false });
            devtoolsSend(store, 'ContentStore', 'loadAll failed');
            return throwError(() => error);
          }),
        );
      },
    };
  })
);

export type ContentStoreInstance = InstanceType<typeof ContentStore>;