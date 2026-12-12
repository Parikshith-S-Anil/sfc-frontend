import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../../../core/services/profile.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderDto } from '../../../core/models/order.models';
import { ShopInfo } from '../../../core/models/shop.models';

export const APP_VERSION = '1.1.0';
const AGREEMENT_STORAGE_KEY = 'sfc_agreement_accepted';

type ProfileTab = 'details' | 'orders' | 'about' | 'agreement' | 'shop';

interface ProfileDraft {
  displayName: string;
  email: string;
  phone: string;
  address: string;
}

const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;
const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <header class="sfc-header">
      <div class="header-container">
        <button class="btn-goback" (click)="goBack()" title="Return to Menu">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          <span>Menu</span>
        </button>
        <h1 class="header-title">My Profile</h1>
        <span class="header-user">{{ user()?.displayName }}</span>
      </div>
    </header>

    <main class="profile-page">
      <nav class="tab-bar" aria-label="Profile sections">
        <button type="button" [class.active-tab]="activeTab() === 'details'" (click)="activeTab.set('details')">👤 Details</button>
        <button type="button" [class.active-tab]="activeTab() === 'orders'" (click)="selectOrders()">🧾 Past Orders</button>
        <button type="button" [class.active-tab]="activeTab() === 'about'" (click)="activeTab.set('about')">📱 App Info</button>
        <button type="button" [class.active-tab]="activeTab() === 'agreement'" (click)="activeTab.set('agreement')">📜 Agreement</button>
        <button type="button" [class.active-tab]="activeTab() === 'shop'" (click)="selectShop()">🏪 Shop</button>
      </nav>

      @if (activeTab() === 'details') {
        <section class="sfc-card">
          <div class="card-title-row">
            <h2 class="section-heading">User Details</h2>
            @if (!editing()) {
              <button type="button" class="btn-edit" (click)="startEdit()">✏️ Edit</button>
            }
          </div>

          @if (!editing()) {
            <dl class="details-list">
              <div class="detail-row"><dt>Name</dt><dd>{{ user()?.displayName }}</dd></div>
              <div class="detail-row"><dt>Username</dt><dd>{{ user()?.username }}</dd></div>
              <div class="detail-row"><dt>Email</dt><dd>{{ user()?.email || '—' }}</dd></div>
              <div class="detail-row"><dt>Phone</dt><dd>{{ user()?.phone || '—' }}</dd></div>
              <div class="detail-row"><dt>Address</dt><dd>{{ user()?.address || '—' }}</dd></div>
            </dl>
          } @else {
            <div class="form-field">
              <label for="pf-name">Full Name *</label>
              <input id="pf-name" class="form-input" type="text" [(ngModel)]="draft.displayName">
              @if (fieldErrors()['displayName']) { <span class="field-error">{{ fieldErrors()['displayName'] }}</span> }
            </div>
            <div class="form-field">
              <label for="pf-email">Email *</label>
              <input id="pf-email" class="form-input" type="email" [(ngModel)]="draft.email">
              @if (fieldErrors()['email']) { <span class="field-error">{{ fieldErrors()['email'] }}</span> }
            </div>
            <div class="form-field">
              <label for="pf-phone">Phone *</label>
              <input id="pf-phone" class="form-input" type="tel" [(ngModel)]="draft.phone">
              @if (fieldErrors()['phone']) { <span class="field-error">{{ fieldErrors()['phone'] }}</span> }
            </div>
            <div class="form-field">
              <label for="pf-address">Address</label>
              <textarea id="pf-address" class="form-input" rows="3" [(ngModel)]="draft.address"></textarea>
              @if (fieldErrors()['address']) { <span class="field-error">{{ fieldErrors()['address'] }}</span> }
            </div>
            <div class="edit-actions">
              <button type="button" class="btn-save" [disabled]="saving()" (click)="save()">
                {{ saving() ? 'Saving...' : 'Save Changes' }}
              </button>
              <button type="button" class="btn-cancel" [disabled]="saving()" (click)="cancelEdit()">Cancel</button>
            </div>
          }
        </section>
      }

      @if (activeTab() === 'orders') {
        <section class="sfc-card">
          <h2 class="section-heading">Past Orders</h2>

          @if (ordersLoading() && orders().length === 0) {
            <p class="placeholder-text">Loading your orders...</p>
          } @else if (ordersError()) {
            <p class="field-error">Could not load your orders.</p>
            <button type="button" class="btn-cancel" (click)="loadOrders(1)">Retry</button>
          } @else if (orders().length === 0) {
            <div class="orders-empty">
              <p>No orders yet. Your placed orders will appear here.</p>
              <a routerLink="/menu" class="btn-browse">Browse Menu</a>
            </div>
          } @else {
            <div class="orders-list">
              @for (o of orders(); track o.id) {
                <div class="order-block">
                  <button type="button" class="order-row" (click)="toggleOrder(o.id)" [attr.aria-expanded]="expandedOrderId() === o.id">
                    <span class="order-id">#{{ o.id }}</span>
                    <span class="order-date">{{ o.createdAt | date:'dd MMM yyyy, hh:mm a':'+0530' }}</span>
                    <span class="order-items">{{ orderSummary(o) }}</span>
                    <span class="order-total">₹{{ o.totalAmount }}</span>
                    <span class="status-badge" [ngClass]="statusClass(o.status)">{{ o.status }}</span>
                  </button>

                  @if (expandedOrderId() === o.id) {
                    <div class="order-detail">
                      @if (expandedLoading()) {
                        <p class="placeholder-text">Loading details...</p>
                      } @else if (expandedOrder(); as detail) {
                        <div class="detail-meta">
                          <span>{{ detail.orderType === 'delivery' ? '🚚 Delivery' : '🏪 Pickup' }}</span>
                          @if (detail.deliveryAddress) { <span>📍 {{ detail.deliveryAddress }}</span> }
                          @if (detail.specialNote) { <span>📝 {{ detail.specialNote }}</span> }
                        </div>
                        @for (item of detail.items; track item.itemId) {
                          <div class="detail-item">
                            <span class="detail-item-name">{{ item.itemName }} × {{ item.quantity }}</span>
                            @if (item.selectedAddons.length > 0) {
                              <span class="detail-item-addons">+ {{ item.selectedAddons.join(', ') }}</span>
                            }
                            @if (item.complementaryItems.length > 0) {
                              <span class="detail-item-free">🎁 {{ item.complementaryItems.join(', ') }}</span>
                            }
                            <span class="detail-item-total">₹{{ item.lineTotal }}</span>
                          </div>
                        }
                        <div class="detail-grand-total">
                          <span>Total</span><span>₹{{ detail.totalAmount }}</span>
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>
            @if (orders().length < ordersTotalCount()) {
              <button type="button" class="btn-load-more" [disabled]="ordersLoading()" (click)="loadOrders(ordersPage() + 1)">
                {{ ordersLoading() ? 'Loading...' : 'Load More' }}
              </button>
            }
          }
        </section>
      }

      @if (activeTab() === 'about') {
        <section class="sfc-card">
          <h2 class="section-heading">Application Specification</h2>
          <dl class="details-list">
            <div class="detail-row"><dt>App</dt><dd>SFC Kadakkal — Cocky's Fried Chicken</dd></div>
            <div class="detail-row"><dt>Version</dt><dd>{{ appVersion }}</dd></div>
            <div class="detail-row"><dt>Platforms</dt><dd>Web (this app) · Android · iOS</dd></div>
          </dl>
          <h3 class="sub-heading">Features</h3>
          <ul class="feature-list">
            <li>Browse the full menu by category, with offers and add-ons</li>
            <li>Cart with live server-side price quotes</li>
            <li>Checkout via WhatsApp — pickup or home delivery</li>
            <li>Order history and profile management for signed-in customers</li>
            <li>Event posters and celebration wishes</li>
          </ul>
          <h3 class="sub-heading">System Requirements</h3>
          <ul class="feature-list">
            <li>Web: any evergreen browser (Chrome, Edge, Firefox, Safari)</li>
            <li>Mobile: Android 8.0+ or iOS 13+</li>
            <li>Internet connection required for ordering</li>
          </ul>
        </section>
      }

      @if (activeTab() === 'agreement') {
        <section class="sfc-card">
          <h2 class="section-heading">Application Agreement</h2>
          <div class="agreement-scroll" tabindex="0">
            <h3>User Agreement — SFC Kadakkal</h3>
            <p>By creating an account or placing an order through the SFC Kadakkal application, you agree to the terms below.</p>
            <h4>1. Ordering</h4>
            <p>Orders placed in the app are transmitted to the store via WhatsApp. An order is confirmed only when the store acknowledges it on WhatsApp. Prices shown are calculated by the store's server; delivery charges, if any, are confirmed by the store before dispatch.</p>
            <h4>2. Pickup &amp; Delivery</h4>
            <p>Pickup orders are collected at the store counter. Delivery is available within the store's service area; the delivery address you provide must be accurate and reachable by phone.</p>
            <h4>3. Cancellation</h4>
            <p>To cancel or change an order, contact the store by phone or WhatsApp as soon as possible. Orders already prepared or dispatched may not be cancellable.</p>
            <h4>4. Your Account</h4>
            <p>You are responsible for keeping your login credentials confidential. Profile details (name, phone, email, address) are used only to process your orders and to show your order history.</p>
            <h4>5. Privacy</h4>
            <p>We store the personal details you provide and your order records. We do not sell your data. Order messages are sent through WhatsApp and are subject to WhatsApp's own terms.</p>
            <h4>6. Availability</h4>
            <p>Menu items, offers, and opening hours may change without notice. The store may refuse or cancel orders in exceptional circumstances (item unavailability, service-area limits, or force majeure).</p>
            <h4>7. Liability</h4>
            <p>The app is provided "as is". The store's liability for any order is limited to the value of that order.</p>
          </div>
          <label class="agreement-accept">
            <input type="checkbox" [checked]="agreementAccepted()" (change)="setAgreementAccepted($any($event.target).checked)">
            <span>I have read and accept the User Agreement</span>
          </label>
        </section>
      }

      @if (activeTab() === 'shop') {
        <section class="sfc-card">
          <h2 class="section-heading">Shop Info</h2>
          @if (shopLoading()) {
            <p class="placeholder-text">Loading shop details...</p>
          } @else if (shopError()) {
            <p class="field-error">Could not load shop details.</p>
            <button type="button" class="btn-cancel" (click)="loadShopInfo()">Retry</button>
          } @else if (shop(); as info) {
            <dl class="details-list">
              <div class="detail-row"><dt>Store</dt><dd>{{ info.brandName }}</dd></div>
              <div class="detail-row"><dt>Tagline</dt><dd>{{ info.tagline }}</dd></div>
              <div class="detail-row"><dt>Address</dt><dd>{{ info.address }}</dd></div>
              <div class="detail-row"><dt>Phone</dt><dd>{{ info.phone }}</dd></div>
              <div class="detail-row"><dt>WhatsApp</dt><dd>{{ info.whatsAppNumber }}</dd></div>
              <div class="detail-row"><dt>Email</dt><dd>{{ info.email }}</dd></div>
            </dl>
            <h3 class="sub-heading">Opening Hours</h3>
            <table class="hours-table">
              @for (entry of info.openingHours; track entry.day) {
                <tr><td>{{ entry.day }}</td><td>{{ entry.hours }}</td></tr>
              }
            </table>
            <a class="btn-map" [href]="info.mapUrl" target="_blank" rel="noopener">📍 Open in Maps</a>
          }
        </section>
      }
    </main>
  `,
  styles: [`
    :host { display: block; background-color: var(--color-bg); min-height: 100vh; color: white; padding-bottom: 60px; }
    .sfc-header { background: var(--color-bg); padding: 5px 20px; border-bottom: 2px solid var(--border-color); position: sticky; top: 0; z-index: 100; }
    .header-container { max-width: 1100px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; min-height: 55px; gap: 12px; }
    .header-title { font-size: 1.3rem; font-weight: 900; color: var(--color-secondary); font-style: italic; }
    .header-user { font-size: 0.85rem; font-weight: 700; color: var(--color-text-muted); }
    .btn-goback {
      background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.15);
      color: rgba(255,255,255,0.7); padding: 6px 14px; border-radius: 8px; font-size: 0.85rem;
      font-weight: 800; display: flex; align-items: center; gap: 6px; cursor: pointer; transition: all 0.3s;
      text-transform: uppercase; letter-spacing: 0.5px;
    }
    .btn-goback:hover { background: rgba(255, 255, 255, 0.15); color: white; transform: translateX(-3px); }
    .profile-page { max-width: 900px; margin: 30px auto; padding: 0 20px; }
    .tab-bar { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 24px; }
    .tab-bar button {
      background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.15); color: white;
      padding: 10px 18px; border-radius: 999px; font-weight: 800; font-size: 0.85rem; cursor: pointer;
      transition: all 0.2s;
    }
    .tab-bar button:hover { background: rgba(255,255,255,0.14); }
    .active-tab { background: var(--color-secondary) !important; color: black !important; border-color: var(--color-secondary) !important; }
    .sfc-card { background: var(--color-surface); border: 2px solid var(--border-color); border-radius: 20px; padding: 25px; box-shadow: 0 10px 30px rgba(0,0,0,0.4); }
    .card-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; }
    .section-heading { font-size: 1.3rem; font-weight: 900; margin-bottom: 20px; border-bottom: 2px solid rgba(255,255,255,0.1); padding-bottom: 10px; }
    .card-title-row .section-heading { margin-bottom: 0; border-bottom: none; padding-bottom: 0; }
    .btn-edit { background: rgba(255,193,7,0.12); color: var(--color-secondary); border: 1px solid rgba(255,193,7,0.4); padding: 8px 16px; border-radius: 999px; font-weight: 800; cursor: pointer; }
    .btn-edit:hover { background: rgba(255,193,7,0.25); }
    .details-list { margin: 0; }
    .detail-row { display: flex; gap: 16px; padding: 12px 0; border-bottom: 1px solid rgba(255,255,255,0.08); }
    .detail-row dt { width: 110px; flex-shrink: 0; font-size: 0.8rem; font-weight: 800; color: #ffcccc; text-transform: uppercase; }
    .detail-row dd { margin: 0; font-weight: 600; word-break: break-word; }
    .form-field { margin-bottom: 15px; }
    .form-field label { display: block; font-size: 0.8rem; font-weight: 800; color: #ffcccc; text-transform: uppercase; margin-bottom: 6px; }
    .form-input { width: 100%; padding: 12px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.2); background: rgba(0,0,0,0.2); color: white; font-family: inherit; }
    .field-error { display: block; color: #ff8a80; font-size: 0.8rem; font-weight: 700; margin-top: 5px; }
    .edit-actions { display: flex; gap: 12px; margin-top: 20px; }
    .btn-save { background: white; color: var(--color-bg); border: none; padding: 12px 28px; border-radius: 999px; font-weight: 800; cursor: pointer; text-transform: uppercase; }
    .btn-save:disabled { background: #ccc; cursor: not-allowed; }
    .btn-cancel { background: transparent; color: white; border: 1px solid rgba(255,255,255,0.3); padding: 12px 24px; border-radius: 999px; font-weight: 800; cursor: pointer; }
    .placeholder-text { color: var(--color-text-muted); }
    .orders-empty { text-align: center; padding: 30px 10px; }
    .orders-empty p { color: var(--color-text-muted); margin-bottom: 18px; }
    .btn-browse { display: inline-block; background: white; color: var(--color-bg); padding: 12px 28px; border-radius: 999px; font-weight: 800; text-decoration: none; text-transform: uppercase; font-size: 0.85rem; }
    .orders-list { display: flex; flex-direction: column; gap: 10px; }
    .order-block { border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; overflow: hidden; }
    .order-row {
      width: 100%; display: flex; align-items: center; gap: 14px; flex-wrap: wrap;
      background: rgba(0,0,0,0.15); border: none; color: white; padding: 14px 16px;
      cursor: pointer; text-align: left; font-family: inherit; font-size: 0.9rem;
    }
    .order-row:hover { background: rgba(0,0,0,0.3); }
    .order-id { font-weight: 900; color: var(--color-secondary); }
    .order-date { color: var(--color-text-muted); font-size: 0.8rem; }
    .order-items { flex: 1; min-width: 140px; font-weight: 600; }
    .order-total { font-weight: 900; font-size: 1.05rem; }
    .status-badge { font-size: 0.7rem; font-weight: 900; padding: 4px 12px; border-radius: 999px; text-transform: uppercase; letter-spacing: 0.5px; }
    .status-pending { background: rgba(255,193,7,0.15); color: var(--color-secondary); border: 1px solid rgba(255,193,7,0.4); }
    .status-completed { background: rgba(27,138,75,0.2); color: #5ef594; border: 1px solid rgba(27,138,75,0.5); }
    .status-cancelled { background: rgba(244,67,54,0.15); color: #ff8a80; border: 1px solid rgba(244,67,54,0.4); }
    .status-active { background: rgba(255,255,255,0.1); color: white; border: 1px solid rgba(255,255,255,0.25); }
    .order-detail { padding: 14px 16px; background: rgba(0,0,0,0.1); border-top: 1px dashed rgba(255,255,255,0.15); }
    .detail-meta { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.82rem; color: var(--color-text-muted); margin-bottom: 12px; }
    .detail-item { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 0.9rem; }
    .detail-item-name { font-weight: 700; }
    .detail-item-addons { color: var(--color-secondary); font-size: 0.78rem; }
    .detail-item-free { color: #5ef594; font-size: 0.78rem; }
    .detail-item-total { margin-left: auto; font-weight: 800; }
    .detail-grand-total { display: flex; justify-content: space-between; font-weight: 900; font-size: 1.1rem; color: var(--color-secondary); padding-top: 10px; }
    .btn-load-more { margin-top: 16px; width: 100%; background: transparent; color: white; border: 1px solid rgba(255,255,255,0.25); padding: 12px; border-radius: 999px; font-weight: 800; cursor: pointer; }
    .btn-load-more:disabled { opacity: 0.6; cursor: wait; }
    .sub-heading { font-size: 1rem; font-weight: 900; color: var(--color-secondary); margin: 20px 0 10px; text-transform: uppercase; letter-spacing: 0.5px; }
    .feature-list { margin: 0; padding-left: 20px; color: var(--color-text-muted); }
    .feature-list li { margin-bottom: 6px; }
    .agreement-scroll { max-height: 50vh; overflow-y: auto; padding: 16px; background: rgba(0,0,0,0.15); border: 1px solid rgba(255,255,255,0.12); border-radius: 12px; font-size: 0.9rem; line-height: 1.6; }
    .agreement-scroll h3 { color: var(--color-secondary); margin-bottom: 10px; }
    .agreement-scroll h4 { margin: 14px 0 6px; }
    .agreement-scroll p { color: var(--color-text-muted); margin-bottom: 8px; }
    .agreement-accept { display: flex; align-items: center; gap: 10px; margin-top: 16px; font-weight: 700; cursor: pointer; }
    .agreement-accept input { width: 18px; height: 18px; accent-color: var(--color-secondary); cursor: pointer; }
    .hours-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .hours-table td { padding: 8px 10px; border-bottom: 1px solid rgba(255,255,255,0.08); font-size: 0.9rem; }
    .hours-table td:first-child { font-weight: 800; color: #ffcccc; }
    .btn-map { display: inline-block; background: var(--color-secondary); color: black; font-weight: 900; padding: 12px 24px; border-radius: 999px; text-decoration: none; }
    .btn-map:hover { filter: brightness(1.06); }
  `]
})
export class ProfileComponent {
  readonly auth = inject(AuthService);
  private readonly profile = inject(ProfileService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  readonly user = computed(() => this.auth.currentUser());
  readonly activeTab = signal<ProfileTab>('details');
  readonly editing = signal(false);
  readonly saving = signal(false);
  readonly fieldErrors = signal<Record<string, string>>({});

  draft: ProfileDraft = { displayName: '', email: '', phone: '', address: '' };

  goBack(): void {
    this.router.navigate(['/menu']);
  }

  startEdit(): void {
    const u = this.user();
    this.draft = {
      displayName: u?.displayName ?? '',
      email: u?.email ?? '',
      phone: u?.phone ?? '',
      address: u?.address ?? ''
    };
    this.fieldErrors.set({});
    this.editing.set(true);
  }

  cancelEdit(): void {
    this.editing.set(false);
    this.fieldErrors.set({});
  }

  save(): void {
    const errors: Record<string, string> = {};
    const name = this.draft.displayName.trim();
    const email = this.draft.email.trim();
    const phone = this.draft.phone.trim();
    const address = this.draft.address.trim();

    if (name.length < 2 || name.length > 120)
      errors['displayName'] = 'Full name must be between 2 and 120 characters.';
    if (!phone || !PHONE_REGEX.test(phone))
      errors['phone'] = 'Please enter a valid phone number.';
    if (!email || email.length > 160 || !EMAIL_REGEX.test(email))
      errors['email'] = 'Please enter a valid email address.';
    if (address.length > 500)
      errors['address'] = 'Address cannot exceed 500 characters.';

    this.fieldErrors.set(errors);
    if (Object.keys(errors).length > 0) return;

    this.saving.set(true);
    this.profile
      .updateProfile({ displayName: name, email, phone, address: address || null })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.editing.set(false);
          this.notifications.success('Profile updated.');
        },
        error: () => {
          this.saving.set(false);
        }
      });
  }

  selectOrders(): void {
    this.activeTab.set('orders');
    if (!this.ordersLoaded && !this.ordersLoading()) {
      this.loadOrders(1);
    }
  }

  readonly orders = signal<OrderDto[]>([]);
  readonly ordersLoading = signal(false);
  readonly ordersError = signal(false);
  readonly ordersTotalCount = signal(0);
  readonly ordersPage = signal(1);
  readonly expandedOrderId = signal<number | null>(null);
  readonly expandedOrder = signal<OrderDto | null>(null);
  readonly expandedLoading = signal(false);
  private ordersLoaded = false;

  loadOrders(page: number): void {
    this.ordersLoading.set(true);
    this.ordersError.set(false);
    this.profile.myOrders({ page, pageSize: 20 }).subscribe({
      next: (result) => {
        this.orders.update((list) => (page === 1 ? result.items : [...list, ...result.items]));
        this.ordersTotalCount.set(result.totalCount);
        this.ordersPage.set(page);
        this.ordersLoading.set(false);
        this.ordersLoaded = true;
      },
      error: () => {
        this.ordersLoading.set(false);
        this.ordersError.set(true);
      }
    });
  }

  toggleOrder(id: number): void {
    if (this.expandedOrderId() === id) {
      this.expandedOrderId.set(null);
      this.expandedOrder.set(null);
      return;
    }
    this.expandedOrderId.set(id);
    this.expandedOrder.set(null);
    this.expandedLoading.set(true);
    this.profile.myOrder(id).subscribe({
      next: (order) => {
        // Guard against stale responses from rapid row switching.
        if (this.expandedOrderId() !== id) return;
        this.expandedOrder.set(order);
        this.expandedLoading.set(false);
      },
      error: () => {
        if (this.expandedOrderId() !== id) return;
        this.expandedLoading.set(false);
        this.expandedOrderId.set(null);
      }
    });
  }

  orderSummary(order: OrderDto): string {
    const first = order.items[0]?.itemName ?? 'Order';
    const rest = order.items.length - 1;
    return rest > 0 ? `${first} +${rest} more` : first;
  }

  statusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'pending': return 'status-pending';
      case 'completed': return 'status-completed';
      case 'cancelled': return 'status-cancelled';
      default: return 'status-active';
    }
  }

  selectShop(): void {
    this.activeTab.set('shop');
    if (!this.shop() && !this.shopLoading()) {
      this.loadShopInfo();
    }
  }

  readonly appVersion = APP_VERSION;
  readonly agreementAccepted = signal(localStorage.getItem(AGREEMENT_STORAGE_KEY) === 'true');
  readonly shop = signal<ShopInfo | null>(null);
  readonly shopLoading = signal(false);
  readonly shopError = signal(false);

  setAgreementAccepted(accepted: boolean): void {
    this.agreementAccepted.set(accepted);
    if (accepted) {
      localStorage.setItem(AGREEMENT_STORAGE_KEY, 'true');
    } else {
      localStorage.removeItem(AGREEMENT_STORAGE_KEY);
    }
  }

  loadShopInfo(): void {
    this.shopLoading.set(true);
    this.shopError.set(false);
    this.profile.shopInfo().subscribe({
      next: (info) => {
        this.shop.set(info);
        this.shopLoading.set(false);
      },
      error: () => {
        this.shopLoading.set(false);
        this.shopError.set(true);
      }
    });
  }
}
