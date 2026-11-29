import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CatalogService } from '../../../core/services/catalog.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dashboard-container">
      <h1 class="text-gradient" style="margin-bottom: 2rem;">Overview</h1>

      @if (catalog.dashboardSummary(); as s) {
        <div class="stats-grid">
          <div class="glass-card stat-card">
            <h3>Total Products</h3>
            <p class="stat-value">{{ s.totalProducts }}</p>
            <small>{{ s.availableProducts }} available</small>
          </div>
          <div class="glass-card stat-card">
            <h3>Active Offers</h3>
            <p class="stat-value">{{ s.activeOffers }}</p>
          </div>
          <div class="glass-card stat-card">
            <h3>Total Orders</h3>
            <p class="stat-value">{{ s.totalOrders }}</p>
            <small>{{ s.pendingOrders }} pending • {{ s.todayOrdersCount }} today</small>
          </div>
          <div class="glass-card stat-card">
            <h3>Total Revenue</h3>
            <p class="stat-value">₹{{ s.totalRevenue }}</p>
          </div>
          <div class="glass-card stat-card">
            <h3>Gallery Images</h3>
            <p class="stat-value">{{ s.totalGalleryImages }}</p>
          </div>
          <div class="glass-card stat-card">
            <h3>Active Wishes</h3>
            <p class="stat-value">{{ s.activeWishes }}</p>
          </div>
        </div>
      } @else {
        <p style="color: var(--color-text-muted);">Loading dashboard metrics...</p>
      }
    </div>
  `,
  styles: [`
    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 1.5rem;
    }
    .stat-card {
      padding: 2rem;
      text-align: center;
    }
    .stat-card small {
      display: block;
      margin-top: 0.5rem;
      color: var(--color-text-muted);
      font-weight: 600;
    }
    .stat-value {
      font-size: 2.8rem;
      font-weight: 800;
      color: var(--color-secondary);
      margin-top: 0.8rem;
    }
  `]
})
export class DashboardComponent implements OnInit {
  readonly catalog = inject(CatalogService);

  ngOnInit(): void {
    this.catalog.loadDashboardSummary();
  }
}
