import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [RouterOutlet],
  template: `
    <div class="customer-layout">
      <!-- We will inject the 3D scene globally behind this layout later -->
      <router-outlet></router-outlet>
    </div>
  `,
  styles: [`
    .customer-layout {
      min-height: 100vh;
      position: relative;
      z-index: 1;
    }
  `]
})
export class CustomerComponent {}
