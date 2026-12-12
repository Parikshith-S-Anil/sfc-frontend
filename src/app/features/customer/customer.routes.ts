import { Routes } from '@angular/router';
import { customerAuthGuard } from '../../core/guards/auth.guard';
import { CustomerComponent } from './customer.component';

export const CUSTOMER_ROUTES: Routes = [
  {
    path: '',
    component: CustomerComponent,
    children: [
      { path: 'menu', loadComponent: () => import('./landing/landing.component').then(m => m.LandingComponent) },
      { path: 'order/:id', loadComponent: () => import('./order/order.component').then(m => m.OrderComponent) },
      { path: 'cart', loadComponent: () => import('./cart/cart.component').then(m => m.CartComponent) },
      {
        path: 'profile',
        canActivate: [customerAuthGuard],
        loadComponent: () => import('./profile/profile.component').then(m => m.ProfileComponent)
      }
    ]
  }
];
