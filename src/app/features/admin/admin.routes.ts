import { Routes } from '@angular/router';
import { AdminComponent } from './admin.component';
import { adminAuthGuard } from '../../core/guards/auth.guard';

export const ADMIN_ROUTES: Routes = [
  {
    path: 'login',
    loadComponent: () => import('../auth/login/login.component').then((m) => m.LoginComponent)
  },
  {
    path: '',
    component: AdminComponent,
    canActivate: [adminAuthGuard],
    children: [
      { path: '', redirectTo: 'inventory', pathMatch: 'full' },
      { path: 'inventory', loadComponent: () => import('./inventory/inventory.component').then((m) => m.InventoryComponent) },
      { path: 'offers', loadComponent: () => import('./offers/offers.component').then((m) => m.OffersComponent) },
      { path: 'dashboard', loadComponent: () => import('./dashboard/dashboard.component').then((m) => m.DashboardComponent) },
      { path: 'orders', loadComponent: () => import('./orders/orders.component').then((m) => m.AdminOrdersComponent) },
      { path: 'gallery', loadComponent: () => import('./gallery/gallery.component').then((m) => m.GalleryComponent) },
      { path: 'wishes', loadComponent: () => import('./wishes/wishes.component').then((m) => m.WishesComponent) }
    ]
  }
];
