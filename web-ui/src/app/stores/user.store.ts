import { inject } from '@angular/core';
import { catchError, tap, throwError } from 'rxjs';
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withReduxDevtools, devtoolsSend } from './with-redux-devtools';
import { UserAdminService } from '../core/services/user-admin.service';
import { ToastService } from '../core/services/toast.service';
import { UserWithRole, CreateUserDto, UpdateUserDto } from './user.types';

export const UserStore = signalStore(
  { providedIn: 'root' },
  withState({
    users: [] as UserWithRole[],
    isLoading: false,
    error: null as string | null,
  }),
  withReduxDevtools('UserStore'),
  withMethods((store) => {
    const service = inject(UserAdminService);
    const toast = inject(ToastService);

    return {
      loadUsers() {
        patchState(store, { isLoading: true, error: null });

        return service.findAll().pipe(
          tap((users) => {
            patchState(store, { users, isLoading: false });
            devtoolsSend(store, 'UserStore', 'loadUsers');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load users',
              isLoading: false,
            });
            toast.error('Failed to load users');
            devtoolsSend(store, 'UserStore', 'loadUsers failed');
            return throwError(() => error);
          })
        );
      },

      createUser(data: CreateUserDto) {
        patchState(store, { isLoading: true, error: null });

        return service.create(data).pipe(
          tap((user) => {
            patchState(store, {
              users: [...store.users(), user],
              isLoading: false,
            });
            toast.success('User created successfully');
            devtoolsSend(store, 'UserStore', 'createUser');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to create user',
              isLoading: false,
            });
            toast.error('Failed to create user');
            devtoolsSend(store, 'UserStore', 'createUser failed');
            return throwError(() => error);
          })
        );
      },

      updateUser(id: string, data: UpdateUserDto) {
        patchState(store, { isLoading: true, error: null });

        return service.update(id, data).pipe(
          tap((user) => {
            patchState(store, {
              users: store.users().map((u: UserWithRole) => (u.id === id ? user : u)),
              isLoading: false,
            });
            toast.success('User updated successfully');
            devtoolsSend(store, 'UserStore', 'updateUser');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to update user',
              isLoading: false,
            });
            toast.error('Failed to update user');
            devtoolsSend(store, 'UserStore', 'updateUser failed');
            return throwError(() => error);
          })
        );
      },

      updateRole(id: string, role: string) {
        patchState(store, { isLoading: true, error: null });

        return service.updateRole(id, role).pipe(
          tap((user) => {
            patchState(store, {
              users: store.users().map((u: UserWithRole) => (u.id === id ? user : u)),
              isLoading: false,
            });
            toast.success('Role updated successfully');
            devtoolsSend(store, 'UserStore', 'updateRole');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to update role',
              isLoading: false,
            });
            toast.error('Failed to update role');
            devtoolsSend(store, 'UserStore', 'updateRole failed');
            return throwError(() => error);
          })
        );
      },

      softDelete(id: string) {
        patchState(store, { isLoading: true, error: null });

        return service.softDelete(id).pipe(
          tap(() => {
            patchState(store, {
              users: store.users().map((u: UserWithRole) => (u.id === id ? { ...u, isActive: false } : u)),
              isLoading: false,
            });
            toast.success('User deactivated');
            devtoolsSend(store, 'UserStore', 'softDelete');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to deactivate user',
              isLoading: false,
            });
            toast.error('Failed to deactivate user');
            devtoolsSend(store, 'UserStore', 'softDelete failed');
            return throwError(() => error);
          })
        );
      },

      reactivate(id: string) {
        patchState(store, { isLoading: true, error: null });

        return service.reactivate(id).pipe(
          tap((user) => {
            patchState(store, {
              users: store.users().map((u: UserWithRole) => (u.id === id ? user : u)),
              isLoading: false,
            });
            toast.success('User reactivated');
            devtoolsSend(store, 'UserStore', 'reactivate');
          }),
          catchError((error) => {
            patchState(store, {
              error: error.error?.message || 'Failed to reactivate user',
              isLoading: false,
            });
            toast.error('Failed to reactivate user');
            devtoolsSend(store, 'UserStore', 'reactivate failed');
            return throwError(() => error);
          })
        );
      },
    };
  })
);

export type UserStoreInstance = InstanceType<typeof UserStore>;
