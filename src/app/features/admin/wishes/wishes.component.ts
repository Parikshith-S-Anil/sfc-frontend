import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { WishPoster, WishPosterPayload } from '../../../core/models/catalog.models';
import { FuturisticDatePickerComponent } from '../../../shared/components/futuristic-date-picker/futuristic-date-picker.component';

@Component({
  selector: 'app-wishes',
  standalone: true,
  imports: [CommonModule, FormsModule, FuturisticDatePickerComponent],
  template: `
    <div class="inventory-container">
      <div class="header-section">
        <h1 class="page-title">Wishes & Celebrations</h1>
        <p class="subtitle">Upload special day posters (e.g. Happy New Year, Eid) that display ONLY on specific dates.</p>
      </div>

      <div class="admin-card glass-form">
        <h3 class="card-heading">{{ editMode ? 'Edit' : 'Create New' }} Scheduled Wish</h3>
        <form (ngSubmit)="saveWish()" class="admin-form">
          <div class="form-grid">
            <div class="input-group">
              <label>Event Name / Title</label>
              <input type="text" class="admin-input" [ngModel]="newWish().title" (ngModelChange)="updateNewWish('title', $event)" name="title" placeholder="e.g. Happy Holi">
            </div>
            <div class="input-group">
              <label>Target Display Date</label>
              <app-futuristic-date-picker
                [value]="newWish().targetDate"
                (valueChange)="updateNewWish('targetDate', $event)" />
            </div>
          </div>
          <div class="form-grid" style="margin-top: 15px;">
             <div class="input-group full-width">
               <label>Upload Poster Image</label>
               <input type="file" accept="image/*" (change)="onFileSelected($event)" class="admin-input file-input">
             </div>
          </div>

          @if (newWish().imageBase64) {
            <div class="preview-box">
               <img [src]="newWish().imageBase64" alt="Wish Preview">
               <button type="button" class="btn-remove-p-img" (click)="updateNewWish('imageBase64', '')">Remove</button>
            </div>
          }

          <div style="display:flex; justify-content: space-between; align-items: center; margin-top: 25px;">
            <div class="toggle-group">
               <label class="switch">
                 <input type="checkbox" [ngModel]="newWish().isActive" (ngModelChange)="updateNewWish('isActive', $event)" name="isActive">
                 <span class="slider round"></span>
               </label>
               <span class="active-label">Activate Delivery / Schedule</span>
            </div>
            <div style="display:flex; gap: 10px;">
              @if (editMode) {
                <button type="button" class="btn-cancel" (click)="cancelEdit()">Cancel</button>
              }
              <button type="submit" class="admin-btn-primary" [disabled]="isProcessingImage || saving()">
                {{ isProcessingImage ? 'Processing...' : saving() ? 'Saving...' : (editMode ? 'Update Event' : 'Schedule Poster') }}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div class="inventory-list">
        <h3 style="margin-bottom: 1.5rem; color: var(--color-text);">Scheduled Events ({{ catalog.wishes().length }})</h3>

        <div class="admin-gallery-grid">
           @for (wish of catalog.wishes(); track wish.id) {
             <div class="admin-item-card glass-card">
                <div class="item-img-wrapper">
                   @if (wish.imageBase64) {
                     <img [src]="wish.imageBase64" [alt]="wish.title">
                   } @else {
                     <div class="no-img">No Image</div>
                   }
                </div>
                <div class="wish-info">
                   <h4>{{ wish.title }}</h4>
                   <div class="wish-date">Date: {{ wish.targetDate | date:'mediumDate' }}</div>
                   <span class="status-badge" [class.active-badge]="wish.isActive">{{ wish.isActive ? 'Active' : 'Inactive' }}</span>
                </div>
                <div class="item-bottom">
                   <div style="display:flex; gap: 8px;">
                     <button type="button" class="btn-edit-icon" (click)="editWish(wish)" title="Edit">✎</button>
                     <button type="button" class="btn-danger-icon" (click)="deleteWish(wish.id)" title="Remove">🗑</button>
                   </div>
                </div>
             </div>
           }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .inventory-container { color: white; padding-bottom: 50px; }
    .header-section { margin-bottom: 2rem; }
    .page-title { font-size: 2.5rem; font-weight: 900; margin-bottom: 0.5rem; color: var(--color-secondary); }
    .subtitle { color: #ffe6e6; font-size: 1.1rem; }
    .glass-form {
      position: relative;
      z-index: 20;
      overflow: visible;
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
    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
    @media (max-width: 768px) { .form-grid { grid-template-columns: 1fr; } }
    .full-width { grid-column: 1 / -1; }
    .input-group label { display: block; font-weight: 700; color: #ffcccc; margin-bottom: 0.6rem; font-size: 0.95rem; }
    .admin-input {
      width: 100%; padding: 12px 16px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 10px; color: white; font-family: inherit; font-size: 1rem; transition: 0.3s;
    }
    .file-input { padding: 9px; cursor: pointer; }
    .preview-box { margin-top: 15px; position: relative; width: 200px; height: 150px; border-radius: 12px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2); background: rgba(0,0,0,0.3); }
    .preview-box img { width: 100%; height: 100%; object-fit: cover; }
    .btn-remove-p-img { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(228,0,43,0.8); color: white; border: none; font-size: 0.75rem; padding: 4px; cursor: pointer; }
    .toggle-group { display: flex; align-items: center; gap: 15px; }
    .active-label { font-weight: 800; color: #ffcccc; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 1px; }
    .switch { position: relative; display: inline-block; width: 50px; height: 26px; }
    .switch input { opacity: 0; width: 0; height: 0; }
    .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(255,255,255,0.2); transition: .4s; border-radius: 34px; border: 1px solid rgba(255,255,255,0.2); }
    .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 4px; bottom: 3px; background-color: white; transition: .4s; border-radius: 50%; }
    input:checked + .slider { background-color: #25D366; border-color: #25D366; }
    input:checked + .slider:before { transform: translateX(24px); }
    .btn-cancel { background: rgba(255, 255, 255, 0.1); color: white; border: none; padding: 14px 28px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; }
    .admin-btn-primary { background: var(--color-bg); color: white; border: none; padding: 14px 28px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; box-shadow: 0 4px 15px rgba(228, 0, 43, 0.4); }
    .admin-gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem; }
    .item-img-wrapper { height: 180px; background: rgba(0,0,0,0.3); border-bottom: 1px solid rgba(255,255,255,0.1); }
    .item-img-wrapper img { width: 100%; height: 100%; object-fit: cover; }
    .no-img { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; font-weight: 700; color: #555; }
    .wish-info { padding: 1.5rem; color: white; }
    .wish-info h4 { font-size: 1.3rem; font-weight: 800; margin-bottom: 8px; color: var(--color-secondary); }
    .wish-date { color: #ccc; font-size: 0.9rem; margin-bottom: 12px; }
    .status-badge { display: inline-block; padding: 4px 10px; border-radius: 6px; font-size: 0.8rem; font-weight: 900; background: rgba(255,255,255,0.1); color: #ccc; border: 1px solid rgba(255,255,255,0.1); }
    .status-badge.active-badge { background: rgba(37, 211, 102, 0.1); color: #25D366; border-color: #25D366; }
    .item-bottom { display: flex; justify-content: flex-end; padding: 12px 15px; background: rgba(0,0,0,0.1); border-top: 1px solid rgba(255,255,255,0.1); }
    .btn-edit-icon, .btn-danger-icon { border: none; width: 38px; height: 38px; border-radius: 50%; cursor: pointer; }
  `]
})
export class WishesComponent implements OnInit {
  readonly catalog = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  editMode = false;
  editingId: string | null = null;
  isProcessingImage = false;
  readonly saving = signal(false);

  readonly newWish = signal<WishPosterPayload>({
    title: '',
    targetDate: '',
    imageBase64: '',
    isActive: true
  });

  ngOnInit(): void {
    this.catalog.loadAdminWishes();
  }

  updateNewWish(field: keyof WishPosterPayload, value: any): void {
    this.newWish.update((curr) => ({ ...curr, [field]: value }));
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
          const MAX_WIDTH = 800;
          let width = img.width;
          let height = img.height;
          if (width > MAX_WIDTH) {
            height = height * (MAX_WIDTH / width);
            width = MAX_WIDTH;
          }
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
          this.updateNewWish('imageBase64', canvas.toDataURL('image/jpeg', 0.6));
          this.isProcessingImage = false;
        };
        img.onerror = () => {
          this.isProcessingImage = false;
        };
        img.src = e.target.result;
      };
      reader.onerror = () => {
        this.isProcessingImage = false;
      };
      reader.readAsDataURL(file);
    }
  }

  editWish(wish: WishPoster): void {
    this.editMode = true;
    this.editingId = wish.id;
    this.newWish.set({
      title: wish.title,
      targetDate: wish.targetDate,
      imageBase64: wish.imageBase64,
      isActive: wish.isActive
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editMode = false;
    this.editingId = null;
    this.newWish.set({ title: '', targetDate: '', imageBase64: '', isActive: true });
  }

  saveWish(): void {
    const wish = this.newWish();
    if (!wish.title || !wish.targetDate) {
      this.notifications.error('Title and Target Date are required.');
      return;
    }

    this.saving.set(true);
    const request$ =
      this.editMode && this.editingId
        ? this.catalog.updateWish(this.editingId, wish)
        : this.catalog.createWish(wish);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success(this.editMode ? 'Wish updated.' : 'Wish poster scheduled.');
        this.cancelEdit();
      },
      error: () => this.saving.set(false)
    });
  }

  async deleteWish(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Scheduled Event?',
      message: 'Remove this scheduled celebration poster?',
      confirmText: 'Delete',
      danger: true
    });
    if (confirmed) {
      this.catalog.deleteWish(id).subscribe(() => {
        this.notifications.success('Scheduled event deleted.');
      });
    }
  }
}
