import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-gallery',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="inventory-container">
      <div class="header-section">
        <h1 class="page-title">Gallery Marquee</h1>
        <p class="subtitle">Bulk upload images to display on the customer homepage scrolling banner.</p>
      </div>

      <div class="admin-card glass-form center-upload">
        <div class="upload-box" [class.dragover]="isDragging"
             (dragover)="onDragOver($event)"
             (dragleave)="onDragLeave($event)"
             (drop)="onDrop($event)">

           <div class="upload-icon pulse-icon">📸</div>
           <h2>Add Photos to Gallery</h2>
           <p>Drag & Drop, browse local files, or paste an image URL from the web</p>

           <div class="upload-methods">
             <label class="admin-btn-primary">
                Browse Local Files
                <input type="file" multiple accept="image/*" (change)="onFilesSelected($event)" style="display: none;">
             </label>

             <div class="url-upload-row">
               <input type="text" class="admin-input" placeholder="Paste Image URL here..." #urlInput (keyup.enter)="uploadFromUrl(urlInput.value); urlInput.value=''">
               <button type="button" class="admin-btn-secondary" [disabled]="isUploadingUrl()" (click)="uploadFromUrl(urlInput.value); urlInput.value=''">
                 {{ isUploadingUrl() ? 'Loading...' : 'Add from URL' }}
               </button>
             </div>
           </div>

           <div class="search-tip">
             <a href="https://www.google.com/search?q=fried+chicken+advertising+poster+hd&tbm=isch" target="_blank" class="search-link">🔍 Search for images on Google</a>
           </div>
        </div>
      </div>

      <div class="inventory-list">
        <h3 style="margin-bottom: 1.5rem; color: var(--color-text);">Active Marquee Images ({{ catalog.gallery().length }})</h3>

        @if (catalog.gallery().length === 0) {
          <div class="empty-state">
            No images uploaded yet. Add some above to start the marquee!
          </div>
        } @else {
          <div class="admin-gallery-grid">
             @for (img of catalog.gallery(); track img.id) {
               <div class="admin-item-card glass-card">
                  <div class="item-img-wrapper">
                     <img [src]="img.imageBase64" [alt]="img.caption">
                  </div>
                  <div class="item-bottom">
                     <button type="button" class="btn-danger-icon" (click)="deleteImage(img.id)" title="Delete Image">🗑 Remove</button>
                  </div>
               </div>
             }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .inventory-container { color: white; padding-bottom: 50px; }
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
    .center-upload { text-align: center; }
    .upload-box { border: 2px dashed rgba(255, 255, 255, 0.3); padding: 40px 20px; border-radius: 16px; background: rgba(255, 255, 255, 0.05); transition: 0.3s; }
    .upload-box.dragover { border-color: var(--color-secondary); background: rgba(228, 0, 43, 0.1); }
    .upload-icon { font-size: 4rem; margin-bottom: 10px; }
    .pulse-icon { animation: pulse 2s infinite; }
    @keyframes pulse { 0% { opacity: 0.7; transform: scale(1); } 50% { opacity: 1; transform: scale(1.05); } 100% { opacity: 0.7; transform: scale(1); } }
    .upload-box h2 { font-size: 1.8rem; font-weight: 900; color: white; margin-bottom: 5px; }
    .upload-box p { color: #ccc; font-size: 1.1rem; margin-bottom: 20px; }
    .admin-btn-primary { background: var(--color-bg); color: white; border: none; padding: 14px 28px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; box-shadow: 0 4px 15px rgba(228, 0, 43, 0.4); }
    .upload-methods { display: flex; flex-direction: column; gap: 15px; margin-top: 25px; align-items: center; }
    .url-upload-row { display: flex; gap: 10px; width: 100%; max-width: 500px; }
    .admin-input { flex: 1; padding: 10px 14px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.08); color: white; }
    .admin-btn-secondary { background: white; color: black; border: none; padding: 10px 15px; border-radius: 8px; font-weight: 800; cursor: pointer; }
    .search-tip { margin-top: 15px; }
    .search-link { color: var(--color-secondary); font-size: 0.9rem; font-weight: 800; text-decoration: none; border-bottom: 1px dashed; }
    .admin-gallery-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 1.5rem; }
    .item-img-wrapper { height: 350px; background: rgba(0,0,0,0.3); border-bottom: 1px solid rgba(255,255,255,0.1); }
    .item-img-wrapper img { width: 100%; height: 100%; object-fit: cover; }
    .item-bottom { display: flex; justify-content: center; padding: 15px; background: rgba(0,0,0,0.1); }
    .btn-danger-icon { padding: 8px 16px; border-radius: 8px; border: none; background: rgba(244, 67, 54, 0.2); color: #ef5350; font-weight: 700; cursor: pointer; }
    .btn-danger-icon:hover { background: #f44336; color: white; }
    .empty-state { background: rgba(255,255,255,0.05); color: #ccc; padding: 40px; border-radius: 16px; text-align: center; border: 1px dashed rgba(255,255,255,0.2); }
    @media (max-width: 768px) {
       .glass-form { padding: 1.5rem; }
       .admin-gallery-grid { grid-template-columns: 1fr; }
       .upload-box h2 { font-size: 1.4rem; }
    }
  `]
})
export class GalleryComponent implements OnInit {
  readonly catalog = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);
  isDragging = false;
  readonly isUploadingUrl = signal(false);

  ngOnInit(): void {
    this.catalog.loadAdminGallery();
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging = false;
    if (event.dataTransfer?.files) {
      this.processFiles(event.dataTransfer.files);
    }
  }

  onFilesSelected(event: any): void {
    if (event.target.files) {
      this.processFiles(event.target.files);
    }
  }

  processFiles(files: FileList): void {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (file.type.startsWith('image/')) {
        this.compressImage(file, (base64String) => {
          this.catalog.addGalleryImage('SFC Gallery Image', base64String).subscribe(() => {
            this.notifications.success('Image uploaded to gallery.');
          });
        });
      }
    }
  }

  private compressImage(file: File, callback: (base64: string) => void): void {
    const reader = new FileReader();
    reader.onload = (e: any) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 600;
        let targetWidth = img.width;
        let targetHeight = img.height;
        if (img.width > MAX_WIDTH) {
          const scale = MAX_WIDTH / img.width;
          targetWidth = MAX_WIDTH;
          targetHeight = img.height * scale;
        }
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        canvas.getContext('2d')?.drawImage(img, 0, 0, targetWidth, targetHeight);
        callback(canvas.toDataURL('image/jpeg', 0.6));
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  uploadFromUrl(url: string): void {
    if (!url || !url.trim()) return;
    this.isUploadingUrl.set(true);
    this.catalog.fetchImageFromUrl(url.trim()).subscribe({
      next: (dataUri) => {
        this.catalog.addGalleryImage('SFC Web Image', dataUri).subscribe({
          next: () => {
            this.isUploadingUrl.set(false);
            this.notifications.success('Image added from URL.');
          },
          error: () => this.isUploadingUrl.set(false)
        });
      },
      error: () => this.isUploadingUrl.set(false)
    });
  }

  async deleteImage(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Remove Gallery Poster?',
      message: 'Delete this image from the homepage marquee?',
      confirmText: 'Remove',
      danger: true
    });
    if (confirmed) {
      this.catalog.deleteGalleryImage(id).subscribe(() => {
        this.notifications.success('Gallery image removed.');
      });
    }
  }
}
