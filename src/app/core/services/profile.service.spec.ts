import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { ProfileService } from './profile.service';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';
import { OrderDto } from '../models/order.models';
import { ShopInfo } from '../models/shop.models';

describe('ProfileService', () => {
  let service: ProfileService;
  let auth: AuthService;
  let httpMock: HttpTestingController;

  const apiUser = {
    id: 2,
    username: 'asha',
    displayName: 'Asha Anil',
    role: 'Customer',
    phone: '9876543210',
    email: 'asha@example.com',
    address: '12 Beach Rd, Kadakkal'
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ProfileService);
    auth = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('updateProfile PUTs the payload and refreshes the stored session user', () => {
    const payload = {
      displayName: 'Asha Anil',
      email: 'asha@example.com',
      phone: '9876543210',
      address: '12 Beach Rd, Kadakkal'
    };

    let result: unknown;
    service.updateProfile(payload).subscribe((u) => (result = u));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/profile`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush({ success: true, data: apiUser });

    expect(result).toEqual(apiUser);
    expect(auth.currentUser()?.address).toBe('12 Beach Rd, Kadakkal');
    expect(JSON.parse(sessionStorage.getItem('sfc_auth_user')!).address).toBe('12 Beach Rd, Kadakkal');
  });

  it('myOrders GETs the customer order list with paging params and unwraps the envelope', () => {
    const order = { id: 10, status: 'Pending', totalAmount: 200 } as OrderDto;

    let items: OrderDto[] | undefined;
    service.myOrders({ page: 2, pageSize: 10 }).subscribe((r) => (items = r.items));

    const req = httpMock.expectOne(
      `${environment.apiBaseUrl}/orders/my?page=2&pageSize=10`
    );
    expect(req.request.method).toBe('GET');
    req.flush({
      success: true,
      data: { items: [order], totalCount: 11, page: 2, pageSize: 10, totalPages: 2 }
    });

    expect(items).toEqual([order]);
  });

  it('myOrders falls back to an empty page when data is null', () => {
    let totalCount = -1;
    service.myOrders().subscribe((r) => (totalCount = r.totalCount));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/orders/my?page=1&pageSize=20`);
    req.flush({ success: true, data: null });

    expect(totalCount).toBe(0);
  });

  it('myOrder GETs a single order detail', () => {
    const order = { id: 10, status: 'Completed' } as OrderDto;

    let result: OrderDto | undefined;
    service.myOrder(10).subscribe((o) => (result = o));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/orders/my/10`);
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: order });

    expect(result).toEqual(order);
  });

  it('shopInfo GETs and unwraps shop details', () => {
    const shop = {
      brandName: "COCKY'S FRIED CHICKEN",
      tagline: 'SFC Kadakkal',
      address: 'Kadakkal',
      phone: '+91 81398 22095',
      whatsAppNumber: '918139822095',
      email: 'hello@sfckadakkal.example',
      currencySymbol: '₹',
      mapUrl: 'https://maps.app.goo.gl/p919LegqTZ94YudB6',
      openingHours: [{ day: 'Monday - Sunday', hours: '11:00 AM - 11:00 PM' }]
    } as ShopInfo;

    let result: ShopInfo | undefined;
    service.shopInfo().subscribe((s) => (result = s));

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/shop/info`);
    expect(req.request.method).toBe('GET');
    req.flush({ success: true, data: shop });

    expect(result).toEqual(shop);
  });
});
