import { Component, inject, signal, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { BrandLogoComponent } from '../../../shared/components/brand-logo/brand-logo.component';

const GOOGLE_WEB_CLIENT_ID = '299438256563-936s1eqd12bnmdtkpnm5j2q7qb16ehgl.apps.googleusercontent.com';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, BrandLogoComponent],
  template: `
    <div class="auth-wrapper">
      <div class="auth-card glass-form">
        <div class="brand">
          <app-brand-logo [iconSize]="52" subtitle="Create Account" [centered]="true" />
        </div>

        <form (ngSubmit)="submit()">
          <div class="field">
            <label for="displayName">Full Name *</label>
            <input
              id="displayName"
              type="text"
              [(ngModel)]="displayName"
              name="displayName"
              required
              autocomplete="name"
              placeholder="Your name"
            >
          </div>

          <div class="field">
            <label for="username">Username *</label>
            <input
              id="username"
              type="text"
              [(ngModel)]="username"
              name="username"
              required
              autocomplete="username"
              placeholder="Choose a username"
            >
          </div>

          <div class="field-row">
            <div class="field">
              <label for="phone">Phone *</label>
              <input
                id="phone"
                type="tel"
                [(ngModel)]="phone"
                name="phone"
                required
                autocomplete="tel"
                placeholder="9876543210"
              >
            </div>

            <div class="field">
              <label for="email">Email *</label>
              <input
                id="email"
                type="email"
                [(ngModel)]="email"
                name="email"
                required
                autocomplete="email"
                placeholder="you@example.com"
              >
            </div>
          </div>

          <div class="field">
            <label for="password">Password *</label>
            <input
              id="password"
              type="password"
              [(ngModel)]="password"
              name="password"
              required
              autocomplete="new-password"
              placeholder="At least 6 characters"
            >
          </div>

          <div class="field">
            <label for="confirmPassword">Confirm Password *</label>
            <input
              id="confirmPassword"
              type="password"
              [(ngModel)]="confirmPassword"
              name="confirmPassword"
              required
              autocomplete="new-password"
              placeholder="Re-enter password"
            >
          </div>

          <button type="submit" class="auth-btn" [disabled]="loading()">
            {{ loading() ? 'Creating Account...' : 'Register' }}
          </button>

          <div class="google-btn-wrapper">
            <div id="google-signin-btn-register"></div>
            @if (googleLoading()) {
              <div class="google-loading">Signing in with Google...</div>
            }
          </div>
        </form>

        <div class="auth-links">
          <span>Already have an account? <a routerLink="/login">Sign In</a></span>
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
      max-width: 460px;
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 20px;
      padding: 2.25rem;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.4);
    }
    .brand {
      text-align: center;
      margin-bottom: 1.75rem;
    }
    .field-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    @media (max-width: 480px) {
      .field-row { grid-template-columns: 1fr; gap: 0; }
    }
    .field {
      margin-bottom: 1rem;
    }
    .field label {
      display: block;
      font-size: 0.85rem;
      font-weight: 700;
      color: #ffcccc;
      margin-bottom: 0.35rem;
    }
    .field input {
      width: 100%;
      padding: 11px 14px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: rgba(0, 0, 0, 0.25);
      color: white;
      font-size: 0.95rem;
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
    .google-btn-wrapper {
      margin-top: 1rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      min-height: 44px;
    }
    .google-loading {
      font-size: 0.85rem;
      color: var(--color-text-muted);
    }
    .auth-links {
      margin-top: 1.4rem;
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
export class RegisterComponent implements AfterViewInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly notifications = inject(NotificationService);

  displayName = '';
  username = '';
  phone = '';
  email = '';
  password = '';
  confirmPassword = '';
  readonly loading = signal(false);
  readonly googleLoading = signal(false);

  ngAfterViewInit(): void {
    this.loadGoogleScript();
  }

  ngOnDestroy(): void {}

  private loadGoogleScript(): void {
    if (typeof (window as any).google !== 'undefined') {
      this.initializeGoogle();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => this.initializeGoogle();
    document.head.appendChild(script);
  }

  private initializeGoogle(): void {
    const google = (window as any).google;
    if (!google?.accounts?.id) return;

    google.accounts.id.initialize({
      client_id: GOOGLE_WEB_CLIENT_ID,
      callback: (response: any) => this.handleGoogleCredential(response.credential),
    });

    const btnContainer = document.getElementById('google-signin-btn-register');
    if (btnContainer) {
      google.accounts.id.renderButton(btnContainer, {
        theme: 'filled_black',
        size: 'large',
        width: 320,
        text: 'signup_with',
      });
    }
  }

  private handleGoogleCredential(idToken: string): void {
    this.googleLoading.set(true);
    this.auth.googleLogin(idToken).subscribe({
      next: (res) => {
        this.googleLoading.set(false);
        this.notifications.success(`Account created! Welcome, ${res.data?.user.displayName || 'Customer'}.`);
        this.router.navigateByUrl('/menu');
      },
      error: () => {
        this.googleLoading.set(false);
        this.notifications.error('Google sign-in failed. Please try again.');
      }
    });
  }

  submit(): void {
    const name = this.displayName.trim();
    const user = this.username.trim();
    const phone = this.phone.trim();
    const email = this.email.trim();
    if (!name || !user || !phone || !email || !this.password) {
      this.notifications.error('Full name, username, phone, email, and password are required.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      this.notifications.error('Please enter a valid email address.');
      return;
    }
    if (this.password.length < 6) {
      this.notifications.error('Password must be at least 6 characters.');
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.notifications.error('Passwords do not match.');
      return;
    }

    this.loading.set(true);
    this.auth.register({
      displayName: name,
      username: user,
      password: this.password,
      phone,
      email
    }).subscribe({
      next: (res) => {
        this.loading.set(false);
        this.notifications.success(`Account created! Welcome, ${res.data?.user.displayName || name}.`);
        this.router.navigateByUrl('/menu');
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }
}
