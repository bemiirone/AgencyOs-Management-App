import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { signalStore, withState, withMethods, withHooks, patchState } from '@ngrx/signals';
import { withReduxDevtools, devtoolsSend } from './with-redux-devtools';
import { User } from '../shared/models/user.model';
import { API_CONFIG } from '../core/config/api.config';
import { StorageService } from '../core/services/storage.service';
import { AuthResponse } from './auth.types';

export const AuthStore = signalStore(
  { providedIn: 'root' },
  withState({
    user: null as User | null,
    token: null as string | null,
    isAuthenticated: false,
    isLoading: false,
    error: null as string | null,
  }),
  withReduxDevtools('AuthStore'),
  withHooks({
    onInit(store) {
      const storage = inject(StorageService);
      const token = storage.getToken();
      patchState(store, { token, isAuthenticated: !!token });
    },
  }),
  withMethods((store) => {
    const http = inject(HttpClient);
    const storage = inject(StorageService);

    return {
      login(email: string, password: string) {
        patchState(store, { isLoading: true, error: null });

        return http.post<AuthResponse>(API_CONFIG.AUTH.LOGIN, { email, password }).pipe(
          tap((response: AuthResponse) => {
            storage.setToken(response.accessToken);
            storage.setUser(response.user);
            patchState(store, {
              user: response.user,
              token: response.accessToken,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
            devtoolsSend(store, 'AuthStore', 'login success');
          }),
          catchError((error) => {
            patchState(store, { isLoading: false, error: error.error?.message || 'Login failed' });
            devtoolsSend(store, 'AuthStore', 'login failed');
            return throwError(() => error);
          })
        );
      },

      register(name: string, email: string, password: string) {
        patchState(store, { isLoading: true, error: null });

        return http.post<AuthResponse>(API_CONFIG.AUTH.REGISTER, { name, email, password }).pipe(
          tap((response: AuthResponse) => {
            storage.setToken(response.accessToken);
            storage.setUser(response.user);
            patchState(store, {
              user: response.user,
              token: response.accessToken,
              isAuthenticated: true,
              isLoading: false,
              error: null,
            });
            devtoolsSend(store, 'AuthStore', 'register success');
          }),
          catchError((error) => {
            patchState(store, { isLoading: false, error: error.error?.message || 'Registration failed' });
            devtoolsSend(store, 'AuthStore', 'register failed');
            return throwError(() => error);
          })
        );
      },

      logout() {
        storage.clear();
        patchState(store, {
          user: null,
          token: null,
          isAuthenticated: false,
          isLoading: false,
          error: null,
        });
        devtoolsSend(store, 'AuthStore', 'logout');
      },

      hasRole(role: string): boolean {
        return store.user()?.role === role;
      },
    };
  })
);

export type AuthStoreInstance = InstanceType<typeof AuthStore>;
