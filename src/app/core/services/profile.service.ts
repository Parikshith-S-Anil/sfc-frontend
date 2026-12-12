import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api.models';
import { AdminUser, UpdateProfileRequest } from '../models/auth.models';
import { OrderDto } from '../models/order.models';
import { ShopInfo } from '../models/shop.models';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private readonly http = inject(HttpClient);
  private readonly auth = inject(AuthService);
  private readonly apiUrl = environment.apiBaseUrl;

  updateProfile(payload: UpdateProfileRequest): Observable<AdminUser> {
    return this.http.put<ApiResponse<AdminUser>>(`${this.apiUrl}/auth/profile`, payload).pipe(
      map((r) => r.data!),
      tap((user) => this.auth.applyUpdatedUser(user))
    );
  }

  myOrders(options: { page?: number; pageSize?: number } = {}): Observable<PagedResult<OrderDto>> {
    const params = new HttpParams()
      .set('page', String(options.page ?? 1))
      .set('pageSize', String(options.pageSize ?? 20));

    return this.http
      .get<ApiResponse<PagedResult<OrderDto>>>(`${this.apiUrl}/orders/my`, { params })
      .pipe(map((r) => r.data ?? { items: [], totalCount: 0, page: 1, pageSize: 20, totalPages: 0 }));
  }

  myOrder(id: number): Observable<OrderDto> {
    return this.http
      .get<ApiResponse<OrderDto>>(`${this.apiUrl}/orders/my/${id}`)
      .pipe(map((r) => r.data!));
  }

  shopInfo(): Observable<ShopInfo> {
    return this.http
      .get<ApiResponse<ShopInfo>>(`${this.apiUrl}/shop/info`)
      .pipe(map((r) => r.data!));
  }
}
