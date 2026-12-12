import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';
import { environment } from '../../../environments/environment';

describe('errorInterceptor 401 handling', () => {
  let httpMock: HttpTestingController;
  let auth: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    sessionStorage.setItem('sfc_auth_token', 'expired-jwt');
    sessionStorage.setItem('sfc_auth_user', JSON.stringify({ id: 2, username: 'asha', displayName: 'Asha', role: 'Customer' }));

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting()
      ]
    });
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    // Simulate being on the profile page so the interceptor treats the 401 as a session expiry.
    Object.defineProperty(router, 'url', { value: '/profile', writable: true });
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('logs out and redirects a customer to /login when a /profile request returns 401', async () => {
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const http = TestBed.inject(HttpClient);
    const reqPromise = http.get(`${environment.apiBaseUrl}/orders/my`).toPromise().catch(() => undefined);
    const req = httpMock.expectOne(`${environment.apiBaseUrl}/orders/my`);
    req.flush({ success: false, message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await reqPromise;

    expect(auth.isAuthenticated()).toBe(false);
    expect(sessionStorage.getItem('sfc_auth_token')).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/login']);
  });
});
