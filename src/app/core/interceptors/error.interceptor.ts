import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

export const SKIP_ERROR_TOAST = new HttpContextToken<boolean>(() => false);

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const notifications = inject(NotificationService);
  const auth = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isCatalogLookup404 =
        error.status === 404 && req.method === 'GET' && /\/(products|offers)\/[^/]+$/.test(req.url);
      const skipToast = req.context.get(SKIP_ERROR_TOAST);

      if (!isCatalogLookup404) {
        if (error.status === 401 && (router.url.startsWith('/admin') || router.url.startsWith('/profile'))) {
          auth.logout(true);
          notifications.error('Session expired. Please sign in again.');
        } else if (!skipToast) {
          notifications.error(extractErrorMessage(error));
        }
      }

      return throwError(() => error);
    })
  );
};

function extractErrorMessage(error: HttpErrorResponse): string {
  if (error.status === 0) {
    return 'Cannot reach the SFC API server. Please ensure the backend is running.';
  }

  const body = error.error;
  if (body && typeof body === 'object') {
    if (body.errors && typeof body.errors === 'object') {
      const firstFieldErrors = Object.values(body.errors)[0];
      if (Array.isArray(firstFieldErrors) && firstFieldErrors.length > 0) {
        return String(firstFieldErrors[0]);
      }
    }
    if (typeof body.message === 'string' && body.message.trim()) {
      return body.message;
    }
  }

  return error.message || 'An unexpected request error occurred.';
}
