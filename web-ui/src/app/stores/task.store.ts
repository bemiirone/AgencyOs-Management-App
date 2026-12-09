import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withReduxDevtools, devtoolsSend } from './with-redux-devtools';
import { Task } from '../shared/models/task.model';
import { PaginatedResponse } from '../shared/models/paginated-response.model';
import { API_CONFIG } from '../core/config/api.config';
import { ToastService } from '../core/services/toast.service';

export const TaskStore = signalStore(
  { providedIn: 'root' },
  withState({
    tasks: [] as Task[],
    selectedTask: null as Task | null,
    isLoading: false,
    error: null as string | null,
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  }),
  withReduxDevtools('TaskStore'),
  withMethods((store) => {
    const http = inject(HttpClient);
    const toast = inject(ToastService);

    return {
      loadTasks(page = 1, limit = 10) {
        patchState(store, { isLoading: true, error: null });

        return http.get<PaginatedResponse<Task>>(API_CONFIG.TASKS.LIST(page, limit)).pipe(
          tap((response) => {
            patchState(store, {
              tasks: response.data,
              total: response.total,
              page: response.page,
              limit: response.limit,
              totalPages: response.totalPages,
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'loadTasks');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load tasks',
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'loadTasks failed');
            return throwError(() => error);
          })
        );
      },

      loadAllTasks() {
        patchState(store, { isLoading: true, error: null });

        return http.get<PaginatedResponse<Task>>(API_CONFIG.TASKS.LIST(1, 1000)).pipe(
          tap((response) => {
            patchState(store, {
              tasks: response.data,
              total: response.total,
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'loadAllTasks');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load tasks',
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'loadAllTasks failed');
            return throwError(() => error);
          })
        );
      },

      loadTasksByProject(projectId: string) {
        patchState(store, { isLoading: true, error: null });

        return http.get<Task[]>(API_CONFIG.TASKS.BY_PROJECT(projectId)).pipe(
          tap((tasks) => {
            patchState(store, {
              tasks,
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'loadTasksByProject');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load tasks',
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'loadTasksByProject failed');
            return throwError(() => error);
          })
        );
      },

      loadTask(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.get<Task>(API_CONFIG.TASKS.DETAIL(id)).pipe(
          tap((task) => {
            patchState(store, {
              selectedTask: task,
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'loadTask');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load task',
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'loadTask failed');
            return throwError(() => error);
          })
        );
      },

      createTask(data: Partial<Task>) {
        patchState(store, { isLoading: true, error: null });

        return http.post<Task>(API_CONFIG.TASKS.CREATE, data).pipe(
          tap((task) => {
            patchState(store, {
              tasks: [...store.tasks(), task],
              isLoading: false,
            });
            toast.success('Task created successfully');
            devtoolsSend(store, 'TaskStore', 'createTask');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to create task',
              isLoading: false,
            });
            toast.error('Failed to create task');
            devtoolsSend(store, 'TaskStore', 'createTask failed');
            return throwError(() => error);
          })
        );
      },

      updateTask(id: string, data: Partial<Task>) {
        patchState(store, { isLoading: true, error: null });

        return http.patch<Task>(API_CONFIG.TASKS.UPDATE(id), data).pipe(
          tap((task) => {
            patchState(store, {
              tasks: store.tasks().map((t) => (t._id === id ? task : t)),
              selectedTask: task,
              isLoading: false,
            });
            toast.success('Task updated successfully');
            devtoolsSend(store, 'TaskStore', 'updateTask');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to update task',
              isLoading: false,
            });
            toast.error('Failed to update task');
            devtoolsSend(store, 'TaskStore', 'updateTask failed');
            return throwError(() => error);
          })
        );
      },

      updateTaskStatus(id: string, status: Task['status']) {
        patchState(store, { isLoading: true, error: null });

        return http.patch<Task>(API_CONFIG.TASKS.UPDATE_STATUS(id), { status }).pipe(
          tap((task) => {
            patchState(store, {
              tasks: store.tasks().map((t) => (t._id === id ? task : t)),
              selectedTask: task,
              isLoading: false,
            });
            devtoolsSend(store, 'TaskStore', 'updateTaskStatus');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to update task status',
              isLoading: false,
            });
            toast.error('Failed to update task status');
            devtoolsSend(store, 'TaskStore', 'updateTaskStatus failed');
            return throwError(() => error);
          })
        );
      },

      deleteTask(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.delete(API_CONFIG.TASKS.DELETE(id)).pipe(
          tap(() => {
            patchState(store, {
              tasks: store.tasks().filter((t) => t._id !== id),
              isLoading: false,
            });
            toast.success('Task deleted successfully');
            devtoolsSend(store, 'TaskStore', 'deleteTask');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to delete task',
              isLoading: false,
            });
            toast.error('Failed to delete task');
            devtoolsSend(store, 'TaskStore', 'deleteTask failed');
            return throwError(() => error);
          })
        );
      },
    };
  })
);

export type TaskStoreInstance = InstanceType<typeof TaskStore>;
