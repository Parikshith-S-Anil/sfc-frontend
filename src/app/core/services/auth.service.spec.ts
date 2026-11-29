import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { adminAuthGuard } from '../guards/auth.guard';
import { environment } from '../../../environments/environment';

describe('AuthService & adminAuthGuard', () => {
  let service: AuthService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('registers a customer account and stores session without admin privileges', () => {
    service
      .register({
        displayName: 'Test User',
        username: 'testuser',
        password: 'password123',
        phone: '9876543210',
        email: 'test@example.com'
      })
      .subscribe((res) => {
        expect(res.success).toBe(true);
      });

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/register`);
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      data: {
        token: 'jwt-customer',
        expiresAt: '2026-11-30T00:00:00Z',
        user: {
          id: 2,
          username: 'testuser',
          displayName: 'Test User',
          role: 'Customer',
          phone: '9876543210',
          email: 'test@example.com'
        }
      }
    });

    expect(service.isAuthenticated()).toBe(true);
    expect(service.isAdmin()).toBe(false);
    expect(service.currentUser()?.username).toBe('testuser');
  });

  it('blocks non-admin authenticated users in adminAuthGuard and allows admins', () => {
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/admin/dashboard' } as RouterStateSnapshot;

    const unauthResult = TestBed.runInInjectionContext(() => adminAuthGuard(route, state));
    expect(unauthResult instanceof UrlTree).toBe(true);
    expect((unauthResult as UrlTree).toString()).toContain('/login');

    service
      .register({
        displayName: 'Cust',
        username: 'cust',
        password: 'password123',
        phone: '9876543210',
        email: 'cust@example.com'
      })
      .subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/register`).flush({
      success: true,
      data: {
        token: 'jwt-customer',
        expiresAt: '2026-11-30T00:00:00Z',
        user: { id: 3, username: 'cust', displayName: 'Cust', role: 'Customer' }
      }
    });

    const customerResult = TestBed.runInInjectionContext(() => adminAuthGuard(route, state));
    expect(customerResult instanceof UrlTree).toBe(true);
    expect((customerResult as UrlTree).toString()).toBe('/menu');

    service.login({ username: 'admin', password: 'admin@123' }).subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      success: true,
      data: {
        token: 'jwt-admin',
        expiresAt: '2026-11-30T00:00:00Z',
        user: { id: 1, username: 'admin', displayName: 'SFC Store Admin', role: 'Admin' }
      }
    });

    const adminResult = TestBed.runInInjectionContext(() => adminAuthGuard(route, state));
    expect(adminResult).toBe(true);
  });
});
