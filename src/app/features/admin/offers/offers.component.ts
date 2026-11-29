import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Offer, OfferPayload } from '../../../core/models/catalog.models';

@Component({
  selector: 'app-offers',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="inventory-container">
      <div class="header-section">
        <h1 class="page-title">Offers & Deals</h1>
        <p class="subtitle">Create exclusive deals and specify complementary/paid extras.</p>
      </div>

      <div class="admin-card glass-form">
        <h3 class="card-heading">{{ editMode ? 'Edit' : 'Create New' }} Offer</h3>
        <form (ngSubmit)="saveOffer()" class="admin-form">
          <div class="form-grid">
            <div class="input-group full-width">
              <label>Offer Title / Headline</label>
              <input type="text" class="admin-input" [ngModel]="newOffer().title" (ngModelChange)="updateNewOffer('title', $event)" name="title" required placeholder="e.g. Weekend Mega Bucket">
            </div>

            <div class="input-group">
              <label>Price (₹)</label>
              <input type="number" class="admin-input" [ngModel]="newOffer().price" (ngModelChange)="updateNewOffer('price', $event)" name="price" required min="0">
            </div>

            <div class="input-group">
              <label>Discount Percentage (%)</label>
              <input type="number" class="admin-input" [ngModel]="newOffer().discountPercentage" (ngModelChange)="updateNewOffer('discountPercentage', $event)" name="discount" required min="0" max="100">
            </div>

            <div class="input-group full-width">
              <label>Promo Image (Poster)</label>
              <div class="image-upload-options">
                <input type="file" class="admin-input file-input" (change)="onFileSelected($event)" accept="image/*">
                <div class="url-input-box">
                  <input type="text" class="admin-input" placeholder="Or paste image URL..." #offUrl (keyup.enter)="loadUrlImage(offUrl.value); offUrl.value=''">
                  <button type="button" class="btn-micro" (click)="loadUrlImage(offUrl.value); offUrl.value=''">Load</button>
                </div>
              </div>
              <div class="search-helper">
                <a [href]="'https://www.google.com/search?q=' + newOffer().title + ' fried chicken offer poster&tbm=isch'" target="_blank">🔍 Find on Google</a>
              </div>
              @if (newOffer().imageBase64) {
                <div class="form-img-preview">
                  <img [src]="newOffer().imageBase64" alt="Preview">
                  <button type="button" class="btn-remove-p-img" (click)="updateNewOffer('imageBase64', '')">Remove</button>
                </div>
              }
            </div>

            <div class="input-group full-width">
              <label>Complementary Items (Free with this offer)</label>
              <div class="addons-grid comp-grid">
                @for (addon of globalAddons(); track addon) {
                  <div class="addon-checkbox-row">
                    <label class="addon-checkbox">
                      <input type="checkbox" (change)="toggleComplementary(addon)" [checked]="isComplementarySelected(addon)">
                      <span>{{ addon }}</span>
                    </label>
                    @if (isComplementarySelected(addon)) {
                      <input type="number" class="qty-mini-input" [value]="getComplementaryQty(addon)" (change)="updateComplementaryQty(addon, $any($event.target).value)" min="1">
                    }
                  </div>
                }
              </div>
            </div>

            <div class="input-group full-width">
              <label>Available Addons (Paid Extras)</label>
              <div class="addons-grid">
                @for (addon of globalAddons(); track addon) {
                  <label class="addon-checkbox">
                    <input type="checkbox" (change)="toggleAddon(addon)" [checked]="newOffer().addons.includes(addon)">
                    <span>{{ addon }}</span>
                  </label>
                }
              </div>
            </div>

            <div class="input-group full-width">
              <label>Description (Subtext)</label>
              <textarea class="admin-input" [ngModel]="newOffer().description" (ngModelChange)="updateNewOffer('description', $event)" name="description" rows="2" placeholder="Explain the offer briefly..."></textarea>
            </div>

            <div class="input-group full-width" style="text-align: right; display:flex; justify-content: flex-end; gap: 10px; margin-top: 10px;">
              @if (editMode) {
                <button type="button" class="btn-cancel" (click)="cancelEdit()">Cancel</button>
              }
              <button type="submit" class="admin-btn-primary" [disabled]="isProcessingImage || saving()">
                {{ isProcessingImage ? 'Processing...' : saving() ? 'Saving...' : (editMode ? 'Update' : 'Launch Deal') }}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div class="inventory-list">
        <h3 style="margin-bottom: 1.5rem; color: var(--color-text);">Active Deals ({{ catalog.offers().length }})</h3>
        <div class="admin-offers-grid">
          @for (offer of catalog.offers(); track offer.id) {
            <div class="admin-item-card glass-card">
              <div class="item-img-wrapper">
                @if (offer.imageBase64) {
                  <img [src]="offer.imageBase64" [alt]="offer.title">
                } @else {
                  <div class="no-img">No Image</div>
                }
                <span class="status-badge bg-red">{{ offer.discountPercentage }}% OFF</span>
              </div>
              <div class="item-details">
                <h4>{{ offer.title }}</h4>
                @if (offer.complementaryItems && offer.complementaryItems.length > 0) {
                  <div class="comp-list-mini">
                     <small>🎁 <strong>Free:</strong> {{ offer.complementaryItems.join(', ') }}</small>
                  </div>
                }
                <p class="desc">{{ offer.description }}</p>
                <div class="price-tag">₹{{ offer.price }}</div>
                @if (offer.addons && offer.addons.length > 0) {
                  <div class="addons-list">
                     <small><strong>Addons:</strong> {{ offer.addons.join(', ') }}</small>
                  </div>
                }
                <div class="item-bottom">
                   <div style="display:flex; gap: 8px;">
                     <button type="button" class="btn-edit-icon" (click)="editOffer(offer)" title="Edit Offer">✎</button>
                     <button type="button" class="btn-danger-icon" (click)="deleteOffer(offer.id)" title="Remove Deal">🗑</button>
                   </div>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .inventory-container { color: white; }
    .header-section { margin-bottom: 2rem; }
    .page-title { font-size: 2.5rem; font-weight: 900; margin-bottom: 0.5rem; color: var(--color-secondary); }
    .subtitle { color: #ffe6e6; font-size: 1.1rem; }
    .glass-form {
      background: rgba(255, 255, 255, 0.1); backdrop-filter: blur(15px); -webkit-backdrop-filter: blur(15px);
      border: 1px solid rgba(255, 255, 255, 0.2); border-radius: 20px; padding: 2.5rem;
      box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.37); margin-bottom: 3rem;
    }
    .glass-card {
      background: rgba(255, 255, 255, 0.1); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 16px; overflow: hidden;
      box-shadow: 0 4px 15px rgba(0, 0, 0, 0.2); display: flex; flex-direction: column;
    }
    .card-heading { font-size: 1.8rem; font-weight: 800; color: var(--color-secondary); margin-bottom: 1.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.2); padding-bottom: 1rem; }
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
    .full-width { grid-column: 1 / -1; }
    .input-group label { display: block; font-size: 0.95rem; font-weight: 700; color: #ffcccc; margin-bottom: 0.6rem; }
    .admin-input {
      width: 100%; padding: 12px 16px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 10px; color: white; font-family: inherit; font-size: 1rem; transition: all 0.3s;
    }
    .file-input { padding: 9px; cursor: pointer; }
    .btn-cancel { background: rgba(255, 255, 255, 0.1); color: white; border: none; padding: 14px 28px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; }
    .admin-btn-primary { background: var(--color-bg); color: white; border: none; padding: 14px 28px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; box-shadow: 0 4px 15px rgba(228, 0, 43, 0.4); }
    .addons-grid { display: flex; flex-wrap: wrap; gap: 0.8rem; background: rgba(0, 0, 0, 0.2); padding: 1.2rem; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.1); }
    .addon-checkbox { display: flex; align-items: center; gap: 8px; font-weight: 600; color: #eee; cursor: pointer; font-size: 0.9rem; }
    .comp-grid { background: rgba(37, 211, 102, 0.1); border-color: rgba(37, 211, 102, 0.2); }
    .addon-checkbox-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 5px 10px; background: rgba(0,0,0,0.1); border-radius: 8px; flex: 1 1 200px; min-width: 200px; }
    .qty-mini-input { width: 50px; background: white; color: black; border: none; padding: 4px; border-radius: 4px; font-weight: 800; text-align: center; }
    .admin-offers-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem; }
    .item-img-wrapper { position: relative; height: 180px; background: rgba(0, 0, 0, 0.2); border-bottom: 1px solid rgba(255, 255, 255, 0.1); }
    .item-img-wrapper img { width: 100%; height: 100%; object-fit: cover; }
    .no-img { display: flex; align-items: center; justify-content: center; height: 100%; color: #666; font-weight: 700; }
    .status-badge { position: absolute; top: 12px; right: 12px; padding: 6px 14px; border-radius: 20px; font-size: 0.9rem; font-weight: 900; color: white; }
    .bg-red { background: var(--color-bg); }
    .item-details { padding: 1.5rem; flex: 1; display: flex; flex-direction: column; color: white; }
    .item-details h4 { font-size: 1.3rem; font-weight: 800; margin-bottom: 10px; color: var(--color-secondary); }
    .comp-list-mini { background: rgba(37, 211, 102, 0.1); color: #25D366; padding: 6px 10px; border-radius: 8px; margin-bottom: 12px; font-size: 0.85rem; }
    .desc { font-size: 0.9rem; color: #ccc; line-height: 1.5; flex: 1; margin-bottom: 15px; }
    .price-tag { font-size: 1.6rem; font-weight: 900; color: white; margin-bottom: 15px; }
    .addons-list { background: rgba(255, 255, 255, 0.05); padding: 10px; border-radius: 8px; border: 1px dashed rgba(255, 255, 255, 0.2); margin-bottom: 15px; }
    .item-bottom { display: flex; justify-content: flex-end; align-items: center; border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 1.2rem; }
    .btn-edit-icon, .btn-danger-icon { border: none; width: 38px; height: 38px; border-radius: 50%; cursor: pointer; }
    .form-img-preview { margin-top: 10px; position: relative; width: 150px; height: 100px; border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2); }
    .form-img-preview img { width: 100%; height: 100%; object-fit: cover; }
    .btn-remove-p-img { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(228,0,43,0.8); color: white; border: none; font-size: 0.75rem; padding: 4px; cursor: pointer; }
    .image-upload-options { display: flex; flex-direction: column; gap: 8px; }
    .url-input-box { display: flex; gap: 5px; }
    .btn-micro { background: white; color: black; border: none; padding: 5px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 800; cursor: pointer; }
    .search-helper { margin-top: 8px; }
    .search-helper a { color: var(--color-secondary); font-size: 0.85rem; text-decoration: none; font-weight: 700; border-bottom: 1px dashed; }
    @media (max-width: 768px) {
      .form-grid { grid-template-columns: 1fr; gap: 1.2rem; }
      .glass-form { padding: 1.5rem; margin-bottom: 2rem; }
      .admin-offers-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class OffersComponent implements OnInit {
  readonly catalog = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  readonly globalAddons = computed(() => this.catalog.addons().map((a) => a.name));

  editMode = false;
  editingId: string | null = null;
  isProcessingImage = false;
  readonly saving = signal(false);

  readonly newOffer = signal<OfferPayload>({
    title: '',
    description: '',
    price: 0,
    discountPercentage: 10,
    imageBase64: '',
    addons: [],
    complementaryItems: [],
    isActive: true
  });

  ngOnInit(): void {
    this.catalog.loadAdminOffersData();
  }

  updateNewOffer(field: keyof OfferPayload, value: any): void {
    this.newOffer.update((curr) => ({ ...curr, [field]: value }));
  }

  toggleAddon(addon: string): void {
    this.newOffer.update((curr) => {
      const addons = [...curr.addons];
      const idx = addons.indexOf(addon);
      if (idx === -1) addons.push(addon);
      else addons.splice(idx, 1);
      return { ...curr, addons };
    });
  }

  toggleComplementary(addon: string): void {
    this.newOffer.update((curr) => {
      const comp = [...curr.complementaryItems];
      const foundIdx = comp.findIndex((s) => s.includes(addon));
      if (foundIdx === -1) comp.push(`1 x ${addon}`);
      else comp.splice(foundIdx, 1);
      return { ...curr, complementaryItems: comp };
    });
  }

  isComplementarySelected(addon: string): boolean {
    return this.newOffer().complementaryItems.some((s) => s.includes(addon));
  }

  getComplementaryQty(addon: string): number {
    const found = this.newOffer().complementaryItems.find((s) => s.includes(addon));
    if (found && found.includes(' x ')) {
      return parseInt(found.split(' x ')[0], 10) || 1;
    }
    return 1;
  }

  updateComplementaryQty(addon: string, qty: any): void {
    const q = parseInt(qty, 10) || 1;
    this.newOffer.update((curr) => {
      const comp = [...curr.complementaryItems];
      const idx = comp.findIndex((s) => s.includes(addon));
      if (idx !== -1) comp[idx] = `${q} x ${addon}`;
      return { ...curr, complementaryItems: comp };
    });
  }

  onFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
      this.isProcessingImage = true;
      const reader = new FileReader();
      reader.onload = (e: any) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const MAX_WIDTH = 600;
          let width = img.width;
          let height = img.height;
          if (width > MAX_WIDTH) {
            height = height * (MAX_WIDTH / width);
            width = MAX_WIDTH;
          }
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
          this.updateNewOffer('imageBase64', canvas.toDataURL('image/jpeg', 0.6));
          this.isProcessingImage = false;
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    }
  }

  loadUrlImage(url: string): void {
    if (!url || !url.trim()) return;
    this.isProcessingImage = true;
    this.catalog.fetchImageFromUrl(url.trim()).subscribe({
      next: (dataUri) => {
        this.updateNewOffer('imageBase64', dataUri);
        this.isProcessingImage = false;
        this.notifications.success('Offer poster loaded.');
      },
      error: () => {
        this.isProcessingImage = false;
      }
    });
  }

  editOffer(offer: Offer): void {
    this.editMode = true;
    this.editingId = offer.id;
    this.newOffer.set({
      title: offer.title,
      description: offer.description,
      price: offer.price,
      discountPercentage: offer.discountPercentage,
      imageBase64: offer.imageBase64,
      addons: [...(offer.addons ?? [])],
      complementaryItems: [...(offer.complementaryItems ?? [])],
      isActive: offer.isActive
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editMode = false;
    this.editingId = null;
    this.newOffer.set({
      title: '',
      description: '',
      price: 0,
      discountPercentage: 10,
      imageBase64: '',
      addons: [],
      complementaryItems: [],
      isActive: true
    });
  }

  saveOffer(): void {
    const off = this.newOffer();
    if (!off.title || off.price < 0) {
      this.notifications.error('Please enter a valid title and price.');
      return;
    }

    this.saving.set(true);
    const request$ =
      this.editMode && this.editingId
        ? this.catalog.updateOffer(this.editingId, off)
        : this.catalog.createOffer(off);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success(this.editMode ? 'Offer updated.' : 'Offer created.');
        this.cancelEdit();
      },
      error: () => this.saving.set(false)
    });
  }

  async deleteOffer(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Offer?',
      message: 'Are you sure you want to delete this promotional offer?',
      confirmText: 'Delete',
      danger: true
    });
    if (confirmed) {
      this.catalog.deleteOffer(id).subscribe(() => {
        this.notifications.success('Offer deleted.');
      });
    }
  }
}
