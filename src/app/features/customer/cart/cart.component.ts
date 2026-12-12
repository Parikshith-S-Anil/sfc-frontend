import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CartService } from '../../../core/services/cart.service';
import { AuthService } from '../../../core/services/auth.service';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BrandLogoComponent } from '../../../shared/components/brand-logo/brand-logo.component';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [CommonModule, FormsModule, BrandLogoComponent],
  template: `
    <header class="sfc-header">
      <div class="header-container">
        <div class="header-left">
          <button class="btn-goback" (click)="goBack()" title="Return to Menu">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
            <span>Go Back</span>
          </button>
        </div>
        <div class="logo-box">
           <app-brand-logo [iconSize]="36" subtitle="SFC Kadakkal" [compact]="true" />
         </div>
      </div>
    </header>

    <main class="cart-page">
      <h1 class="page-title">Your Order Summary</h1>

      @if (cart.cartCount() === 0) {
        <div class="empty-cart">
           <div class="empty-icon">🛒</div>
           <h2>Your cart is empty!</h2>
           <p>Looks like you haven't added anything delicious yet.</p>
           <button class="btn-primary mt-4" (click)="goBack()">Browse Menu</button>
        </div>
      } @else {
        <div class="cart-content">
           <div class="cart-items-list sfc-card">
              <div class="summary-title-row">
                <h3 class="section-heading" style="margin-bottom: 0; border-bottom: none; padding-bottom: 0;">🍗 Order Items</h3>
                <span class="items-count-pill">{{ cart.cartCount() }} {{ cart.cartCount() === 1 ? 'Item' : 'Items' }}</span>
              </div>
              @for (item of cart.cart(); track $index) {
                <div class="cart-item">
                   <div class="item-img">
                      @if (item.imageBase64) {
                        <img [src]="item.imageBase64" [alt]="item.name">
                      } @else {
                        <div class="no-img">CFC</div>
                      }
                   </div>
                   <div class="item-details">
                      <h3 class="item-name">{{ item.name }}</h3>
                      <div class="item-meta">
                        <span class="base-unit-price">₹{{ item.price }} × {{ item.quantity }}</span>
                        @if (item.complementaryItems && item.complementaryItems.length > 0) {
                          <div class="cart-free-pill">🎁 Free: {{ item.complementaryItems.join(', ') }}</div>
                        }
                        @if (item.selectedAddons && item.selectedAddons.length > 0) {
                          <div class="cart-item-addons">
                             @for (addon of item.selectedAddons; track addon) {
                               <div class="cart-addon-pill">
                                 + {{ addon }} (₹{{ catalog.getAddonPrice(addon) }})
                               </div>
                             }
                          </div>
                        }
                      </div>
                   </div>
                   <div class="item-total">
                      <strong>₹{{ cart.getItemTotal(item) }}</strong>
                   </div>
                   <button type="button" class="remove-btn" (click)="cart.removeItem($index)">✖</button>
                </div>
              }

              <div class="totals-row">
                <span>Order Subtotal ({{ cart.cartCount() }} items):</span>
                <span class="big-total">₹{{ cart.cartTotal() }}</span>
              </div>
           </div>

           <div class="checkout-panel sfc-card">
              <h2 class="section-heading">📋 Delivery Details</h2>
              <div class="form-field"><label>Your Name *</label><input class="form-input" type="text" [(ngModel)]="customerName"></div>
              <div class="form-field"><label>Phone Number *</label><input class="form-input" type="tel" [(ngModel)]="customerPhone"></div>
              <div class="form-field">
                <label>Order Type *</label>
                <div class="toggle-tabs">
                  <button type="button" [class.active-tab]="orderType === 'pickup'" (click)="orderType = 'pickup'">🏪 Pickup</button>
                  <button type="button" [class.active-tab]="orderType === 'delivery'" (click)="orderType = 'delivery'">🚚 Delivery</button>
                </div>
              </div>
              @if (orderType === 'delivery') {
                <div class="form-field"><label>Address *</label><textarea class="form-input" [(ngModel)]="deliveryAddress" rows="3"></textarea></div>
              }
              <div class="form-field"><label>Special Note</label><input class="form-input" type="text" [(ngModel)]="specialNote"></div>

              <div class="price-summary">
                <div class="summary-row"><span>Subtotal:</span><span>₹{{ cart.cartTotal() }}</span></div>
                @if (orderType === 'delivery') {
                  <div class="summary-row"><span>Delivery Charge:</span><span style="color:#aaa;">Confirmed on WhatsApp</span></div>
                }
                <div class="summary-total"><span>Estimated Total:</span><span>₹{{ cart.cartTotal() }}</span></div>
              </div>

              <button type="button" class="btn-wa" [disabled]="submitting()" (click)="checkoutWhatsApp()">
                {{ submitting() ? 'Placing Order...' : '📲 Confirm Order on WhatsApp' }}
              </button>
              <button type="button" class="btn-clear" (click)="clearCart()">🗑 Clear Table</button>
           </div>
        </div>
      }
    </main>
  `,
  styles: [`
    :host { display: block; background-color: var(--color-bg); min-height: 100vh; color: white; padding-bottom: 60px; }
    .sfc-header { background: var(--color-bg); padding: 5px 20px; border-bottom: 2px solid var(--border-color); position: sticky; top: 0; z-index: 100; }
    .header-container { max-width: 1100px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; min-height: 55px; }
    .btn-goback {
      background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15);
      color: rgba(255,255,255,0.7); padding: 6px 14px; border-radius: 8px; font-size: 0.85rem;
      font-weight: 800; display: flex; align-items: center; gap: 6px; cursor: pointer; transition: all 0.3s;
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .btn-goback:hover { background: rgba(255, 255, 255, 0.15); color: white; transform: translateX(-3px); }
    .logo-box h2 { font-size: 1.5rem; font-style: italic; font-weight: 900; }
    .cart-page { max-width: 1100px; margin: 40px auto; padding: 0 20px; }
    .page-title { font-size: 2.5rem; font-weight: 900; margin-bottom: 30px; color: var(--color-secondary); font-style: italic; }
    .section-heading { font-size: 1.3rem; font-weight: 900; margin-bottom: 20px; border-bottom: 2px solid rgba(255,255,255,0.1); padding-bottom: 10px; }
    .summary-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; border-bottom: 2px solid rgba(255,255,255,0.1); padding-bottom: 12px; }
    .items-count-pill { background: var(--color-secondary); color: #000; font-size: 0.78rem; font-weight: 900; padding: 4px 12px; border-radius: 999px; }
    .cart-free-pill { display: inline-block; margin-top: 6px; background: rgba(37, 211, 102, 0.14); color: #5ef594; font-size: 0.75rem; padding: 3px 10px; border-radius: 20px; border: 1px solid rgba(37, 211, 102, 0.3); font-weight: 700; }
    .cart-content { display: grid; grid-template-columns: 1fr 380px; gap: 30px; }
    @media (max-width: 900px) { .cart-content { grid-template-columns: 1fr; } }
    .sfc-card { background: var(--color-surface); border: 2px solid var(--border-color); border-radius: 20px; padding: 25px; box-shadow: 0 10px 30px rgba(0,0,0,0.4); }

    .cart-item { display: flex; align-items: center; gap: 15px; padding: 15px 0; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .item-img { width: 80px; height: 80px; border-radius: 12px; overflow: hidden; background: rgba(0,0,0,0.3); flex-shrink: 0; display: flex; align-items: center; justify-content: center; }
    .item-img img { width: 100%; height: 100%; object-fit: cover; }
    .item-details { flex: 1; }
    .item-name { font-size: 1.15rem; font-weight: 800; margin-bottom: 6px; }
    .item-meta { margin-bottom: 8px; }
    .base-unit-price { font-size: 0.9rem; color: #ffcccc; font-weight: 600; }
    .cart-item-addons { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .cart-addon-pill { background: rgba(255,193,7,0.1); color: var(--color-secondary); font-size: 0.75rem; padding: 3px 10px; border-radius: 20px; border: 1px solid rgba(255,193,7,0.2); font-weight: 700; }
    .item-qty-row { font-size: 0.9rem; color: white; opacity: 0.8; font-weight: 700; }

    .item-total { font-size: 1.35rem; font-weight: 900; color: var(--color-secondary); margin: 0 15px; }
    .remove-btn { background: rgba(255,0,0,0.1); color: #ff6b6b; border: none; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; }

    .totals-row { display: flex; justify-content: space-between; align-items: center; margin-top: 25px; border-top: 2px dashed rgba(255,255,255,0.1); padding-top: 15px; }
    .big-total { font-size: 2rem; font-weight: 900; color: var(--color-secondary); }

    .form-field { margin-bottom: 15px; }
    .form-field label { display: block; font-size: 0.8rem; font-weight: 800; color: #ffcccc; text-transform: uppercase; margin-bottom: 6px; }
    .form-input { width: 100%; padding: 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.2); background: rgba(0,0,0,0.2); color: white; }
    .toggle-tabs { display: grid; grid-template-columns: 1fr 1fr; border-radius: 10px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2); }
    .toggle-tabs button { background: transparent; color: white; padding: 12px; border: none; cursor: pointer; }
    .active-tab { background: var(--color-secondary) !important; color: black !important; font-weight: 900; }

    .price-summary { background: rgba(0,0,0,0.1); padding: 15px; border-radius: 12px; margin-top: 20px; }
    .summary-row { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .summary-total { display: flex; justify-content: space-between; font-size: 1.4rem; font-weight: 900; color: var(--color-secondary); border-top: 1px dashed rgba(255,255,255,0.2); margin-top: 10px; padding-top: 10px; }

    .btn-wa { background: #25D366; color: white; font-weight: 900; padding: 18px; border-radius: 12px; border: none; width: 100%; margin-top: 20px; cursor: pointer; }
    .btn-clear { background: transparent; color: #ffcccc; border: 1px solid rgba(255,255,255,0.1); padding: 12px; border-radius: 12px; width: 100%; margin-top: 10px; cursor: pointer; }

    .empty-cart { text-align: center; padding: 60px 20px; background: var(--color-surface); border-radius: 20px; border: 2px dashed rgba(255,255,255,0.1); }
    .empty-icon { font-size: 5rem; margin-bottom: 20px; opacity: 0.5; }
    .empty-cart h2 { font-size: 2rem; margin-bottom: 10px; }
    .empty-cart p { color: #ffcccc; margin-bottom: 30px; }
    .mt-4 { margin-top: 20px; }
  `]
})
export class CartComponent implements OnInit {
  private readonly auth = inject(AuthService);
  readonly cart = inject(CartService);
  readonly catalog = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  readonly submitting = signal(false);

  customerName = '';
  customerPhone = '';
  orderType: 'pickup' | 'delivery' = 'pickup';
  deliveryAddress = '';
  specialNote = '';

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (user) {
      if (!this.customerName) this.customerName = user.displayName;
      if (!this.customerPhone && user.phone) this.customerPhone = user.phone;
      if (!this.deliveryAddress && user.address) this.deliveryAddress = user.address;
    }
    if (this.catalog.addons().length === 0) {
      this.catalog.fetchAddons(true).subscribe((addons) => this.catalog.addons.set(addons));
    }
  }

  goBack(): void {
    this.router.navigate(['/menu']);
  }

  async clearCart(): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Clear Your Table?',
      message: 'This will remove all items currently in your order cart.',
      confirmText: 'Clear Cart',
      cancelText: 'Keep Items',
      danger: true
    });
    if (confirmed) {
      this.cart.clearCart();
      this.notifications.info('Cart cleared.');
    }
  }

  checkoutWhatsApp(): void {
    if (this.cart.cartCount() === 0) return;
    if (!this.customerName.trim() || !this.customerPhone.trim()) {
      this.notifications.error('Please enter your name and phone number.');
      return;
    }
    if (this.orderType === 'delivery' && !this.deliveryAddress.trim()) {
      this.notifications.error('Please enter a delivery address.');
      return;
    }

    this.submitting.set(true);
    this.cart
      .checkout({
        customerName: this.customerName.trim(),
        customerPhone: this.customerPhone.trim(),
        orderType: this.orderType,
        deliveryAddress: this.deliveryAddress.trim(),
        specialNote: this.specialNote.trim()
      })
      .subscribe({
        next: (order) => {
          this.submitting.set(false);
          this.notifications.success(`Order #${order.id} placed!`);
          window.open(order.whatsAppUrl, '_blank');
          this.router.navigate(['/menu']);
        },
        error: () => {
          this.submitting.set(false);
        }
      });
  }
}
