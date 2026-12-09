import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { signalStore, withState, withMethods, withHooks, patchState } from '@ngrx/signals';
import { withReduxDevtools, devtoolsSend } from './with-redux-devtools';
import { TimeEntry } from '../shared/models/time-entry.model';
import { API_CONFIG } from '../core/config/api.config';
import { ToastService } from '../core/services/toast.service';
import { WebSocketService } from '../core/services/websocket.service';

function _formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

function _formatDurationShort(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export const TimeEntryStore = signalStore(
  { providedIn: 'root' },
  withState({
    entries: [] as TimeEntry[],
    runningEntry: null as TimeEntry | null,
    isLoading: false,
    error: null as string | null,
    elapsedSeconds: 0,
  }),
  withReduxDevtools('TimeEntryStore'),
  withHooks({
    onInit(store) {
      const ws = inject(WebSocketService);

      ws.on<{ timeEntryId: string; elapsed: number }>('timerTick', (data) => {
        if (store.runningEntry()?._id === data.timeEntryId) {
          patchState(store, { elapsedSeconds: data.elapsed });
        }
      });
    },
  }),
  withMethods((store) => {
    const http = inject(HttpClient);
    const toast = inject(ToastService);
    const ws = inject(WebSocketService);

    return {
      loadEntries(userId?: string) {
        patchState(store, { isLoading: true, error: null });

        const url = userId
          ? `${API_CONFIG.TIME_ENTRIES.LIST}?userId=${userId}`
          : API_CONFIG.TIME_ENTRIES.LIST;

        return http.get<TimeEntry[]>(url).pipe(
          tap((entries) => {
            patchState(store, { entries, isLoading: false });
            devtoolsSend(store, 'TimeEntryStore', 'loadEntries');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load time entries',
              isLoading: false,
            });
            devtoolsSend(store, 'TimeEntryStore', 'loadEntries failed');
            return throwError(() => error);
          })
        );
      },

      loadEntriesByProject(projectId: string) {
        patchState(store, { isLoading: true, error: null });

        return http.get<TimeEntry[]>(API_CONFIG.TIME_ENTRIES.BY_PROJECT(projectId)).pipe(
          tap((entries) => {
            patchState(store, { entries, isLoading: false });
            devtoolsSend(store, 'TimeEntryStore', 'loadEntries');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load time entries',
              isLoading: false,
            });
            devtoolsSend(store, 'TimeEntryStore', 'loadEntries failed');
            return throwError(() => error);
          })
        );
      },

      loadEntriesByTask(taskId: string) {
        patchState(store, { isLoading: true, error: null });

        return http.get<TimeEntry[]>(API_CONFIG.TIME_ENTRIES.BY_TASK(taskId)).pipe(
          tap((entries) => {
            patchState(store, { entries, isLoading: false });
            devtoolsSend(store, 'TimeEntryStore', 'loadEntries');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load time entries',
              isLoading: false,
            });
            devtoolsSend(store, 'TimeEntryStore', 'loadEntries failed');
            return throwError(() => error);
          })
        );
      },

      getRunningEntry() {
        return http.get<TimeEntry | null>(API_CONFIG.TIME_ENTRIES.RUNNING).pipe(
          tap((entry) => {
            if (entry) {
              patchState(store, { runningEntry: entry });
            }
          }),
          catchError((error) => {
            return throwError(() => error);
          })
        );
      },

      cleanupOrphanedTimers() {
        return http.post<{ cleaned: number }>(API_CONFIG.TIME_ENTRIES.CLEANUP_ORPHANED, {}).pipe(
          catchError((error) => {
            return throwError(() => error);
          })
        );
      },

      cleanupAllOrphanedTimers() {
        return http.post<{ cleaned: number }>(API_CONFIG.TIME_ENTRIES.CLEANUP_ALL_ORPHANED, {}).pipe(
          catchError((error) => {
            return throwError(() => error);
          })
        );
      },

      startTimer(data: { projectId: string; taskId?: string; description?: string; isBillable?: boolean }) {
        patchState(store, { isLoading: true, error: null });

        return http.post<TimeEntry>(API_CONFIG.TIME_ENTRIES.CREATE, data).pipe(
          tap((entry) => {
            patchState(store, {
              runningEntry: entry,
              entries: [entry, ...store.entries()],
              isLoading: false,
              elapsedSeconds: 0,
            });
            toast.info('Timer started');
            ws.emit('startTimer', { timeEntryId: entry._id });
            devtoolsSend(store, 'TimeEntryStore', 'startTimer');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to start timer',
              isLoading: false,
            });
            toast.error('Failed to start timer');
            devtoolsSend(store, 'TimeEntryStore', 'startTimer failed');
            return throwError(() => error);
          })
        );
      },

      stopTimer(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.post<TimeEntry>(API_CONFIG.TIME_ENTRIES.STOP(id), {}).pipe(
          tap((entry) => {
            patchState(store, {
              runningEntry: null,
              elapsedSeconds: 0,
              entries: store.entries().map((e) => (e._id === id ? entry : e)),
              isLoading: false,
            });
            const shortDuration = _formatDurationShort(entry.duration);
            toast.success(`Timer stopped — ${shortDuration}`);
            ws.emit('clearTimerTick', {});
            devtoolsSend(store, 'TimeEntryStore', 'stopTimer');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to stop timer',
              isLoading: false,
            });
            toast.error('Failed to stop timer');
            devtoolsSend(store, 'TimeEntryStore', 'stopTimer failed');
            return throwError(() => error);
          })
        );
      },

      deleteEntry(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.delete(API_CONFIG.TIME_ENTRIES.DELETE(id)).pipe(
          tap(() => {
            const entries = store.entries().filter((e) => e._id !== id);
            patchState(store, {
              entries,
              isLoading: false,
            });
            if (store.runningEntry()?._id === id) {
              patchState(store, { runningEntry: null });
            }
            toast.success('Time entry deleted');
            devtoolsSend(store, 'TimeEntryStore', 'deleteEntry');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to delete time entry',
              isLoading: false,
            });
            toast.error('Failed to delete time entry');
            devtoolsSend(store, 'TimeEntryStore', 'deleteEntry failed');
            return throwError(() => error);
          })
        );
      },

      formatDuration(seconds: number): string {
        return _formatDuration(seconds);
      },

      formatDurationShort(seconds: number): string {
        return _formatDurationShort(seconds);
      },
    };
  })
);

export type TimeEntryStoreInstance = InstanceType<typeof TimeEntryStore>;
