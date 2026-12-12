import { Component, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ProfileService } from '../../../core/services/profile.service';
import { NotificationService } from '../../../core/services/notification.service';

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
          <p class="placeholder-text">Order history loads here.</p>
        </section>
      }

      @if (activeTab() === 'about') {
        <section class="sfc-card">
          <h2 class="section-heading">Application Specification</h2>
          <p class="placeholder-text">App info loads here.</p>
        </section>
      }

      @if (activeTab() === 'agreement') {
        <section class="sfc-card">
          <h2 class="section-heading">Application Agreement</h2>
          <p class="placeholder-text">Agreement loads here.</p>
        </section>
      }

      @if (activeTab() === 'shop') {
        <section class="sfc-card">
          <h2 class="section-heading">Shop Info</h2>
          <p class="placeholder-text">Shop info loads here.</p>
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
  }

  selectShop(): void {
    this.activeTab.set('shop');
  }
}
