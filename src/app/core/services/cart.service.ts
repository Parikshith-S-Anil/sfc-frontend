import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { CartItem, CreateOrderRequest, OrderDto } from '../models/order.models';
import { AuthService } from './auth.service';
import { CatalogService } from './catalog.service';
import { OrderService } from './order.service';
import { Observable, tap } from 'rxjs';

const LEGACY_CART_STORAGE_KEY = 'sfc_cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly auth = inject(AuthService);
  private readonly catalog = inject(CatalogService);
  private readonly orderService = inject(OrderService);

  private readonly storageKey = computed(() => {
    const user = this.auth.currentUser();
    return user ? `sfc_cart_user_${user.id}` : 'sfc_cart_guest';
  });

  private readonly _cart = signal<CartItem[]>([]);
  readonly cart = this._cart.asReadonly();

  private _lastStorageKey: string | null = null;

  readonly cartCount = computed(() =>
    this._cart().reduce((acc, item) => acc + item.quantity, 0)
  );

  readonly cartTotal = computed(() =>
    this._cart().reduce((acc, item) => acc + this.getItemTotal(item), 0)
  );

  constructor() {
    localStorage.removeItem(LEGACY_CART_STORAGE_KEY);

    effect(() => {
      const key = this.storageKey();
      const stored = untracked(() => this.loadStoredCart(key));

      // When a guest logs in (or registers), migrate any guest-cart items
      // into the new user's cart, then clear the guest cart so it doesn't
      // leak into the next guest session.
      if (key.startsWith('sfc_cart_user_') && this._lastStorageKey === 'sfc_cart_guest') {
        const guestItems = untracked(() => this.loadStoredCart('sfc_cart_guest'));
        if (guestItems.length > 0 && stored.length === 0) {
          untracked(() => {
            localStorage.setItem(key, JSON.stringify(guestItems));
            localStorage.removeItem('sfc_cart_guest');
          });
          this._cart.set(guestItems);
          this._lastStorageKey = key;
          return;
        }
      }

      this._cart.set(stored);
      this._lastStorageKey = key;
    });

    window.addEventListener('storage', (event) => {
      const key = this.storageKey();
      if (event.key === key) {
        this._cart.set(this.loadStoredCart(key));
      }
    });
  }

  getItemTotal(item: CartItem): number {
    const addonsSum = (item.selectedAddons ?? []).reduce(
      (sum, addon) => sum + this.catalog.getAddonPrice(addon),
      0
    );
    return (item.price + addonsSum) * item.quantity;
  }

  addToCart(item: Omit<CartItem, 'quantity'>, quantity = 1): void {
    const sortedAddons = [...(item.selectedAddons ?? [])].sort();
    const current = this._cart();
    const existingIndex = current.findIndex(
      (c) =>
        c.itemId === item.itemId &&
        JSON.stringify([...(c.selectedAddons ?? [])].sort()) === JSON.stringify(sortedAddons)
    );

    let updated: CartItem[];
    if (existingIndex !== -1) {
      updated = current.map((c, idx) =>
        idx === existingIndex ? { ...c, quantity: c.quantity + quantity } : c
      );
    } else {
      updated = [...current, { ...item, selectedAddons: sortedAddons, quantity }];
    }

    this.persistCart(updated);
  }

  removeItem(index: number): void {
    const updated = [...this._cart()];
    updated.splice(index, 1);
    this.persistCart(updated);
  }

  clearCart(): void {
    this.persistCart([]);
  }

  checkout(details: {
    customerName: string;
    customerPhone: string;
    orderType: 'pickup' | 'delivery';
    deliveryAddress?: string;
    specialNote?: string;
  }): Observable<OrderDto> {
    const request: CreateOrderRequest = {
      customerName: details.customerName,
      customerPhone: details.customerPhone,
      orderType: details.orderType,
      deliveryAddress: details.orderType === 'delivery' ? details.deliveryAddress : null,
      specialNote: details.specialNote || null,
      items: this._cart().map((c) => ({
        itemId: c.itemId,
        quantity: c.quantity,
        selectedAddons: c.selectedAddons ?? []
      }))
    };

    return this.orderService.createOrder(request).pipe(
      tap(() => {
        this.clearCart();
      })
    );
  }

  private persistCart(items: CartItem[]): void {
    localStorage.setItem(this.storageKey(), JSON.stringify(items));
    this._cart.set(items);
  }

  private loadStoredCart(key: string): CartItem[] {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw) as any[];
      // Migrate legacy cart items that stored nested `product` object if any exist
      return parsed.map((entry) => {
        if (entry.product) {
          return {
            itemId: entry.product.id,
            itemType: entry.product.title ? 'Offer' : 'Product',
            name: entry.product.name || entry.product.title || 'Menu Item',
            price: entry.product.price ?? 0,
            imageBase64: entry.product.imageBase64 ?? '',
            quantity: entry.quantity ?? 1,
            selectedAddons: entry.selectedAddons ?? []
          } as CartItem;
        }
        return entry as CartItem;
      });
    } catch {
      return [];
    }
  }
}
