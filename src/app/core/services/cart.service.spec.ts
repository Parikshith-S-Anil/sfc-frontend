import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from './auth.service';
import { CartService } from './cart.service';
import { environment } from '../../../environments/environment';

describe('CartService multi-user isolation', () => {
  let auth: AuthService;
  let cart: CartService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    auth = TestBed.inject(AuthService);
    cart = TestBed.inject(CartService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  function signInAs(id: number, username: string) {
    auth.login({ username, password: 'password123' }).subscribe();
    httpMock.expectOne(`${environment.apiBaseUrl}/auth/login`).flush({
      success: true,
      data: {
        token: `token-${username}`,
        expiresAt: '2026-11-30T00:00:00Z',
        user: { id, username, displayName: username, role: 'Customer' }
      }
    });
    TestBed.flushEffects();
  }

  it('keeps cart items separate between test1 and test2', () => {
    signInAs(10, 'test1');
    cart.addToCart({
      itemId: 'c1',
      itemType: 'Product',
      name: 'Crispy Chicken',
      price: 150,
      imageBase64: '',
      selectedAddons: [],
      complementaryItems: []
    });
    expect(cart.cartCount()).toBe(1);
    expect(cart.cart()[0].name).toBe('Crispy Chicken');

    // Signing out clears test1's active view without wiping test1's persisted cart
    auth.logout(false);
    TestBed.flushEffects();
    expect(cart.cartCount()).toBe(0);

    // Signing in as test2 starts with test2's empty cart
    signInAs(11, 'test2');
    expect(cart.cartCount()).toBe(0);
    expect(cart.cart()).toEqual([]);

    cart.addToCart({
      itemId: 'b1',
      itemType: 'Product',
      name: 'Zinger Burger',
      price: 190,
      imageBase64: '',
      selectedAddons: [],
      complementaryItems: []
    });
    expect(cart.cartCount()).toBe(1);
    expect(cart.cart()[0].name).toBe('Zinger Burger');

    // Switching back to test1 restores only test1's items
    signInAs(10, 'test1');
    expect(cart.cartCount()).toBe(1);
    expect(cart.cart()[0].name).toBe('Crispy Chicken');
  });
});
