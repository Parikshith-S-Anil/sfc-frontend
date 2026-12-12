import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { ProfileComponent } from './profile.component';
import { customerAuthGuard } from '../../../core/guards/auth.guard';
import { environment } from '../../../../environments/environment';

describe('ProfileComponent & customerAuthGuard', () => {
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

  function seedSession(): void {
    sessionStorage.setItem('sfc_auth_token', 'jwt-customer');
    sessionStorage.setItem('sfc_auth_user', JSON.stringify(storedUser));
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

  it('customerAuthGuard redirects anonymous users to /login with returnUrl', () => {
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/profile' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => customerAuthGuard(route, state));

    expect(result instanceof UrlTree).toBe(true);
    expect((result as UrlTree).toString()).toContain('/login');
    expect((result as UrlTree).toString()).toContain('returnUrl');
  });

  it('customerAuthGuard allows any authenticated role', () => {
    seedSession();
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/profile' } as RouterStateSnapshot;

    const result = TestBed.runInInjectionContext(() => customerAuthGuard(route, state));
    expect(result).toBe(true);
  });

  it('renders the signed-in user details in view mode', () => {
    seedSession();
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Asha');
    expect(text).toContain('asha@example.com');
    expect(text).toContain('9876543210');
    expect(text).toContain('12 Beach Rd, Kadakkal');
  });

  it('blocks save with an invalid phone and issues no HTTP request', () => {
    seedSession();
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.startEdit();
    component.draft.phone = 'abc';
    component.save();
    fixture.detectChanges();

    expect(component.editing()).toBe(true);
    expect(component.fieldErrors()['phone']).toBeTruthy();
    httpMock.expectNone(`${environment.apiBaseUrl}/auth/profile`);
  });

  it('saves a valid profile, returns to view mode, and shows the updated name', () => {
    seedSession();
    const fixture = TestBed.createComponent(ProfileComponent);
    fixture.detectChanges();
    const component = fixture.componentInstance;

    component.startEdit();
    component.draft.displayName = 'Asha Anil';
    component.save();

    const req = httpMock.expectOne(`${environment.apiBaseUrl}/auth/profile`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.displayName).toBe('Asha Anil');
    req.flush({ success: true, data: { ...storedUser, displayName: 'Asha Anil' } });
    fixture.detectChanges();

    expect(component.editing()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Asha Anil');
  });

  describe('Past Orders tab', () => {
    const orderA = {
      id: 10,
      customerName: 'Asha',
      customerPhone: '9876543210',
      totalAmount: 200,
      orderType: 'pickup',
      deliveryAddress: null,
      specialNote: null,
      status: 'Completed',
      createdAt: '2026-12-01T10:00:00Z',
      items: [
        {
          itemId: 'p1', itemType: 'Product', itemName: 'Chicken Bucket',
          unitPrice: 100, addonsUnitPrice: 0, quantity: 2, lineTotal: 200,
          selectedAddons: [], complementaryItems: []
        }
      ],
      whatsAppMessage: '', whatsAppUrl: 'https://wa.me/x'
    };
    const orderB = { ...orderA, id: 11, totalAmount: 150, status: 'Pending', createdAt: '2026-12-05T10:00:00Z' };

    function openOrdersTab(fixture: ReturnType<typeof TestBed.createComponent<ProfileComponent>>) {
      fixture.componentInstance.selectOrders();
      fixture.detectChanges();
    }

    it('lists orders with id, total, and status', () => {
      seedSession();
      const fixture = TestBed.createComponent(ProfileComponent);
      fixture.detectChanges();
      openOrdersTab(fixture);

      httpMock
        .expectOne(`${environment.apiBaseUrl}/orders/my?page=1&pageSize=20`)
        .flush({ success: true, data: { items: [orderB, orderA], totalCount: 2, page: 1, pageSize: 20, totalPages: 1 } });
      fixture.detectChanges();

      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('#11');
      expect(text).toContain('#10');
      expect(text).toContain('₹200');
      expect(text).toContain('Completed');
      expect(text).toContain('Pending');
    });

    it('expands an order row to show its items', () => {
      seedSession();
      const fixture = TestBed.createComponent(ProfileComponent);
      fixture.detectChanges();
      openOrdersTab(fixture);
      httpMock
        .expectOne(`${environment.apiBaseUrl}/orders/my?page=1&pageSize=20`)
        .flush({ success: true, data: { items: [orderA], totalCount: 1, page: 1, pageSize: 20, totalPages: 1 } });
      fixture.detectChanges();

      const row = (fixture.nativeElement as HTMLElement).querySelector('.order-row') as HTMLElement;
      row.click();
      fixture.detectChanges();

      httpMock
        .expectOne(`${environment.apiBaseUrl}/orders/my/10`)
        .flush({ success: true, data: orderA });
      fixture.detectChanges();

      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('Chicken Bucket');
      expect(text).toContain('× 2');
    });

    it('shows an empty state with a browse-menu link when there are no orders', () => {
      seedSession();
      const fixture = TestBed.createComponent(ProfileComponent);
      fixture.detectChanges();
      openOrdersTab(fixture);
      httpMock
        .expectOne(`${environment.apiBaseUrl}/orders/my?page=1&pageSize=20`)
        .flush({ success: true, data: { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 } });
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain('No orders yet');
      const link = el.querySelector('a[href="/menu"]');
      expect(link).toBeTruthy();
    });
  });

  describe('About / Agreement / Shop tabs', () => {
    const shopInfo = {
      brandName: "COCKY'S FRIED CHICKEN",
      tagline: 'SFC Kadakkal • Love at First Bite',
      address: 'Kadakkal, Kollam, Kerala 691536',
      phone: '+91 81398 22095',
      whatsAppNumber: '918139822095',
      email: 'hello@sfckadakkal.example',
      currencySymbol: '₹',
      mapUrl: 'https://maps.app.goo.gl/p919LegqTZ94YudB6',
      openingHours: [{ day: 'Monday - Sunday', hours: '11:00 AM - 11:00 PM' }]
    };

    it('about tab shows the app version and feature list', () => {
      seedSession();
      const fixture = TestBed.createComponent(ProfileComponent);
      fixture.detectChanges();
      fixture.componentInstance.activeTab.set('about');
      fixture.detectChanges();

      const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
      expect(text).toContain('1.1.0');
      expect(text).toContain('WhatsApp');
    });

    it('agreement checkbox persists acceptance to localStorage', () => {
      seedSession();
      const fixture = TestBed.createComponent(ProfileComponent);
      fixture.detectChanges();
      fixture.componentInstance.activeTab.set('agreement');
      fixture.detectChanges();

      const checkbox = (fixture.nativeElement as HTMLElement).querySelector(
        'input[type="checkbox"]'
      ) as HTMLInputElement;
      expect(checkbox.checked).toBe(false);
      checkbox.click();
      fixture.detectChanges();

      expect(localStorage.getItem('sfc_agreement_accepted')).toBe('true');
    });

    it('agreement checkbox restores a previously accepted state', () => {
      localStorage.setItem('sfc_agreement_accepted', 'true');
      seedSession();
      const fixture = TestBed.createComponent(ProfileComponent);
      fixture.detectChanges();
      fixture.componentInstance.activeTab.set('agreement');
      fixture.detectChanges();

      const checkbox = (fixture.nativeElement as HTMLElement).querySelector(
        'input[type="checkbox"]'
      ) as HTMLInputElement;
      expect(checkbox.checked).toBe(true);
    });

    it('shop tab loads shop info and renders name, hours, and map link', () => {
      seedSession();
      const fixture = TestBed.createComponent(ProfileComponent);
      fixture.detectChanges();
      fixture.componentInstance.selectShop();
      fixture.detectChanges();

      httpMock
        .expectOne(`${environment.apiBaseUrl}/shop/info`)
        .flush({ success: true, data: shopInfo });
      fixture.detectChanges();

      const el = fixture.nativeElement as HTMLElement;
      expect(el.textContent).toContain("COCKY'S FRIED CHICKEN");
      expect(el.textContent).toContain('11:00 AM - 11:00 PM');
      const mapLink = el.querySelector(`a[href="${shopInfo.mapUrl}"]`) as HTMLAnchorElement;
      expect(mapLink).toBeTruthy();
      expect(mapLink.getAttribute('rel')).toContain('noopener');
    });
  });
});
