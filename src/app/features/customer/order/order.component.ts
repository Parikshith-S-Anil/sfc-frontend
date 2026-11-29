import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CatalogService } from '../../../core/services/catalog.service';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { OrderService } from '../../../core/services/order.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Offer, Product } from '../../../core/models/catalog.models';

@Component({
  selector: 'app-order',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <!-- Top Deep Red Header -->
    <header class="sfc-header">
      <div class="header-container">
        <div class="header-left">
          <button class="btn-goback" (click)="goBack()" title="Return to Menu">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            <span>Go Back</span>
          </button>
        </div>
        <div class="header-right">
          <div class="cart-btn" (click)="viewCart()">
            <span class="cart-price">₹{{ cart.cartTotal() }}</span>
            <div class="cart-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="var(--color-bg)" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              @if (cart.cartCount() > 0) {
                <div class="cart-badge">{{ cart.cartCount() }}</div>
              }
            </div>
          </div>
        </div>
      </div>
    </header>

    @if (loading()) {
      <div class="loading-overlay">
         <div class="fry-animation">
            <div class="fry"></div>
            <div class="fry"></div>
            <div class="fry"></div>
            <div class="fry"></div>
         </div>
         <h1 class="bounce-text">Preparing your order details...</h1>
      </div>
    }

    @if (!loading() && item(); as current) {
      <main class="order-page">
        <div class="order-card box-glass">
          <div class="item-visuals">
            @if (current.imageBase64) {
              <img [src]="current.imageBase64" [alt]="itemTitle()">
            } @else {
              <div class="no-image-placer">CFC</div>
            }
            <div class="price-sticker">₹{{ current.price }}</div>
          </div>

          <div class="order-config">
            <h1 class="title">{{ itemTitle() }}</h1>
            <p class="desc">{{ current.description }}</p>

            @if (current.complementaryItems && current.complementaryItems.length > 0) {
              <div class="comp-section">
                 <h3>🎁 Included for Free:</h3>
                 <div class="comp-grid">
                   @for (comp of current.complementaryItems; track comp) {
                     <div class="comp-item">
                       <span class="check-icon">✓</span>
                       <span>{{ comp }}</span>
                     </div>
                   }
                 </div>
              </div>
            }

            @if (current.addons && current.addons.length > 0) {
              <div class="addons-section">
                 <h3>Select Optional Paid Extras:</h3>
                 <div class="addon-grid">
                   @for (addon of current.addons; track addon) {
                     <label class="addon-checkbox">
                       <input type="checkbox" [checked]="selectedAddons().includes(addon)" (change)="toggleAddon(addon)">
                       <div class="addon-info">
                         <span class="addon-name">{{ addon }}</span>
                         <span class="addon-price">+ ₹{{ catalog.getAddonPrice(addon) }}</span>
                       </div>
                     </label>
                   }
                 </div>
              </div>
            }

            <div class="qty-section">
              <h3>Quantity:</h3>
              <div class="qty-selector">
                 <button type="button" (click)="decrementQty()">-</button>
                 <input type="number" [value]="qty()" readonly>
                 <button type="button" (click)="incrementQty()">+</button>
              </div>
            </div>

            <div class="total-bar">
               <div class="calc-price">Subtotal: <strong>₹{{ calculatedTotal() }}</strong></div>
            </div>

            <div class="checkout-actions">
               <button type="button" class="btn-cart" (click)="addToCart()"><span class="icon">🛒</span> Add to Cart</button>
               <button type="button" class="btn-wa" (click)="showQuickOrderForm = true"><span class="icon">📞</span> Order via WhatsApp</button>
            </div>
          </div>
        </div>
      </main>
    }

    @if (showQuickOrderForm) {
      <div class="modal-overlay" (click)="showQuickOrderForm = false">
        <div class="quick-order-modal" (click)="$event.stopPropagation()">
          <button type="button" class="modal-close" (click)="showQuickOrderForm = false">✖</button>
          <h2 class="modal-title">📋 Quick Order</h2>
          <div class="qo-form">
            <div class="qo-field"><label>Your Name *</label><input class="qo-input" type="text" [(ngModel)]="qoName"></div>
            <div class="qo-field"><label>Phone *</label><input class="qo-input" type="tel" [(ngModel)]="qoPhone"></div>
            <div class="qo-field">
              <label>Order Type *</label>
              <div class="qo-tabs">
                <button type="button" [class.qo-active]="qoType === 'pickup'" (click)="qoType = 'pickup'">🏪 Pickup</button>
                <button type="button" [class.qo-active]="qoType === 'delivery'" (click)="qoType = 'delivery'">🚚 Delivery</button>
              </div>
            </div>
            @if (qoType === 'delivery') {
              <div class="qo-field"><label>Address *</label><textarea class="qo-input" [(ngModel)]="qoAddress"></textarea></div>
            }
            <div class="qo-field"><label>Note</label><input class="qo-input" type="text" [(ngModel)]="qoNote"></div>
          </div>
          <button type="button" class="modal-confirm-btn" [disabled]="submitting()" (click)="orderOnWhatsApp()">
            {{ submitting() ? 'Submitting Order...' : '📲 Send Order' }}
          </button>
        </div>
      </div>
    }
  `,
  styles: [`
    :host { display: block; background-color: var(--color-bg); min-height: 100vh; color: white; }
    .sfc-header { background: var(--color-bg); padding: 5px 20px; border-bottom: 2px solid var(--border-color); }
    .header-container { max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; min-height: 50px; }
    .btn-goback {
      background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15);
      color: rgba(255,255,255,0.7); padding: 6px 14px; border-radius: 8px; font-size: 0.85rem;
      font-weight: 800; display: flex; align-items: center; gap: 6px; cursor: pointer; transition: all 0.3s;
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .btn-goback:hover { background: rgba(255, 255, 255, 0.15); color: white; transform: translateX(-3px); }
    .cart-btn { display: flex; align-items: center; gap: 15px; cursor: pointer; background: rgba(0,0,0,0.2); padding: 5px 14px; border-radius: 999px; }
    .cart-price { font-weight: 900; font-size: 1.1rem; }
    .cart-icon { background: white; width: 45px; height: 45px; display: flex; align-items: center; justify-content: center; border-radius: 50%; position: relative; }
    .cart-badge { position: absolute; top: -5px; right: -5px; background: var(--color-secondary); color: black; font-size: 0.8rem; font-weight: 900; width: 22px; height: 22px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }

    .loading-overlay { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 70vh; }
    .fry-animation { display: flex; gap: 8px; margin-bottom: 20px; height: 60px; align-items: flex-end; }
    .fry { width: 14px; background: var(--color-secondary); border-radius: 4px; animation: bounceFry 0.8s infinite alternate; }
    .bounce-text { font-size: 1.5rem; font-style: italic; opacity: 0.9; }
    @keyframes bounceFry { 0% { transform: translateY(0); } 100% { transform: translateY(-20px); } }

    .order-page { max-width: 950px; margin: 40px auto; padding: 0 20px; }
    .box-glass {
      background: rgba(255, 255, 255, 0.08); backdrop-filter: blur(25px) saturate(180%);
      -webkit-backdrop-filter: blur(25px) saturate(180%); border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 24px; box-shadow: 0 25px 45px rgba(0,0,0,0.4);
    }
    .order-card { display: flex; flex-direction: row; overflow: hidden; align-items: stretch; min-height: 480px; }
    @media (max-width: 850px) { .order-card { flex-direction: column; } }
    .item-visuals { flex: 0.9; height: auto; min-height: 450px; background: transparent; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
    .item-visuals img { max-width: 85%; max-height: 85%; object-fit: contain; filter: drop-shadow(0 20px 40px rgba(0,0,0,0.4)); transition: transform 0.4s; }
    .item-visuals:hover img { transform: scale(1.03); }
    .price-sticker { position: absolute; top: 25px; left: 25px; background: var(--color-secondary); color: black; font-weight: 900; font-size: 1.8rem; padding: 12px 24px; border-radius: 12px; transform: rotate(-4deg); box-shadow: 0 15px 30px rgba(0,0,0,0.5); z-index: 5; border: 2px solid white; }

    .order-config { flex: 1.2; padding: 40px; background: rgba(0,0,0,0.1); border-left: 1px solid rgba(255,255,255,0.1); }
    .title { font-size: 3.2rem; font-weight: 900; margin-bottom: 15px; color: white; text-shadow: 0 4px 10px rgba(0,0,0,0.3); }
    .desc { font-size: 1.15rem; color: rgba(255,255,255,0.7); margin-bottom: 30px; line-height: 1.6; }

    .comp-section { margin-bottom: 30px; padding: 20px; background: rgba(37, 211, 102, 0.1); border-radius: 12px; border: 1px solid rgba(37, 211, 102, 0.2); }
    .comp-section h3 { font-size: 1rem; font-weight: 900; color: #25D366; margin-bottom: 12px; text-transform: uppercase; }
    .comp-grid { display: flex; flex-wrap: wrap; gap: 10px; }
    .comp-item { background: rgba(255,255,255,0.1); padding: 6px 14px; border-radius: 8px; font-weight: 700; display: flex; align-items: center; gap: 8px; }
    .check-icon { color: #25D366; font-weight: 900; }

    .addons-section h3 { font-size: 1.12rem; font-weight: 900; margin-bottom: 12px; color: var(--color-secondary); text-transform: uppercase; }
    .addon-grid { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 30px; }
    .addon-checkbox { display: flex; align-items: center; gap: 12px; background: rgba(0,0,0,0.2); padding: 12px 18px; border-radius: 12px; cursor: pointer; transition: 0.2s; border: 1px solid rgba(255,255,255,0.05); }
    .addon-checkbox:hover { border-color: var(--color-secondary); transform: translateY(-2px); }
    .addon-info { display: flex; flex-direction: column; }
    .addon-name { font-weight: 800; font-size: 1rem; }
    .addon-price { color: var(--color-secondary); font-size: 0.85rem; font-weight: 700; }

    .qty-section h3 { font-size: 1.12rem; font-weight: 800; margin-bottom: 15px; color: var(--color-secondary); text-transform: uppercase; }
    .qty-selector { display: flex; border-radius: 8px; overflow: hidden; background: rgba(0,0,0,0.2); width: fit-content; margin-bottom: 40px; border: 2px solid rgba(255,255,255,0.1); }
    .qty-selector button { background: transparent; border: none; color: white; font-size: 1.5rem; font-weight: 900; width: 45px; height: 45px; cursor: pointer; }
    .qty-selector input { width: 50px; background: transparent; border: none; text-align: center; color: white; font-size: 1.3rem; font-weight: 900; }

    .total-bar { border-top: 2px dashed rgba(255,255,255,0.2); padding-top: 20px; margin-bottom: 30px; }
    .calc-price { font-size: 1.5rem; color: #ffcccc; }
    .calc-price strong { font-size: 2.2rem; color: white; margin-left: 10px; }

    .checkout-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; }
    .btn-cart { background: white; color: var(--color-bg); font-weight: 900; padding: 18px; border-radius: 12px; border: none; cursor: pointer; }
    .btn-wa { background: #25D366; color: white; font-weight: 900; padding: 18px; border-radius: 12px; border: none; cursor: pointer; }

    .modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 9999; display: flex; align-items: center; justify-content: center; }
    .quick-order-modal { position: relative; background: var(--color-bg); border: 2px solid var(--color-secondary); border-radius: 20px; padding: 30px; max-width: 450px; width: 100%; }
    .modal-close { position: absolute; top: 15px; right: 15px; background: rgba(255,255,255,0.2); border: none; color: white; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; }
    .qo-input { width: 100%; padding: 10px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: rgba(0,0,0,0.2); color: white; margin-bottom: 10px; }
    .modal-confirm-btn { background: #25D366; color: white; font-weight: 900; padding: 15px; border-radius: 12px; border: none; width: 100%; cursor: pointer; }
    .qo-tabs { display: grid; grid-template-columns: 1fr 1fr; margin-bottom: 10px; }
    .qo-tabs button { background: transparent; color: white; padding: 10px; border: 1px solid rgba(255,255,255,0.2); cursor: pointer; }
    .qo-tabs button.qo-active { background: var(--color-secondary); color: black; font-weight: 800; }
  `]
})
export class OrderComponent implements OnInit {
  private readonly auth = inject(AuthService);
  readonly catalog = inject(CatalogService);
  readonly cart = inject(CartService);
  private readonly orderService = inject(OrderService);
  private readonly notifications = inject(NotificationService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly loading = signal(true);
  readonly submitting = signal(false);
  readonly itemKind = signal<'Product' | 'Offer'>('Product');
  readonly item = signal<Product | Offer | null>(null);
  readonly qty = signal(1);
  readonly selectedAddons = signal<string[]>([]);

  readonly itemTitle = computed(() => {
    const itm = this.item();
    if (!itm) return '';
    return 'name' in itm ? itm.name : itm.title;
  });

  readonly calculatedTotal = computed(() => {
    const itm = this.item();
    if (!itm) return 0;
    const addonsSum = this.selectedAddons().reduce((sum, a) => sum + this.catalog.getAddonPrice(a), 0);
    return (itm.price + addonsSum) * this.qty();
  });

  showQuickOrderForm = false;
  qoName = '';
  qoPhone = '';
  qoType: 'pickup' | 'delivery' = 'pickup';
  qoAddress = '';
  qoNote = '';

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) {
      if (!this.qoName) this.qoName = user.displayName;
      if (!this.qoPhone && user.phone) this.qoPhone = user.phone;
    }
    if (this.catalog.addons().length === 0) {
      this.catalog.fetchAddons(true).subscribe((addons) => this.catalog.addons.set(addons));
    }

    this.route.paramMap.subscribe((params) => {
      const id = params.get('id') || '';
      this.loading.set(true);
      this.catalog.resolveOrderItemById(id).subscribe((resolved) => {
        if (!resolved) {
          this.notifications.error('Item not found.');
          this.goBack();
        } else {
          this.itemKind.set(resolved.kind);
          this.item.set(resolved.item);
        }
        this.loading.set(false);
      });
    });
  }

  goBack(): void {
    this.router.navigate(['/menu']);
  }

  incrementQty(): void {
    this.qty.update((q) => q + 1);
  }

  decrementQty(): void {
    this.qty.update((q) => (q > 1 ? q - 1 : 1));
  }

  toggleAddon(addon: string): void {
    this.selectedAddons.update((addons) =>
      addons.includes(addon) ? addons.filter((a) => a !== addon) : [...addons, addon]
    );
  }

  addToCart(): void {
    const itm = this.item();
    if (!itm) return;

    this.cart.addToCart(
      {
        itemId: itm.id,
        itemType: this.itemKind(),
        name: this.itemTitle(),
        price: itm.price,
        imageBase64: itm.imageBase64,
        selectedAddons: [...this.selectedAddons()],
        complementaryItems: itm.complementaryItems
      },
      this.qty()
    );

    this.notifications.success(`${this.itemTitle()} added to cart.`);
    this.router.navigate(['/menu']);
  }

  orderOnWhatsApp(): void {
    const itm = this.item();
    if (!itm) return;
    if (!this.qoName.trim() || !this.qoPhone.trim()) {
      this.notifications.error('Please enter your name and phone number.');
      return;
    }

    this.submitting.set(true);
    this.orderService
      .createOrder({
        customerName: this.qoName.trim(),
        customerPhone: this.qoPhone.trim(),
        orderType: this.qoType,
        deliveryAddress: this.qoType === 'delivery' ? this.qoAddress.trim() : null,
        specialNote: this.qoNote.trim() || null,
        items: [
          {
            itemId: itm.id,
            quantity: this.qty(),
            selectedAddons: [...this.selectedAddons()]
          }
        ]
      })
      .subscribe({
        next: (order) => {
          this.submitting.set(false);
          this.showQuickOrderForm = false;
          this.notifications.success(`Order #${order.id} placed!`);
          window.open(order.whatsAppUrl, '_blank');
        },
        error: () => {
          this.submitting.set(false);
        }
      });
  }

  viewCart(): void {
    this.router.navigate(['/cart']);
  }
}
