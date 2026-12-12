import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api.models';
import { AdminUser, LoginRequest, LoginResponse, RegisterRequest } from '../models/auth.models';

const TOKEN_STORAGE_KEY = 'sfc_auth_token';
const USER_STORAGE_KEY = 'sfc_auth_user';
const LEGACY_TOKEN_STORAGE_KEY = 'sfc_admin_token';
const LEGACY_USER_STORAGE_KEY = 'sfc_admin_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = `${environment.apiBaseUrl}/auth`;

  private readonly _token = signal<string | null>(this.readStoredToken());
  private readonly _user = signal<AdminUser | null>(this.readStoredUser());

  readonly token = this._token.asReadonly();
  readonly currentUser = this._user.asReadonly();
  readonly isAuthenticated = computed(() => Boolean(this._token()));
  readonly isAdmin = computed(() => this._user()?.role === 'Admin');

  constructor() {
    localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_USER_STORAGE_KEY);
  }

  login(credentials: LoginRequest): Observable<ApiResponse<LoginResponse>> {
    return this.http.post<ApiResponse<LoginResponse>>(`${this.apiUrl}/login`, credentials).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.persistSession(res.data);
        }
      })
    );
  }

  register(payload: RegisterRequest): Observable<ApiResponse<LoginResponse>> {
    return this.http.post<ApiResponse<LoginResponse>>(`${this.apiUrl}/register`, payload).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.persistSession(res.data);
        }
      })
    );
  }

  googleLogin(idToken: string): Observable<ApiResponse<LoginResponse>> {
    return this.http.post<ApiResponse<LoginResponse>>(`${this.apiUrl}/google`, { idToken }).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this.persistSession(res.data);
        }
      })
    );
  }

  verifySession(): Observable<ApiResponse<AdminUser>> {
    return this.http.get<ApiResponse<AdminUser>>(`${this.apiUrl}/me`).pipe(
      tap((res) => {
        if (res.success && res.data) {
          this._user.set(res.data);
          sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(res.data));
        }
      })
    );
  }

  /** Refresh the in-memory + stored session user after a profile update. */
  applyUpdatedUser(user: AdminUser): void {
    this._user.set(user);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  }

  logout(redirectTo: string | boolean = true): void {
    this._token.set(null);
    this._user.set(null);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    localStorage.removeItem(LEGACY_TOKEN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_USER_STORAGE_KEY);
    if (redirectTo === true) {
      this.router.navigate(['/login']);
    } else if (typeof redirectTo === 'string') {
      this.router.navigateByUrl(redirectTo);
    }
  }

  private persistSession(session: LoginResponse): void {
    this._token.set(session.token);
    this._user.set(session.user);
    sessionStorage.setItem(TOKEN_STORAGE_KEY, session.token);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(session.user));
  }

  private readStoredToken(): string | null {
    return sessionStorage.getItem(TOKEN_STORAGE_KEY);
  }

  private readStoredUser(): AdminUser | null {
    const raw = sessionStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as AdminUser;
    } catch {
      return null;
    }
  }
}
