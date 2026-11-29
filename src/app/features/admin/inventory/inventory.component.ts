import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CatalogService } from '../../../core/services/catalog.service';
import { ConfirmDialogService } from '../../../core/services/confirm-dialog.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Product, ProductPayload } from '../../../core/models/catalog.models';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="inventory-container">
      <div class="header-section">
        <h1 class="page-title">Menu Inventory</h1>
        <p class="subtitle">Manage all your delicious offerings and select complementary/paid addons.</p>
      </div>

      <div class="admin-card glass-form">
        <h3 class="card-heading">{{ editMode ? 'Edit' : 'Add New' }} Item</h3>
        <form (ngSubmit)="saveProduct()" class="admin-form">
          <div class="form-grid">
            <div class="input-group">
              <label>Product Name</label>
              <input type="text" class="admin-input" [ngModel]="newProduct().name" (ngModelChange)="updateNewProduct('name', $event)" name="name" required placeholder="e.g. Extra Crispy Wings">
            </div>
            <div class="input-group">
              <label>Category</label>
              <select class="admin-input" [ngModel]="newProduct().category" (ngModelChange)="updateNewProduct('category', $event)" name="category" required>
                <option value="" disabled>Select Category</option>
                @for (cat of availableCategories(); track cat) {
                  <option [value]="cat">{{ cat }}</option>
                }
              </select>
            </div>
            <div class="input-group">
              <label>Price (₹)</label>
              <input type="number" class="admin-input" [ngModel]="newProduct().price" (ngModelChange)="updateNewProduct('price', $event)" name="price" required min="0">
            </div>
            <div class="input-group">
              <label>Product Image</label>
              <div class="image-upload-options">
                <input type="file" class="admin-input file-input" (change)="onFileSelected($event)" accept="image/*">
                <div class="url-input-box">
                  <input type="text" class="admin-input" placeholder="Or paste image URL..." #prodUrl (keyup.enter)="loadUrlImage(prodUrl.value); prodUrl.value=''">
                  <button type="button" class="btn-micro" (click)="loadUrlImage(prodUrl.value); prodUrl.value=''">Load</button>
                </div>
              </div>
              <div class="search-helper">
                <a [href]="'https://www.google.com/search?q=' + newProduct().name + ' fried chicken high quality&tbm=isch'" target="_blank">🔍 Find on Google</a>
              </div>
              @if (newProduct().imageBase64) {
                <div class="form-img-preview">
                  <img [src]="newProduct().imageBase64" alt="Preview">
                  <button type="button" class="btn-remove-p-img" (click)="updateNewProduct('imageBase64', '')">Remove</button>
                </div>
              }
            </div>

            <div class="input-group full-width">
              <label>Complementary Items (Free with this item)</label>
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
                    <input type="checkbox" (change)="toggleAddon(addon)" [checked]="newProduct().addons.includes(addon)">
                    <span>{{ addon }}</span>
                  </label>
                }
              </div>
            </div>

            <div class="input-group full-width">
              <label>Description</label>
              <textarea class="admin-input" [ngModel]="newProduct().description" (ngModelChange)="updateNewProduct('description', $event)" name="description" rows="3" placeholder="Describe the item..."></textarea>
            </div>

            <div class="input-group checkbox-group">
              <label class="toggle-switch">
                <input type="checkbox" [ngModel]="newProduct().isAvailable" (ngModelChange)="updateNewProduct('isAvailable', $event)" name="isAvailable">
                <span class="slider"></span>
              </label>
              <span class="availability-label">Item Available for Order</span>
            </div>

            <div class="input-group full-width" style="text-align: right; display: flex; justify-content: flex-end; gap: 10px; margin-top: 1.5rem;">
              @if (editMode) {
                <button type="button" class="btn-cancel" (click)="cancelEdit()">Cancel</button>
              }
              <button type="submit" class="admin-btn-primary" [disabled]="isProcessingImage || saving()">
                {{ isProcessingImage ? 'Processing...' : saving() ? 'Saving...' : (editMode ? 'Update Item' : 'Save to Menu') }}
              </button>
            </div>
          </div>
        </form>
      </div>

      <div class="inventory-list">
        <div class="list-header">
          <h3 style="color: var(--color-text);">Search & Manage Menu ({{ filteredProducts().length }})</h3>
          <div class="search-box glass-input">
            <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" placeholder="Search by name or category..." [ngModel]="searchTerm()" (ngModelChange)="searchTerm.set($event)">
          </div>
        </div>

        <div class="admin-products-grid">
          @for (product of filteredProducts(); track product.id) {
            <div class="admin-item-card glass-card" (click)="editProduct(product)" style="cursor:pointer;">
              <div class="item-img-wrapper" [class.unavailable-blur]="!product.isAvailable">
                @if (product.imageBase64) {
                  <img [src]="product.imageBase64" [alt]="product.name">
                } @else {
                  <div class="no-img">No Image</div>
                }
              </div>
              <div class="item-details">
                <div class="item-header-row">
                  <h4>{{ product.name }}</h4>
                  <div class="quick-toggle" (click)="$event.stopPropagation()">
                     <label class="toggle-switch mini">
                       <input type="checkbox" [checked]="product.isAvailable" (change)="toggleAvailability(product)">
                       <span class="slider"></span>
                     </label>
                  </div>
                </div>
                <span class="cat-pill shadow-glass">{{ product.category }}</span>

                @if (product.complementaryItems && product.complementaryItems.length > 0) {
                  <div class="comp-list-mini">
                     <small>🎁 <strong>Free:</strong> {{ product.complementaryItems.join(', ') }}</small>
                  </div>
                }

                <p class="desc">{{ product.description }}</p>

                <div class="item-bottom">
                  <strong class="item-price-text">₹{{ product.price }}</strong>
                  <div style="display:flex; gap: 8px;" (click)="$event.stopPropagation()">
                     <button type="button" class="btn-edit-icon" (click)="editProduct(product)" title="Edit Item">✎</button>
                     <button type="button" class="btn-danger-icon" (click)="deleteProduct(product.id)" title="Delete Item">🗑</button>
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
    .list-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; gap: 20px; }
    .search-box { position: relative; flex: 1; max-width: 400px; display: flex; align-items: center; }
    .glass-input { background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.1); border-radius: 999px; padding: 10px 20px; }
    .glass-input input { background: transparent; border: none; color: white; width: 100%; outline: none; padding-left: 10px; font-weight: 600; }
    .search-icon { opacity: 0.5; }

    .item-header-row { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 5px; }
    .quick-toggle { background: rgba(0,0,0,0.2); padding: 4px 8px; border-radius: 999px; display: flex; align-items: center; }
    .toggle-switch.mini { width: 36px; height: 18px; }
    .toggle-switch.mini .slider:before { height: 12px; width: 12px; left: 3px; bottom: 3px; }
    .toggle-switch.mini input:checked + .slider:before { transform: translateX(18px); }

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
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2); display: flex; flex-direction: column; transition: transform 0.3s;
    }
    .glass-card:hover { transform: translateY(-5px); border-color: rgba(255, 255, 255, 0.2); }

    .card-heading {
      font-size: 1.8rem; font-weight: 800; color: var(--color-secondary);
      margin-bottom: 1.5rem; border-bottom: 1px solid rgba(255, 255, 255, 0.2); padding-bottom: 1rem;
    }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
    .full-width { grid-column: 1 / -1; }
    .input-group label { display: block; font-size: 0.95rem; font-weight: 700; color: #ffcccc; margin-bottom: 0.6rem; }
    .admin-input {
      width: 100%; padding: 12px 16px; background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 10px; color: white; font-family: inherit; font-size: 1rem; transition: all 0.3s;
    }
    .admin-input:focus { outline: none; border-color: var(--color-secondary); background: rgba(255, 255, 255, 0.1); box-shadow: 0 0 15px rgba(228, 0, 43, 0.3); }
    select.admin-input option { background: #330005; color: white; }
    .file-input { padding: 9px; cursor: pointer; }
    .image-upload-options { display: flex; flex-direction: column; gap: 8px; }
    .url-input-box { display: flex; gap: 5px; }
    .btn-micro { background: white; color: black; border: none; padding: 5px 12px; border-radius: 6px; font-size: 0.8rem; font-weight: 800; cursor: pointer; }
    .search-helper { margin-top: 8px; }
    .search-helper a { color: var(--color-secondary); font-size: 0.85rem; text-decoration: none; font-weight: 700; border-bottom: 1px dashed; }

    .addons-grid { display: flex; flex-wrap: wrap; gap: 0.8rem; background: rgba(0, 0, 0, 0.2); padding: 1.2rem; border-radius: 12px; border: 1px solid rgba(255, 255, 255, 0.1); }
    .addon-checkbox { display: flex; align-items: center; gap: 8px; font-weight: 600; color: #eee; cursor: pointer; font-size: 0.9rem; transition: 0.2s; }
    .addon-checkbox:hover { color: var(--color-secondary); }
    .comp-grid { background: rgba(37, 211, 102, 0.1); border-color: rgba(37, 211, 102, 0.2); }
    .comp-grid .addon-checkbox:hover { color: #25D366; }
    .addon-checkbox-row { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 5px 10px; background: rgba(0,0,0,0.1); border-radius: 8px; flex: 1 1 200px; min-width: 200px; }
    .qty-mini-input { width: 50px; background: white; color: black; border: none; padding: 4px; border-radius: 4px; font-weight: 800; text-align: center; }

    .checkbox-group { display: flex; align-items: center; gap: 12px; margin-top: 1rem; }
    .availability-label { font-weight: 800; color: #ffcccc; text-transform: uppercase; font-size: 0.85rem; letter-spacing: 1px; }
    .toggle-switch { position: relative; display: inline-block; width: 50px; height: 26px; }
    .toggle-switch input { opacity: 0; width: 0; height: 0; }
    .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: rgba(255, 255, 255, 0.2); transition: .4s; border-radius: 34px; border: 1px solid rgba(255, 255, 255, 0.2); }
    .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 4px; bottom: 3px; background-color: white; transition: .4s; border-radius: 50%; box-shadow: 0 2px 4px rgba(0,0,0,0.3); }
    input:checked + .slider { background-color: #25D366; border-color: #25D366; }
    input:checked + .slider:before { transform: translateX(24px); }

    .btn-cancel { background: rgba(255, 255, 255, 0.1); color: white; border: none; padding: 14px 28px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; transition: 0.3s; }
    .admin-btn-primary { background: var(--color-bg); color: white; border: none; padding: 14px 28px; border-radius: 10px; font-weight: 800; font-size: 1.05rem; cursor: pointer; transition: 0.3s; box-shadow: 0 4px 15px rgba(228, 0, 43, 0.4); }

    .admin-products-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem; }
    .item-img-wrapper { position: relative; height: 160px; background: rgba(0, 0, 0, 0.3); border-bottom: 1px solid rgba(255,255,255,0.1); }
    .item-img-wrapper img { width: 100%; height: 100%; object-fit: cover; }
    .unavailable-blur img { filter: grayscale(100%) opacity(40%); }
    .no-img { display: flex; align-items: center; justify-content: center; height: 100%; color: #666; font-weight: 700; }

    .item-details { padding: 1.2rem; flex: 1; display: flex; flex-direction: column; color: white; }
    .item-details h4 { font-size: 1.2rem; font-weight: 800; margin-bottom: 6px; color: var(--color-secondary); }
    .cat-pill { display: inline-block; background: rgba(255, 255, 255, 0.1); padding: 4px 10px; border-radius: 6px; font-size: 0.8rem; font-weight: 800; color: #ffcccc; margin-bottom: 10px; align-self: flex-start; border: 1px solid rgba(255,255,255,0.1); }
    .comp-list-mini { background: rgba(37, 211, 102, 0.1); color: #25D366; padding: 6px 10px; border-radius: 8px; margin-bottom: 10px; font-size: 0.85rem; border: 1px solid rgba(37, 211, 102, 0.2); }
    .desc { font-size: 0.85rem; color: #ccc; line-height: 1.4; flex: 1; margin-bottom: 12px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .item-bottom { display: flex; justify-content: space-between; align-items: center; border-top: 1px solid rgba(255, 255, 255, 0.1); padding-top: 1rem; }
    .item-price-text { color: white; font-size: 1.4rem; font-weight: 900; }
    .btn-edit-icon, .btn-danger-icon { border: none; width: 34px; height: 34px; border-radius: 50%; cursor: pointer; }
    .form-img-preview { margin-top: 10px; position: relative; width: 120px; height: 120px; border-radius: 8px; overflow: hidden; border: 1px solid rgba(255,255,255,0.2); }
    .form-img-preview img { width: 100%; height: 100%; object-fit: cover; }
    .btn-remove-p-img { position: absolute; bottom: 0; left: 0; right: 0; background: rgba(228,0,43,0.8); color: white; border: none; font-size: 0.75rem; padding: 4px; cursor: pointer; }

    @media (max-width: 1000px) {
       .list-header { flex-direction: column; align-items: flex-start; }
       .search-box { max-width: 100%; width: 100%; }
    }
    @media (max-width: 768px) {
      .form-grid { grid-template-columns: 1fr; gap: 1.2rem; }
      .glass-form { padding: 1.5rem; margin-bottom: 2rem; }
      .admin-products-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class InventoryComponent implements OnInit {
  readonly catalog = inject(CatalogService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly notifications = inject(NotificationService);

  private readonly defaultCategories = ['Chicken', 'Burgers', 'Pizzas', 'Momos', 'Wraps', 'Extras', 'Softdrinks', 'Offers/Combos'];
  readonly availableCategories = computed(() => {
    const merged = new Set([...this.defaultCategories, ...this.catalog.categories()]);
    return Array.from(merged);
  });
  readonly globalAddons = computed(() => this.catalog.addons().map((a) => a.name));

  editMode = false;
  editingId: string | null = null;
  isProcessingImage = false;
  readonly saving = signal(false);

  readonly searchTerm = signal('');
  readonly filteredProducts = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const all = this.catalog.products();
    if (!term) return all;
    return all.filter((p) => p.name.toLowerCase().includes(term) || p.category.toLowerCase().includes(term));
  });

  readonly newProduct = signal<ProductPayload>({
    name: '',
    description: '',
    price: 0,
    imageBase64: '',
    isAvailable: true,
    category: '',
    addons: [],
    complementaryItems: []
  });

  ngOnInit(): void {
    this.catalog.loadAdminInventoryData();
  }

  toggleAvailability(product: Product): void {
    this.catalog.toggleProductAvailability(product.id, !product.isAvailable).subscribe((updated) => {
      this.notifications.success(`${updated.name} marked ${updated.isAvailable ? 'available' : 'sold out'}.`);
    });
  }

  updateNewProduct(field: keyof ProductPayload, value: any): void {
    this.newProduct.update((curr) => ({ ...curr, [field]: value }));
  }

  toggleAddon(addon: string): void {
    this.newProduct.update((curr) => {
      const addons = [...curr.addons];
      const idx = addons.indexOf(addon);
      if (idx === -1) addons.push(addon);
      else addons.splice(idx, 1);
      return { ...curr, addons };
    });
  }

  toggleComplementary(addon: string): void {
    this.newProduct.update((curr) => {
      const comp = [...curr.complementaryItems];
      const foundIdx = comp.findIndex((s) => s.includes(addon));
      if (foundIdx === -1) comp.push(`1 x ${addon}`);
      else comp.splice(foundIdx, 1);
      return { ...curr, complementaryItems: comp };
    });
  }

  isComplementarySelected(addon: string): boolean {
    return this.newProduct().complementaryItems.some((s) => s.includes(addon));
  }

  getComplementaryQty(addon: string): number {
    const found = this.newProduct().complementaryItems.find((s) => s.includes(addon));
    if (found && found.includes(' x ')) {
      return parseInt(found.split(' x ')[0], 10) || 1;
    }
    return 1;
  }

  updateComplementaryQty(addon: string, qty: any): void {
    const q = parseInt(qty, 10) || 1;
    this.newProduct.update((curr) => {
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
          const MAX_WIDTH = 1200;
          let width = img.width;
          let height = img.height;
          if (width > MAX_WIDTH) {
            height = height * (MAX_WIDTH / width);
            width = MAX_WIDTH;
          }
          canvas.width = width;
          canvas.height = height;
          canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
          this.updateNewProduct('imageBase64', canvas.toDataURL('image/jpeg', 0.8));
          this.isProcessingImage = false;
        };
        img.onerror = () => {
          this.isProcessingImage = false;
          this.notifications.error('Image loading failed.');
        };
        img.src = e.target.result;
      };
      reader.onerror = () => {
        this.isProcessingImage = false;
      };
      reader.readAsDataURL(file);
    }
  }

  loadUrlImage(url: string): void {
    if (!url || !url.trim()) return;
    this.isProcessingImage = true;
    this.catalog.fetchImageFromUrl(url.trim()).subscribe({
      next: (dataUri) => {
        this.updateNewProduct('imageBase64', dataUri);
        this.isProcessingImage = false;
        this.notifications.success('Image loaded from URL.');
      },
      error: () => {
        this.isProcessingImage = false;
      }
    });
  }

  editProduct(product: Product): void {
    this.editMode = true;
    this.editingId = product.id;
    this.newProduct.set({
      name: product.name,
      description: product.description,
      price: product.price,
      imageBase64: product.imageBase64,
      isAvailable: product.isAvailable,
      category: product.category,
      addons: [...(product.addons ?? [])],
      complementaryItems: [...(product.complementaryItems ?? [])]
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelEdit(): void {
    this.editMode = false;
    this.editingId = null;
    this.newProduct.set({
      name: '',
      description: '',
      price: 0,
      imageBase64: '',
      isAvailable: true,
      category: '',
      addons: [],
      complementaryItems: []
    });
  }

  saveProduct(): void {
    const prod = this.newProduct();
    if (!prod.name || !prod.category || prod.price <= 0) {
      this.notifications.error('Please fill in Name, Category, and a Price greater than 0.');
      return;
    }

    this.saving.set(true);
    const request$ =
      this.editMode && this.editingId
        ? this.catalog.updateProduct(this.editingId, prod)
        : this.catalog.createProduct(prod);

    request$.subscribe({
      next: () => {
        this.saving.set(false);
        this.notifications.success(this.editMode ? 'Product updated.' : 'Product added to menu.');
        this.cancelEdit();
      },
      error: () => this.saving.set(false)
    });
  }

  async deleteProduct(id: string): Promise<void> {
    const confirmed = await this.confirmDialog.confirm({
      title: 'Delete Menu Item?',
      message: 'Are you sure you want to remove this product from the menu?',
      confirmText: 'Delete',
      danger: true
    });
    if (confirmed) {
      this.catalog.deleteProduct(id).subscribe(() => {
        this.notifications.success('Product deleted.');
      });
    }
  }
}
