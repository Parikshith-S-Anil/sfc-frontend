import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LandingComponent } from './landing.component';
import { CatalogService } from '../../../core/services/catalog.service';
import { WishPoster } from '../../../core/models/catalog.models';

describe('LandingComponent wish poster auto-close', () => {
  let httpMock: HttpTestingController;
  let catalog: CatalogService;

  const wish = {
    id: 'w1',
    title: 'Onam Special',
    targetDate: '2026-12-12',
    imageBase64: '',
    isActive: true,
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z'
  } as WishPoster;

  function flushCatalogRequests(): void {
    const emptyPage = { success: true, data: { items: [], totalCount: 0, page: 1, pageSize: 100, totalPages: 0 } };
    for (const req of httpMock.match(() => true)) {
      const url = req.request.url;
      if (url.includes('/products/categories')) req.flush({ success: true, data: [] });
      else if (url.includes('/addons')) req.flush({ success: true, data: [] });
      else if (url.includes('/wishes/active')) req.flush({ success: true, data: [] });
      else if (url.includes('/products') || url.includes('/offers') || url.includes('/gallery')) req.flush(emptyPage);
      else req.flush({ success: true, data: null });
    }
  }

  function createFixtureWithWish() {
    const fixture = TestBed.createComponent(LandingComponent);
    fixture.detectChanges(); // ngOnInit fires catalog HTTP
    flushCatalogRequests();
    catalog.activeWish.set(wish);
    fixture.detectChanges(); // effect starts the auto-close timer
    return fixture;
  }

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    });
    httpMock = TestBed.inject(HttpTestingController);
    catalog = TestBed.inject(CatalogService);
  });

  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('auto-closes after 3 seconds with a fade-out and records dismissal', () => {
    const fixture = createFixtureWithWish();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.wish-modal-overlay')).toBeTruthy();

    vi.advanceTimersByTime(3000);
    fixture.detectChanges();
    expect(el.querySelector('.wish-modal-overlay')!.classList.contains('wish-fading')).toBe(true);

    vi.advanceTimersByTime(300);
    fixture.detectChanges();
    expect(el.querySelector('.wish-modal-overlay')).toBeNull();
    expect(sessionStorage.getItem('wish_dismissed_w1')).toBe('true');
    fixture.destroy();
  });

  it('manual close fades out and cancels the auto-close timer', () => {
    const fixture = createFixtureWithWish();
    const el = fixture.nativeElement as HTMLElement;

    vi.advanceTimersByTime(1000);
    (el.querySelector('.wish-close-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(el.querySelector('.wish-modal-overlay')!.classList.contains('wish-fading')).toBe(true);

    vi.advanceTimersByTime(300);
    fixture.detectChanges();
    expect(el.querySelector('.wish-modal-overlay')).toBeNull();

    expect(() => vi.advanceTimersByTime(5000)).not.toThrow();
    fixture.detectChanges();
    expect(el.querySelector('.wish-modal-overlay')).toBeNull();
    fixture.destroy();
  });

  it('never shows a wish already dismissed this session', () => {
    sessionStorage.setItem('wish_dismissed_w1', 'true');
    const fixture = createFixtureWithWish();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.wish-modal-overlay')).toBeNull();
    vi.advanceTimersByTime(5000);
    fixture.detectChanges();
    expect(el.querySelector('.wish-modal-overlay')).toBeNull();
    fixture.destroy();
  });

  it('clears pending timers when the component is destroyed', () => {
    const fixture = createFixtureWithWish();
    fixture.destroy();
    expect(() => vi.advanceTimersByTime(5000)).not.toThrow();
    expect(sessionStorage.getItem('wish_dismissed_w1')).toBeNull();
  });
});
