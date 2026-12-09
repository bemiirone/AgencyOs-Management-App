import { inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { catchError, tap, throwError } from 'rxjs';
import { signalStore, withState, withMethods, patchState } from '@ngrx/signals';
import { withReduxDevtools, devtoolsSend } from './with-redux-devtools';
import { Invoice } from '../shared/models/invoice.model';
import { TimeEntry } from '../shared/models/time-entry.model';
import { API_CONFIG } from '../core/config/api.config';
import { ToastService } from '../core/services/toast.service';
import { CreateInvoicePayload, UpdateInvoicePayload, CalculateTimePayload, TimeCalculationResult, TimeAggregationResult } from './invoice.types';

interface ErrorResponse {
  error?: { message?: string };
}

export const InvoiceStore = signalStore(
  { providedIn: 'root' },
  withState({
    invoices: [] as Invoice[],
    selectedInvoice: null as Invoice | null,
    isLoading: false,
    error: null as string | null,
  }),
  withReduxDevtools('InvoiceStore'),
  withMethods((store) => {
    const http = inject(HttpClient);
    const toast = inject(ToastService);

    return {
      loadInvoices(status?: string) {
        patchState(store, { isLoading: true, error: null });

        const url = status ? `${API_CONFIG.INVOICES.LIST}?status=${status}` : API_CONFIG.INVOICES.LIST;

        return http.get<Invoice[]>(url).pipe(
          tap((invoices: Invoice[]) => {
            patchState(store, { invoices, isLoading: false });
            devtoolsSend(store, 'InvoiceStore', 'loadInvoices');
          }),
          catchError((error: ErrorResponse) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load invoices',
              isLoading: false,
            });
            devtoolsSend(store, 'InvoiceStore', 'loadInvoices failed');
            return throwError(() => error);
          })
        );
      },

      loadInvoice(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.get<Invoice>(API_CONFIG.INVOICES.DETAIL(id)).pipe(
          tap((invoice: Invoice) => {
            patchState(store, { selectedInvoice: invoice, isLoading: false });
            devtoolsSend(store, 'InvoiceStore', 'loadInvoice');
          }),
          catchError((error: ErrorResponse) => {
            patchState(store, {
              error: error.error?.message || 'Failed to load invoice',
              isLoading: false,
            });
            devtoolsSend(store, 'InvoiceStore', 'loadInvoice failed');
            return throwError(() => error);
          })
        );
      },

      createInvoice(data: CreateInvoicePayload) {
        patchState(store, { isLoading: true, error: null });

        return http.post<Invoice>(API_CONFIG.INVOICES.CREATE, data).pipe(
          tap((invoice: Invoice) => {
            patchState(store, {
              invoices: [...store.invoices(), invoice],
              isLoading: false,
            });
            toast.success('Invoice created successfully');
            devtoolsSend(store, 'InvoiceStore', 'createInvoice');
          }),
          catchError((error: ErrorResponse) => {
            patchState(store, {
              error: error.error?.message || 'Failed to create invoice',
              isLoading: false,
            });
            toast.error('Failed to create invoice');
            devtoolsSend(store, 'InvoiceStore', 'createInvoice failed');
            return throwError(() => error);
          })
        );
      },

      updateInvoice(id: string, data: UpdateInvoicePayload) {
        patchState(store, { isLoading: true, error: null });

        return http.patch<Invoice>(API_CONFIG.INVOICES.UPDATE(id), data).pipe(
          tap((invoice: Invoice) => {
            patchState(store, {
              invoices: store.invoices().map((i: Invoice) => (i._id === id ? invoice : i)),
              selectedInvoice: invoice,
              isLoading: false,
            });
            toast.success('Invoice updated successfully');
            devtoolsSend(store, 'InvoiceStore', 'updateInvoice');
          }),
          catchError((error: ErrorResponse) => {
            patchState(store, {
              error: error.error?.message || 'Failed to update invoice',
              isLoading: false,
            });
            toast.error('Failed to update invoice');
            devtoolsSend(store, 'InvoiceStore', 'updateInvoice failed');
            return throwError(() => error);
          })
        );
      },

      deleteInvoice(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.delete(API_CONFIG.INVOICES.DELETE(id)).pipe(
          tap(() => {
            patchState(store, {
              invoices: store.invoices().filter((i: Invoice) => i._id !== id),
              isLoading: false,
            });
            toast.success('Invoice deleted successfully');
            devtoolsSend(store, 'InvoiceStore', 'deleteInvoice');
          }),
          catchError((error: ErrorResponse) => {
            patchState(store, {
              error: error.error?.message || 'Failed to delete invoice',
              isLoading: false,
            });
            toast.error('Failed to delete invoice');
            devtoolsSend(store, 'InvoiceStore', 'deleteInvoice failed');
            return throwError(() => error);
          })
        );
      },

      sendInvoice(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.post<Invoice>(API_CONFIG.INVOICES.SEND(id), {}).pipe(
          tap((invoice: Invoice) => {
            patchState(store, {
              invoices: store.invoices().map((i: Invoice) => (i._id === id ? invoice : i)),
              selectedInvoice: invoice,
              isLoading: false,
            });
            toast.success('Invoice sent successfully');
            devtoolsSend(store, 'InvoiceStore', 'sendInvoice');
          }),
          catchError((error: ErrorResponse) => {
            patchState(store, {
              error: error.error?.message || 'Failed to send invoice',
              isLoading: false,
            });
            toast.error('Failed to send invoice');
            devtoolsSend(store, 'InvoiceStore', 'sendInvoice failed');
            return throwError(() => error);
          })
        );
      },

      payInvoice(id: string) {
        patchState(store, { isLoading: true, error: null });

        return http.post<Invoice>(API_CONFIG.INVOICES.PAY(id), {}).pipe(
          tap((invoice: Invoice) => {
            patchState(store, {
              invoices: store.invoices().map((i: Invoice) => (i._id === id ? invoice : i)),
              selectedInvoice: invoice,
              isLoading: false,
            });
            toast.success('Invoice marked as paid');
            devtoolsSend(store, 'InvoiceStore', 'payInvoice');
          }),
          catchError((error: ErrorResponse) => {
            patchState(store, {
              error: error.error?.message || 'Failed to mark invoice as paid',
              isLoading: false,
            });
            toast.error('Failed to mark invoice as paid');
            devtoolsSend(store, 'InvoiceStore', 'payInvoice failed');
            return throwError(() => error);
          })
        );
      },

      aggregateTime(data: {
        projectId: string;
        startDate: string;
        endDate: string;
        rateType: 'hourly' | 'daily';
        rate: number;
      }) {
        return http.post<TimeAggregationResult>(API_CONFIG.INVOICES.AGGREGATE_TIME, data).pipe(
          catchError((error: ErrorResponse) => {
            toast.error('Failed to aggregate time entries');
            return throwError(() => error);
          })
        );
      },

      calculateTimeEntries(data: CalculateTimePayload) {
        return http.post<TimeCalculationResult>(API_CONFIG.INVOICES.CALCULATE_TIME, data).pipe(
          catchError((error: ErrorResponse) => {
            toast.error('Failed to calculate time entries');
            return throwError(() => error);
          })
        );
      },

      resendOverdueReminder(id: string) {
        return http.post(API_CONFIG.INVOICES.RESEND_OVERDUE(id), {}).pipe(
          tap(() => {
            toast.success('Overdue reminder sent successfully');
            devtoolsSend(store, 'InvoiceStore', 'resendOverdueReminder');
          }),
          catchError((error: ErrorResponse) => {
            toast.error(error.error?.message || 'Failed to resend overdue reminder');
            devtoolsSend(store, 'InvoiceStore', 'resendOverdueReminder failed');
            return throwError(() => error);
          })
        );
      },

      loadTimeEntriesForProject(projectId: string) {
        return http.get<TimeEntry[]>(API_CONFIG.TIME_ENTRIES.BILLABLE_BY_PROJECT(projectId)).pipe(
          catchError((error: ErrorResponse) => {
            toast.error('Failed to load time entries');
            return throwError(() => error);
          })
        );
      },
    };
  })
);

export type InvoiceStoreInstance = InstanceType<typeof InvoiceStore>;
