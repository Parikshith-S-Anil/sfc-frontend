import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { SKIP_ERROR_TOAST } from '../interceptors/error.interceptor';
import { ApiResponse, PagedResult } from '../models/api.models';
import { NotificationService } from './notification.service';
import {
  Addon,
  DashboardSummary,
  GalleryImage,
  Offer,
  OfferPayload,
  Product,
  ProductPayload,
  WishPoster,
  WishPosterPayload
} from '../models/catalog.models';

export interface LegacyImportSummary {
  productsUpdated: number;
  productsAdded: number;
  offersUpdated: number;
  offersAdded: number;
  galleryAdded: number;
  wishesAdded: number;
}

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly http = inject(HttpClient);
  private readonly notifications = inject(NotificationService);
  private readonly baseUrl = environment.apiBaseUrl;

  readonly products = signal<Product[]>([]);
  readonly categories = signal<string[]>([]);
  readonly offers = signal<Offer[]>([]);
  readonly addons = signal<Addon[]>([]);
  readonly gallery = signal<GalleryImage[]>([]);
  readonly wishes = signal<WishPoster[]>([]);
  readonly activeWish = signal<WishPoster | null>(null);
  readonly dashboardSummary = signal<DashboardSummary | null>(null);
  readonly isLoadingCatalog = signal<boolean>(false);
  readonly hasPendingLegacyData = signal<boolean>(this.detectLegacyData());

  private readonly addonPriceMap = computed(() => {
    const mapObj = new Map<string, number>();
    for (const addon of this.addons()) {
      mapObj.set(addon.name.toLowerCase(), addon.price);
    }
    return mapObj;
  });

  getAddonPrice(name: string): number {
    return this.addonPriceMap().get(name.toLowerCase()) ?? 0;
  }

  loadPublicCatalog(): void {
    this.isLoadingCatalog.set(true);
    const localDate = this.getLocalIsoDate();

    forkJoin({
      products: this.fetchProducts({ page: 1, pageSize: 200 }),
      categories: this.fetchCategories(),
      offers: this.fetchOffers({ page: 1, pageSize: 100, isActive: true }),
      addons: this.fetchAddons(true),
      gallery: this.fetchGallery(1, 100),
      activeWishes: this.fetchActiveWishes(localDate)
    }).subscribe({
      next: (res) => {
        this.products.set(this.mergeLegacyProductImages(res.products.items));
        this.categories.set(res.categories);
        this.offers.set(this.mergeLegacyOfferImages(res.offers.items));
        this.addons.set(res.addons);
        this.gallery.set(res.gallery.items.length > 0 ? res.gallery.items : this.readLegacyArray<GalleryImage>('sfc_gallery'));
        this.activeWish.set(res.activeWishes[0] ?? this.findLegacyActiveWish(localDate));
        this.isLoadingCatalog.set(false);
      },
      error: () => {
        // Fallback to any legacy localStorage items if backend is temporarily unreachable
        this.products.set(this.readLegacyArray<Product>('sfc_products'));
        this.offers.set(this.readLegacyArray<Offer>('sfc_offers'));
        this.gallery.set(this.readLegacyArray<GalleryImage>('sfc_gallery'));
        this.activeWish.set(this.findLegacyActiveWish(localDate));
        this.isLoadingCatalog.set(false);
      }
    });
  }

  loadAdminInventoryData(): void {
    forkJoin({
      products: this.fetchProducts({ page: 1, pageSize: 200 }),
      addons: this.fetchAddons(true),
      categories: this.fetchCategories()
    }).subscribe((res) => {
      this.products.set(this.mergeLegacyProductImages(res.products.items));
      this.addons.set(res.addons);
      this.categories.set(res.categories);
    });
  }

  loadAdminOffersData(): void {
    forkJoin({
      offers: this.fetchOffers({ page: 1, pageSize: 100 }),
      addons: this.fetchAddons(true)
    }).subscribe((res) => {
      this.offers.set(this.mergeLegacyOfferImages(res.offers.items));
      this.addons.set(res.addons);
    });
  }

  loadAdminGallery(): void {
    this.fetchGallery(1, 200).subscribe((res) => {
      this.gallery.set(res.items.length > 0 ? res.items : this.readLegacyArray<GalleryImage>('sfc_gallery'));
    });
  }

  loadAdminWishes(): void {
    this.fetchWishes(1, 200).subscribe((res) => {
      this.wishes.set(res.items.length > 0 ? res.items : this.readLegacyArray<WishPoster>('sfc_wishes'));
    });
  }

  loadDashboardSummary(): void {
    this.http
      .get<ApiResponse<DashboardSummary>>(`${this.baseUrl}/dashboard/summary`)
      .subscribe((res) => {
        if (res.success && res.data) {
          this.dashboardSummary.set(res.data);
        }
      });
  }

  importLegacyLocalStorage(): Observable<LegacyImportSummary> {
    const payload = {
      products: this.readLegacyArray<Product>('sfc_products'),
      offers: this.readLegacyArray<Offer>('sfc_offers'),
      gallery: this.readLegacyArray<GalleryImage>('sfc_gallery'),
      wishes: this.readLegacyArray<WishPoster>('sfc_wishes')
    };

    return this.http
      .post<ApiResponse<LegacyImportSummary>>(`${this.baseUrl}/migration/import-legacy`, payload)
      .pipe(
        map((r) => r.data!),
        tap(() => {
          localStorage.setItem('sfc_legacy_imported', 'true');
          this.hasPendingLegacyData.set(false);
          this.loadPublicCatalog();
          this.loadDashboardSummary();
        })
      );
  }

  fetchProducts(options: {
    page?: number;
    pageSize?: number;
    category?: string;
    search?: string;
    isAvailable?: boolean;
  } = {}): Observable<PagedResult<Product>> {
    let params = new HttpParams()
      .set('page', String(options.page ?? 1))
      .set('pageSize', String(options.pageSize ?? 200));

    if (options.category) params = params.set('category', options.category);
    if (options.search) params = params.set('search', options.search);
    if (options.isAvailable !== undefined) params = params.set('isAvailable', String(options.isAvailable));

    return this.http
      .get<ApiResponse<PagedResult<Product>>>(`${this.baseUrl}/products`, { params })
      .pipe(map((r) => r.data ?? { items: [], totalCount: 0, page: 1, pageSize: 200, totalPages: 0 }));
  }

  fetchCategories(): Observable<string[]> {
    return this.http
      .get<ApiResponse<string[]>>(`${this.baseUrl}/products/categories`)
      .pipe(map((r) => r.data ?? []));
  }

  fetchOffers(options: { page?: number; pageSize?: number; isActive?: boolean } = {}): Observable<PagedResult<Offer>> {
    let params = new HttpParams()
      .set('page', String(options.page ?? 1))
      .set('pageSize', String(options.pageSize ?? 100));

    if (options.isActive !== undefined) params = params.set('isActive', String(options.isActive));

    return this.http
      .get<ApiResponse<PagedResult<Offer>>>(`${this.baseUrl}/offers`, { params })
      .pipe(map((r) => r.data ?? { items: [], totalCount: 0, page: 1, pageSize: 100, totalPages: 0 }));
  }

  fetchAddons(activeOnly = true): Observable<Addon[]> {
    const params = new HttpParams().set('activeOnly', String(activeOnly));
    return this.http
      .get<ApiResponse<Addon[]>>(`${this.baseUrl}/addons`, { params })
      .pipe(map((r) => r.data ?? []));
  }

  fetchGallery(page = 1, pageSize = 200): Observable<PagedResult<GalleryImage>> {
    const params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    return this.http
      .get<ApiResponse<PagedResult<GalleryImage>>>(`${this.baseUrl}/gallery`, { params })
      .pipe(map((r) => r.data ?? { items: [], totalCount: 0, page, pageSize, totalPages: 0 }));
  }

  fetchWishes(page = 1, pageSize = 200): Observable<PagedResult<WishPoster>> {
    const params = new HttpParams().set('page', String(page)).set('pageSize', String(pageSize));
    return this.http
      .get<ApiResponse<PagedResult<WishPoster>>>(`${this.baseUrl}/wishes`, { params })
      .pipe(map((r) => r.data ?? { items: [], totalCount: 0, page, pageSize, totalPages: 0 }));
  }

  fetchActiveWishes(date?: string): Observable<WishPoster[]> {
    let params = new HttpParams();
    if (date) params = params.set('date', date);
    return this.http
      .get<ApiResponse<WishPoster[]>>(`${this.baseUrl}/wishes/active`, { params })
      .pipe(map((r) => r.data ?? []));
  }

  resolveOrderItemById(id: string): Observable<{ kind: 'Product' | 'Offer'; item: Product | Offer } | null> {
    return this.http
      .get<ApiResponse<{ kind: 'Product' | 'Offer'; product?: Product | null; offer?: Offer | null }>>(
        `${this.baseUrl}/catalog/items/${encodeURIComponent(id)}`
      )
      .pipe(
        map((res) => {
          const data = res.data;
          if (!data) return null;
          if (data.kind === 'Product' && data.product) {
            return { kind: 'Product' as const, item: this.mergeLegacyProductImages([data.product])[0] };
          }
          if (data.kind === 'Offer' && data.offer) {
            return { kind: 'Offer' as const, item: this.mergeLegacyOfferImages([data.offer])[0] };
          }
          return null;
        }),
        catchError(() => of(null))
      );
  }

  createProduct(payload: ProductPayload): Observable<Product> {
    return this.http.post<ApiResponse<Product>>(`${this.baseUrl}/products`, payload).pipe(
      map((r) => r.data!),
      tap((created) => this.products.update((list) => [created, ...list]))
    );
  }

  updateProduct(id: string, payload: ProductPayload): Observable<Product> {
    return this.http.put<ApiResponse<Product>>(`${this.baseUrl}/products/${encodeURIComponent(id)}`, payload).pipe(
      map((r) => r.data!),
      tap((updated) =>
        this.products.update((list) => list.map((p) => (p.id === id ? updated : p)))
      )
    );
  }

  toggleProductAvailability(id: string, isAvailable: boolean): Observable<Product> {
    return this.http
      .patch<ApiResponse<Product>>(`${this.baseUrl}/products/${encodeURIComponent(id)}/availability`, { isAvailable })
      .pipe(
        map((r) => r.data!),
        tap((updated) =>
          this.products.update((list) => list.map((p) => (p.id === id ? updated : p)))
        )
      );
  }

  deleteProduct(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/products/${encodeURIComponent(id)}`).pipe(
      tap(() => this.products.update((list) => list.filter((p) => p.id !== id)))
    );
  }

  createOffer(payload: OfferPayload): Observable<Offer> {
    return this.http.post<ApiResponse<Offer>>(`${this.baseUrl}/offers`, payload).pipe(
      map((r) => r.data!),
      tap((created) => this.offers.update((list) => [created, ...list]))
    );
  }

  updateOffer(id: string, payload: OfferPayload): Observable<Offer> {
    return this.http.put<ApiResponse<Offer>>(`${this.baseUrl}/offers/${encodeURIComponent(id)}`, payload).pipe(
      map((r) => r.data!),
      tap((updated) =>
        this.offers.update((list) => list.map((o) => (o.id === id ? updated : o)))
      )
    );
  }

  deleteOffer(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/offers/${encodeURIComponent(id)}`).pipe(
      tap(() => this.offers.update((list) => list.filter((o) => o.id !== id)))
    );
  }

  addGalleryImage(caption: string, imageBase64: string, displayOrder = 0): Observable<GalleryImage> {
    return this.http
      .post<ApiResponse<GalleryImage>>(`${this.baseUrl}/gallery`, { caption, imageBase64, displayOrder })
      .pipe(
        map((r) => r.data!),
        tap((created) => this.gallery.update((list) => [...list, created]))
      );
  }

  deleteGalleryImage(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/gallery/${encodeURIComponent(id)}`).pipe(
      tap(() => this.gallery.update((list) => list.filter((g) => g.id !== id)))
    );
  }

  createWish(payload: WishPosterPayload): Observable<WishPoster> {
    return this.http.post<ApiResponse<WishPoster>>(`${this.baseUrl}/wishes`, payload).pipe(
      map((r) => r.data!),
      tap((created) => this.wishes.update((list) => [created, ...list]))
    );
  }

  updateWish(id: string, payload: WishPosterPayload): Observable<WishPoster> {
    return this.http.put<ApiResponse<WishPoster>>(`${this.baseUrl}/wishes/${encodeURIComponent(id)}`, payload).pipe(
      map((r) => r.data!),
      tap((updated) =>
        this.wishes.update((list) => list.map((w) => (w.id === id ? updated : w)))
      )
    );
  }

  deleteWish(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/wishes/${encodeURIComponent(id)}`).pipe(
      tap(() => this.wishes.update((list) => list.filter((w) => w.id !== id)))
    );
  }

  fetchImageFromUrl(url: string): Observable<string> {
    const trimmed = url.trim();
    if (trimmed.startsWith('data:image/')) {
      return of(trimmed);
    }

    const context = new HttpContext().set(SKIP_ERROR_TOAST, true);
    return this.http
      .post<ApiResponse<{ imageBase64: string; contentType: string }>>(
        `${this.baseUrl}/media/fetch-url`,
        { url: trimmed },
        { context }
      )
      .pipe(
        switchMap((res) => {
          if (res.success && res.data?.imageBase64) {
            return this.compressDataUri(res.data.imageBase64, 1000, 0.78);
          }
          return throwError(() => new Error(res.message ?? 'Failed to fetch image'));
        }),
        catchError(() =>
          this.loadViaImageProxy(trimmed).pipe(
            catchError((err) => {
              this.notifications.error('Unable to load image from that URL. Try a direct image link or upload the file.');
              return throwError(() => err);
            })
          )
        )
      );
  }

  private loadViaImageProxy(url: string): Observable<string> {
    return new Observable<string>((subscriber) => {
      const proxiedUrl = `https://images.weserv.nl/?url=${encodeURIComponent(url)}&w=1000`;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        canvas.getContext('2d')?.drawImage(img, 0, 0);
        try {
          subscriber.next(canvas.toDataURL('image/jpeg', 0.78));
          subscriber.complete();
        } catch (err) {
          subscriber.error(err);
        }
      };
      img.onerror = (err) => subscriber.error(err);
      img.src = proxiedUrl;
    });
  }

  private compressDataUri(dataUri: string, maxWidth: number, quality: number): Observable<string> {
    return new Observable<string>((subscriber) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        if (width > maxWidth) {
          height = Math.round(height * (maxWidth / width));
          width = maxWidth;
        }
        canvas.width = width;
        canvas.height = height;
        canvas.getContext('2d')?.drawImage(img, 0, 0, width, height);
        try {
          subscriber.next(canvas.toDataURL('image/jpeg', quality));
        } catch {
          subscriber.next(dataUri);
        }
        subscriber.complete();
      };
      img.onerror = () => {
        subscriber.next(dataUri);
        subscriber.complete();
      };
      img.src = dataUri;
    });
  }

  private mergeLegacyProductImages(apiProducts: Product[]): Product[] {
    const legacy = this.readLegacyArray<Product>('sfc_products');
    if (legacy.length === 0) return apiProducts;

    const imageById = new Map<string, string>();
    for (const item of legacy) {
      if (item.id && item.imageBase64) {
        imageById.set(item.id, item.imageBase64);
      }
    }

    return apiProducts.map((p) => (!p.imageBase64 && imageById.has(p.id) ? { ...p, imageBase64: imageById.get(p.id)! } : p));
  }

  private mergeLegacyOfferImages(apiOffers: Offer[]): Offer[] {
    const legacy = this.readLegacyArray<Offer>('sfc_offers');
    if (legacy.length === 0) return apiOffers;

    const imageById = new Map<string, string>();
    for (const item of legacy) {
      if (item.id && item.imageBase64) {
        imageById.set(item.id, item.imageBase64);
      }
    }

    return apiOffers.map((o) => (!o.imageBase64 && imageById.has(o.id) ? { ...o, imageBase64: imageById.get(o.id)! } : o));
  }

  private findLegacyActiveWish(localDate: string): WishPoster | null {
    const legacyWishes = this.readLegacyArray<WishPoster>('sfc_wishes');
    return legacyWishes.find((w) => w.isActive && w.targetDate === localDate) ?? null;
  }

  private detectLegacyData(): boolean {
    if (localStorage.getItem('sfc_legacy_imported') === 'true') return false;
    const hasGallery = this.readLegacyArray<GalleryImage>('sfc_gallery').length > 0;
    const hasWishes = this.readLegacyArray<WishPoster>('sfc_wishes').length > 0;
    const hasProdImages = this.readLegacyArray<Product>('sfc_products').some((p) => Boolean(p.imageBase64));
    const hasOfferImages = this.readLegacyArray<Offer>('sfc_offers').some((o) => Boolean(o.imageBase64));
    return hasGallery || hasWishes || hasProdImages || hasOfferImages;
  }

  private readLegacyArray<T>(key: string): T[] {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as T[]) : [];
    } catch {
      return [];
    }
  }

  private getLocalIsoDate(): string {
    const today = new Date();
    const offset = today.getTimezoneOffset();
    return new Date(today.getTime() - offset * 60 * 1000).toISOString().split('T')[0];
  }
}
