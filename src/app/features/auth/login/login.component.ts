import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BrandLogoComponent } from '../../../shared/components/brand-logo/brand-logo.component';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BrandLogoComponent],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card glass-form">
        <div class="brand">
          <app-brand-logo [iconSize]="52" subtitle="Sign In" [centered]="true" />
        </div>

        <form (ngSubmit)="submit()">
          <div class="field">
            <label for="username">Username</label>
            <input
              id="username"
              type="text"
              [(ngModel)]="username"
              name="username"
              required
              autocomplete="username"
              placeholder="Enter username"
            >
          </div>

          <div class="field">
            <label for="password">Password</label>
            <input
              id="password"
              type="password"
              [(ngModel)]="password"
              name="password"
              required
              autocomplete="current-password"
              placeholder="••••••••"
            >
          </div>

          <button type="submit" class="auth-btn" [disabled]="loading()">
            {{ loading() ? 'Signing In...' : 'Sign In' }}
          </button>
        </form>

        <div class="auth-links">
          <span>New to SFC? <a routerLink="/register">Create an account</a></span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--color-bg);
      padding: 20px;
    }
    .auth-card {
      width: 100%;
      max-width: 420px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 20px;
      padding: 2.5rem;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
    }
    .brand {
      text-align: center;
      margin-bottom: 2rem;
    }
    .field {
      margin-bottom: 1.25rem;
    }
    .field label {
      display: block;
      font-size: 0.85rem;
      font-weight: 700;
      color: #ffcccc;
      margin-bottom: 0.4rem;
    }
    .field input {
      width: 100%;
      padding: 12px 14px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(0, 0, 0, 0.25);
      color: white;
      font-size: 1rem;
      outline: none;
    }
    .field input:focus {
      border-color: var(--color-secondary);
    }
    .auth-btn {
      width: 100%;
      padding: 14px;
      border: none;
      border-radius: 10px;
      background: var(--color-secondary);
      color: black;
      font-weight: 900;
      font-size: 1rem;
      cursor: pointer;
      margin-top: 0.5rem;
      transition: filter var(--transition-fast);
    }
    .auth-btn:hover:not(:disabled) {
      filter: brightness(1.06);
    }
    .auth-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .auth-links {
      margin-top: 1.5rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.65rem;
      font-size: 0.9rem;
      color: var(--color-text-muted);
    }
    .auth-links a {
      color: var(--color-secondary);
      font-weight: 700;
      text-decoration: none;
    }
    .auth-links a:hover {
      text-decoration: underline;
    }
  `]
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly notifications = inject(NotificationService);

  username = '';
  password = '';
  readonly loading = signal(false);

  submit(): void {
    if (!this.username.trim() || !this.password) {
      this.notifications.error('Enter both username and password.');
      return;
    }

    this.loading.set(true);
    this.auth.login({ username: this.username.trim(), password: this.password }).subscribe({
      next: (res) => {
        this.loading.set(false);
        const user = res.data?.user;
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');

        if (user?.role === 'Admin') {
          this.notifications.success('Signed in to SFC Admin.');
          this.router.navigateByUrl(returnUrl || '/admin/dashboard');
          return;
        }

        this.notifications.success(`Welcome back, ${user?.displayName || 'Customer'}!`);
        const target = returnUrl && !returnUrl.startsWith('/admin') ? returnUrl : '/menu';
        this.router.navigateByUrl(target);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }
}
