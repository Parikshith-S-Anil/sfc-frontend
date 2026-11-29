import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderService } from '../../../core/services/order.service';
import { NotificationService } from '../../../core/services/notification.service';
import { OrderDto } from '../../../core/models/order.models';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="orders-container">
      <div class="header-section">
        <h1 class="page-title">Customer Orders</h1>
        <p class="subtitle">Track incoming pickup & delivery orders persisted by the API.</p>
      </div>

      <div class="filters-bar">
        <input
          type="text"
          class="admin-input search-input"
          placeholder="Search customer name or phone..."
          [ngModel]="searchTerm()"
          (ngModelChange)="onSearchChange($event)">
        <select class="admin-input status-filter" [ngModel]="statusFilter()" (ngModelChange)="onStatusFilterChange($event)">
          <option value="">All Statuses</option>
          @for (s of statuses; track s) {
            <option [value]="s">{{ s }}</option>
          }
        </select>
      </div>

      @if (loading()) {
        <div class="empty-state">Loading orders...</div>
      } @else if (orders().length === 0) {
        <div class="empty-state">No orders found matching your filters.</div>
      } @else {
        <div class="orders-list">
          @for (order of orders(); track order.id) {
            <div class="order-card glass-card">
              <div class="order-top">
                <div>
                  <h3>Order #{{ order.id }} — {{ order.customerName }}</h3>
                  <p class="meta">📞 {{ order.customerPhone }} • {{ order.orderType | uppercase }} • {{ order.createdAt | date:'medium' }}</p>
                  @if (order.deliveryAddress) {
                    <p class="meta">📍 {{ order.deliveryAddress }}</p>
                  }
                  @if (order.specialNote) {
                    <p class="meta">📝 {{ order.specialNote }}</p>
                  }
                </div>
                <div class="order-right">
                  <div class="total-badge">₹{{ order.totalAmount }}</div>
                  <select class="status-select" [ngModel]="order.status" (ngModelChange)="changeStatus(order, $event)">
                    @for (s of statuses; track s) {
                      <option [value]="s">{{ s }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="order-items">
                @for (item of order.items; track $index) {
                  <div class="order-line">
                    <span>{{ item.quantity }}× {{ item.itemName }}</span>
                    @if (item.selectedAddons.length > 0) {
                      <small>(+ {{ item.selectedAddons.join(', ') }})</small>
                    }
                    <strong>₹{{ item.lineTotal }}</strong>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .orders-container { color: white; padding-bottom: 40px; }
    .header-section { margin-bottom: 1.5rem; }
    .page-title { font-size: 2.5rem; font-weight: 900; color: var(--color-secondary); }
    .subtitle { color: #ffe6e6; }
    .filters-bar { display: flex; gap: 12px; margin-bottom: 1.5rem; flex-wrap: wrap; }
    .admin-input {
      padding: 12px 16px; background: rgba(255, 255, 255, 0.08); border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 10px; color: white; font-size: 0.95rem;
    }
    .search-input { flex: 1; min-width: 240px; }
    .status-filter option, .status-select option { background: #330005; color: white; }
    .orders-list { display: flex; flex-direction: column; gap: 1rem; }
    .order-card { padding: 1.5rem; }
    .order-top { display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
    .order-top h3 { color: var(--color-secondary); margin-bottom: 4px; }
    .meta { font-size: 0.9rem; color: #ffcccc; }
    .order-right { display: flex; align-items: center; gap: 12px; }
    .total-badge { font-size: 1.4rem; font-weight: 900; }
    .status-select {
      padding: 8px 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.3);
      background: rgba(0,0,0,0.3); color: white; font-weight: 700;
    }
    .order-items { border-top: 1px solid rgba(255,255,255,0.12); padding-top: 0.75rem; display: flex; flex-direction: column; gap: 6px; }
    .order-line { display: flex; justify-content: space-between; gap: 10px; font-size: 0.92rem; }
    .empty-state { background: rgba(255,255,255,0.05); color: #ccc; padding: 40px; border-radius: 16px; text-align: center; }
  `]
})
export class AdminOrdersComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly notifications = inject(NotificationService);

  readonly statuses = ['Pending', 'Confirmed', 'Preparing', 'Ready', 'Completed', 'Cancelled'];
  readonly orders = signal<OrderDto[]>([]);
  readonly loading = signal(true);
  readonly searchTerm = signal('');
  readonly statusFilter = signal('');

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading.set(true);
    this.orderService
      .getOrders({
        page: 1,
        pageSize: 50,
        status: this.statusFilter() || undefined,
        search: this.searchTerm().trim() || undefined
      })
      .subscribe({
        next: (res) => {
          this.orders.set(res.items);
          this.loading.set(false);
        },
        error: () => this.loading.set(false)
      });
  }

  onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.loadOrders();
  }

  onStatusFilterChange(value: string): void {
    this.statusFilter.set(value);
    this.loadOrders();
  }

  changeStatus(order: OrderDto, newStatus: string): void {
    this.orderService.updateStatus(order.id, newStatus).subscribe((updated) => {
      this.orders.update((list) => list.map((o) => (o.id === order.id ? updated : o)));
      this.notifications.success(`Order #${order.id} marked ${updated.status}.`);
    });
  }
}
