import { Routes } from '@angular/router';
import { CustomerComponent } from './customer.component';

export const CUSTOMER_ROUTES: Routes = [
  {
    path: '',
    component: CustomerComponent,
    children: [
      { path: 'menu', loadComponent: () => import('./landing/landing.component').then(m => m.LandingComponent) },
      { path: 'order/:id', loadComponent: () => import('./order/order.component').then(m => m.OrderComponent) },
      { path: 'cart', loadComponent: () => import('./cart/cart.component').then(m => m.CartComponent) }
    ]
  }
];
