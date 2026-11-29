import { Component, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CatalogService } from '../../core/services/catalog.service';
import { NotificationService } from '../../core/services/notification.service';
import { BrandLogoComponent } from '../../shared/components/brand-logo/brand-logo.component';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, BrandLogoComponent],
  template: `
    <div class="admin-layout">
      <aside class="sidebar glass-panel">
        <div style="margin-bottom: 0.75rem;">
          <app-brand-logo [iconSize]="36" subtitle="Admin Panel" [compact]="true" />
        </div>
        @if (auth.currentUser(); as user) {
          <p class="admin-user-label">{{ user.displayName }}</p>
        }
        <nav class="nav-menu">
          <a routerLink="/admin/dashboard" routerLinkActive="active" class="nav-link">Dashboard</a>
          <a routerLink="/admin/orders" routerLinkActive="active" class="nav-link">Orders</a>
          <a routerLink="/admin/offers" routerLinkActive="active" class="nav-link">Offers</a>
          <a routerLink="/admin/inventory" routerLinkActive="active" class="nav-link">Inventory</a>
          <a routerLink="/admin/gallery" routerLinkActive="active" class="nav-link">Gallery</a>
          <a routerLink="/admin/wishes" routerLinkActive="active" class="nav-link">Wishes/Events</a>
        </nav>
        <button type="button" class="logout-btn" (click)="auth.logout()">Sign Out</button>
      </aside>
      <main class="content">
        @if (catalog.hasPendingLegacyData()) {
          <div class="legacy-import-banner">
            <div>
              <strong>Legacy Browser Images &amp; Posters Found</strong>
              <p>Images or marquee posters from the previous version were found in localStorage. Import them into SQL Server so all visitors can see them.</p>
            </div>
            <button type="button" class="legacy-import-btn" [disabled]="importing()" (click)="importLegacyData()">
              {{ importing() ? 'Importing...' : 'Import Images to Database' }}
            </button>
          </div>
        }
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .admin-layout {
      display: flex;
      min-height: 100vh;
      background: var(--color-bg);
      color: var(--color-text);
    }
    .sidebar {
      width: 260px;
      padding: 2rem;
      display: flex;
      flex-direction: column;
      border-radius: 0;
      border-left: none;
      border-top: none;
      border-bottom: none;
    }
    .admin-user-label {
      font-size: 0.85rem;
      color: var(--color-text-muted);
      margin-bottom: 1.5rem;
    }
    .nav-menu {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      flex: 1;
    }
    .nav-link {
      display: block;
      padding: 0.9rem 1rem;
      color: var(--color-text);
      text-decoration: none;
      border-radius: 8px;
      transition: background 0.2s;
      font-weight: 600;
    }
    .nav-link:hover { background: rgba(255, 255, 255, 0.08); }
    .nav-link.active {
      background: rgba(255, 193, 7, 0.15);
      color: var(--color-secondary);
      border-left: 4px solid var(--color-secondary);
    }
    .logout-btn {
      margin-top: 1.5rem;
      padding: 0.8rem 1rem;
      background: rgba(255, 255, 255, 0.1);
      color: white;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 8px;
      font-weight: 700;
      cursor: pointer;
    }
    .logout-btn:hover { background: rgba(255, 255, 255, 0.2); }
    .content { flex: 1; padding: 2rem; overflow-y: auto; }
    .legacy-import-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      padding: 16px 20px;
      margin-bottom: 1.5rem;
      border-radius: 14px;
      background: rgba(255, 193, 7, 0.14);
      border: 1px solid var(--color-secondary);
    }
    .legacy-import-banner p {
      font-size: 0.88rem;
      color: #ffe6e6;
      margin-top: 4px;
    }
    .legacy-import-btn {
      padding: 10px 18px;
      border-radius: 999px;
      border: none;
      background: var(--color-secondary);
      color: #000;
      font-weight: 900;
      cursor: pointer;
      white-space: nowrap;
    }

    @media (max-width: 900px) {
      .admin-layout { flex-direction: column; }
      .sidebar {
        width: 100%; border-right: none; border-bottom: 1px solid rgba(255,255,255,0.1);
        padding: 1rem; position: sticky; top: 0; z-index: 1000; background: var(--color-bg);
      }
      .nav-menu { flex-direction: row; overflow-x: auto; gap: 10px; padding-bottom: 5px; }
      .nav-link { white-space: nowrap; padding: 0.6rem 1rem; font-size: 0.9rem; border-left: none; border-bottom: 3px solid transparent; }
      .nav-link.active { border-left: none; border-bottom: 3px solid var(--color-secondary); }
      .content { padding: 1rem; }
      .sidebar h2, .admin-user-label { display: none; }
      .logout-btn { margin-top: 0.5rem; padding: 0.5rem 0.9rem; align-self: flex-end; }
    }
  `]
})
export class AdminComponent {
  readonly auth = inject(AuthService);
  readonly catalog = inject(CatalogService);
  private readonly notifications = inject(NotificationService);
  readonly importing = signal(false);

  importLegacyData(): void {
    this.importing.set(true);
    this.catalog.importLegacyLocalStorage().subscribe({
      next: (res) => {
        this.importing.set(false);
        this.notifications.success(
          `Imported: ${res.productsUpdated + res.productsAdded} products, ${res.offersUpdated + res.offersAdded} offers, ${res.galleryAdded} gallery posters, ${res.wishesAdded} wishes.`
        );
      },
      error: () => this.importing.set(false)
    });
  }
}
