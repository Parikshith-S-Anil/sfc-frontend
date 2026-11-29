import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BrandLogoComponent } from '../../../shared/components/brand-logo/brand-logo.component';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [CommonModule, FormsModule, BrandLogoComponent],
  template: `
    <div class="login-wrapper">
      <div class="login-card glass-form">
        <div class="brand">
          <app-brand-logo [iconSize]="52" subtitle="Admin Console" [centered]="true" />
        </div>

        <form (ngSubmit)="submit()">
          <div class="field">
            <label for="username">Username</label>
            <input id="username" type="text" [(ngModel)]="username" name="username" required placeholder="admin">
          </div>

          <div class="field">
            <label for="password">Password</label>
            <input id="password" type="password" [(ngModel)]="password" name="password" required placeholder="••••••••">
          </div>

          <button type="submit" class="login-btn" [disabled]="loading()">
            {{ loading() ? 'Signing In...' : 'Sign In' }}
          </button>
        </form>
      </div>
    </div>
  `,
  styles: [`
    .login-wrapper {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--color-bg);
      padding: 20px;
    }
    .login-card {
      width: 100%;
      max-width: 400px;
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
    .brand h1 {
      font-size: 3rem;
      font-style: italic;
      font-weight: 900;
      color: var(--color-secondary);
      line-height: 1;
    }
    .brand span {
      font-size: 0.9rem;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: var(--color-text-muted);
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
    }
    .login-btn {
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
    }
    .login-btn:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
  `]
})
export class AdminLoginComponent {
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
      next: () => {
        this.loading.set(false);
        this.notifications.success('Signed in to SFC Admin.');
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/admin/dashboard';
        this.router.navigateByUrl(returnUrl);
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }
}
