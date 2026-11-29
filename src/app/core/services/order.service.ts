import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse, PagedResult } from '../models/api.models';
import { CartQuoteResponse, CreateOrderRequest, OrderDto, OrderItemInput } from '../models/order.models';

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/orders`;

  createOrder(request: CreateOrderRequest): Observable<OrderDto> {
    return this.http.post<ApiResponse<OrderDto>>(this.baseUrl, request).pipe(map((r) => r.data!));
  }

  calculateQuote(items: OrderItemInput[]): Observable<CartQuoteResponse> {
    return this.http
      .post<ApiResponse<CartQuoteResponse>>(`${this.baseUrl}/quote`, { items })
      .pipe(map((r) => r.data!));
  }

  getOrders(options: { page?: number; pageSize?: number; status?: string; search?: string } = {}): Observable<PagedResult<OrderDto>> {
    let params = new HttpParams()
      .set('page', String(options.page ?? 1))
      .set('pageSize', String(options.pageSize ?? 50));

    if (options.status) params = params.set('status', options.status);
    if (options.search) params = params.set('search', options.search);

    return this.http
      .get<ApiResponse<PagedResult<OrderDto>>>(this.baseUrl, { params })
      .pipe(map((r) => r.data ?? { items: [], totalCount: 0, page: 1, pageSize: 50, totalPages: 0 }));
  }

  updateStatus(id: number, status: string): Observable<OrderDto> {
    return this.http
      .patch<ApiResponse<OrderDto>>(`${this.baseUrl}/${id}/status`, { status })
      .pipe(map((r) => r.data!));
  }
}
