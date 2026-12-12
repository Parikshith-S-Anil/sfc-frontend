import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { CartComponent } from './cart.component';
import { environment } from '../../../../environments/environment';

describe('CartComponent checkout pre-fill', () => {
  let httpMock: HttpTestingController;

  const storedUser = {
    id: 2,
    username: 'asha',
    displayName: 'Asha',
    role: 'Customer',
    phone: '9876543210',
    email: 'asha@example.com',
    address: '12 Beach Rd, Kadakkal'
  };

  function seedSession(user: Record<string, unknown> = storedUser): void {
    sessionStorage.setItem('sfc_auth_token', 'jwt-customer');
    sessionStorage.setItem('sfc_auth_user', JSON.stringify(user));
  }

  function flushAddons(): void {
    const req = httpMock.match(`${environment.apiBaseUrl}/addons?activeOnly=true`);
    req.forEach((r) => r.flush({ success: true, data: [] }));
  }

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('pre-fills name, phone, and address from the signed-in profile', () => {
    seedSession();
    const fixture = TestBed.createComponent(CartComponent);
    fixture.detectChanges();
    flushAddons();

    const component = fixture.componentInstance;
    expect(component.customerName).toBe('Asha');
    expect(component.customerPhone).toBe('9876543210');
    expect(component.deliveryAddress).toBe('12 Beach Rd, Kadakkal');
  });

  it('does not overwrite values the user already typed', () => {
    seedSession();
    const fixture = TestBed.createComponent(CartComponent);
    const component = fixture.componentInstance;
    component.customerName = 'Typed Name';
    component.deliveryAddress = 'Typed Address';
    fixture.detectChanges();
    flushAddons();

    expect(component.customerName).toBe('Typed Name');
    expect(component.deliveryAddress).toBe('Typed Address');
    expect(component.customerPhone).toBe('9876543210');
  });

  it('leaves fields empty for guests', () => {
    const fixture = TestBed.createComponent(CartComponent);
    fixture.detectChanges();
    flushAddons();

    const component = fixture.componentInstance;
    expect(component.customerName).toBe('');
    expect(component.deliveryAddress).toBe('');
  });
});
