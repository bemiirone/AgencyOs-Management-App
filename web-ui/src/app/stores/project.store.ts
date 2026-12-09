import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withReduxDevtools, devtoolsSend } from './with-redux-devtools';
import { Project } from '../shared/models/project.model';
import { PaginatedResponse } from '../shared/models/paginated-response.model';
import { API_CONFIG } from '../core/config/api.config';
import { ToastService } from '../core/services/toast.service';

export const ProjectStore = signalStore(
  { providedIn: 'root' },
  withState({
    projects: [] as Project[],
    selectedProject: null as Project | null,
    isLoading: false,
    error: null as string | null,
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
  }),
  withReduxDevtools('ProjectStore'),
  withMethods((store) => {
    const http = inject(HttpClient);
    const toast = inject(ToastService);

    return {
      loadProjects(page = 1, limit = 10) {
        patchState(store, { isLoading: true, error: null });

        return http.get<PaginatedResponse<Project>>(API_CONFIG.PROJECTS.LIST(page, limit)).pipe(
          tap((response) => {
            patchState(store, {
              projects: response.data,
              total: response.total,
              page: response.page,
              limit: response.limit,
              totalPages: response.totalPages,
              isLoading: false,
            });
            devtoolsSend(store, 'ProjectStore', 'loadProjects');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load projects',
              isLoading: false,
            });
            devtoolsSend(store, 'ProjectStore', 'loadProjects failed');
            return throwError(() => error);
          })
        );
      },

      loadAllProjects() {
        patchState(store, { isLoading: true, error: null });

        return http.get<PaginatedResponse<Project>>(API_CONFIG.PROJECTS.LIST(1, 1000)).pipe(
          tap((response) => {
            patchState(store, {
              projects: response.data,
              total: response.total,
              isLoading: false,
            });
            devtoolsSend(store, 'ProjectStore', 'loadAllProjects');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load projects',
              isLoading: false,
            });
            devtoolsSend(store, 'ProjectStore', 'loadAllProjects failed');
            return throwError(() => error);
          })
        );
      },

      loadProject(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.get<Project>(API_CONFIG.PROJECTS.DETAIL(id)).pipe(
          tap((project) => {
            patchState(store, {
              selectedProject: project,
              isLoading: false,
            });
            devtoolsSend(store, 'ProjectStore', 'loadProject');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load project',
              isLoading: false,
            });
            devtoolsSend(store, 'ProjectStore', 'loadProject failed');
            return throwError(() => error);
          })
        );
      },

      createProject(data: Partial<Project>) {
        patchState(store, { isLoading: true, error: null });

        return http.post<Project>(API_CONFIG.PROJECTS.CREATE, data).pipe(
          tap((project) => {
            patchState(store, {
              projects: [...store.projects(), project],
              isLoading: false,
            });
            toast.success('Project created successfully');
            devtoolsSend(store, 'ProjectStore', 'createProject');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to create project',
              isLoading: false,
            });
            toast.error('Failed to create project');
            devtoolsSend(store, 'ProjectStore', 'createProject failed');
            return throwError(() => error);
          })
        );
      },

      updateProject(id: string, data: Partial<Project>) {
        patchState(store, { isLoading: true, error: null });

        return http.patch<Project>(API_CONFIG.PROJECTS.UPDATE(id), data).pipe(
          tap((project) => {
            patchState(store, {
              projects: store.projects().map((p: Project) => (p._id === id ? project : p)),
              selectedProject: project,
              isLoading: false,
            });
            toast.success('Project updated successfully');
            devtoolsSend(store, 'ProjectStore', 'updateProject');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to update project',
              isLoading: false,
            });
            toast.error('Failed to update project');
            devtoolsSend(store, 'ProjectStore', 'updateProject failed');
            return throwError(() => error);
          })
        );
      },

      deleteProject(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.delete(API_CONFIG.PROJECTS.DELETE(id)).pipe(
          tap(() => {
            patchState(store, {
              projects: store.projects().filter((p: Project) => p._id !== id),
              isLoading: false,
            });
            toast.success('Project deleted successfully');
            devtoolsSend(store, 'ProjectStore', 'deleteProject');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to delete project',
              isLoading: false,
            });
            toast.error('Failed to delete project');
            devtoolsSend(store, 'ProjectStore', 'deleteProject failed');
            return throwError(() => error);
          })
        );
      },
    };
  })
);

export type ProjectStoreInstance = InstanceType<typeof ProjectStore>;
