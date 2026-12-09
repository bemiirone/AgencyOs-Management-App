import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withReduxDevtools, devtoolsSend } from './with-redux-devtools';
import { Notification } from '../shared/models/notification.model';
import { API_CONFIG } from '../core/config/api.config';

export const NotificationStore = signalStore(
  { providedIn: 'root' },
  withState({
    notifications: [] as Notification[],
    unreadCount: 0,
    isLoading: false,
  }),
  withReduxDevtools('NotificationStore'),
  withMethods((store) => {
    const http = inject(HttpClient);

    return {
      loadNotifications() {
        patchState(store, { isLoading: true });

        return http.get<Notification[]>(API_CONFIG.NOTIFICATIONS.LIST).pipe(
          tap((notifications: Notification[]) => {
            const pending = notifications.filter((n: Notification) => n.status === 'pending');
            patchState(store, {
              notifications: pending,
              unreadCount: pending.length,
              isLoading: false,
            });
          }),
          catchError((error) => {
            patchState(store, { isLoading: false });
            return throwError(() => error);
          })
        );
      },

      markAsRead(id: string) {
        return http.patch<Notification>(API_CONFIG.NOTIFICATIONS.MARK_READ(id), {}).pipe(
          tap(() => {
            const updated = store.notifications().map((n: Notification) =>
              n._id === id ? { ...n, status: 'sent' as const } : n
            );
            patchState(store, {
              notifications: updated,
              unreadCount: updated.filter((n: Notification) => n.status === 'pending').length,
            });
            devtoolsSend(store, 'NotificationStore', 'markAsRead');
          }),
          catchError((error) => {
            devtoolsSend(store, 'NotificationStore', 'markAsRead failed');
            return throwError(() => error);
          })
        );
      },

      dismissReadNotifications() {
        const pending = store.notifications().filter((n: Notification) => n.status === 'pending');
        patchState(store, {
          notifications: pending,
          unreadCount: pending.length,
        });
      },
    };
  })
);

export type NotificationStoreInstance = InstanceType<typeof NotificationStore>;
