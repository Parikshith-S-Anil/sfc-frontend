import { Component, OnDestroy, OnInit, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CatalogService } from '../../../core/services/catalog.service';
import { CartService } from '../../../core/services/cart.service';
import { Product } from '../../../core/models/catalog.models';
import { BrandLogoComponent } from '../../../shared/components/brand-logo/brand-logo.component';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterLink, BrandLogoComponent],
  template: `
    <!-- CELEBRATION MODAL -->
    @if (activeWish(); as wish) {
      @if (!isWishDismissed(wish.id)) {
        <div class="wish-modal-overlay" [class.wish-fading]="wishClosing()">
          <div class="wish-modal-content box-glass">
            <button class="wish-close-btn" (click)="closeWish(wish.id)" aria-label="Close poster">✖</button>
            <h2 class="wish-title">{{ wish.title }}</h2>
            @if (wish.imageBase64) {
              <div class="wish-poster-wrapper">
                <img [src]="wish.imageBase64" alt="Celebration Poster">
              </div>
            }
            <button class="wish-continue-btn" (click)="closeWish(wish.id)">Continue to Menu</button>
          </div>
        </div>
      }
    }

    <!-- Top Deep Red Header -->
    <header class="sfc-header">
      <div class="header-container">
        <div class="header-left">
          <div class="logo-box" (click)="scrollToTop()" style="cursor: pointer;">
            <app-brand-logo [iconSize]="46" subtitle="SFC Kadakkal" />
          </div>
          <div class="handwritten-tag">Love at <br>First Bite</div>
        </div>
        <div class="header-right">
          <div class="auth-actions">
            @if (auth.currentUser(); as user) {
              <span class="user-pill">{{ user.displayName }}</span>
              @if (auth.isAdmin()) {
                <a routerLink="/admin/dashboard" class="auth-pill auth-pill-gold">Admin</a>
              }
              <a routerLink="/profile" class="auth-pill">Profile</a>
              <button type="button" class="auth-pill" (click)="logout()">Sign Out</button>
            } @else {
              <a routerLink="/login" class="auth-pill">Sign In</a>
              <a routerLink="/register" class="auth-pill auth-pill-gold">Register</a>
            }
          </div>
          <div class="whatsapp-btn-header" (click)="contactWhatsapp()">
             <div class="wa-icon">📞</div>
             <div>
               <small>ORDER NOW</small>
               <strong>8139822095</strong>
             </div>
          </div>
          <div class="cart-btn" (click)="viewCart()">
            <span class="cart-price">₹{{ cart.cartTotal() }}</span>
            <div class="cart-icon">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="var(--color-bg)" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              @if (cart.cartCount() > 0) {
                <div class="cart-badge">{{ cart.cartCount() }}</div>
              }
            </div>
          </div>
        </div>
      </div>
    </header>

    <!-- Scrolling Gallery Marquee -->
    @if (catalog.gallery().length > 0) {
      <div class="gallery-marquee-wrapper">
        <div class="marquee-content">
          @for (repeat of [1, 2, 3, 4, 5, 6]; track repeat) {
            @for (img of catalog.gallery(); track img.id) {
              <img [src]="img.imageBase64" [alt]="img.caption" class="marquee-img">
            }
          }
        </div>
      </div>
    }

    <!-- Main Content Layout -->
    <main class="sfc-layout">
      <!-- Sticky Sidebar -->
      <aside class="sfc-sidebar">
        <h2 class="sidebar-title">MENU</h2>
        <ul class="category-list">
          @for (cat of categories(); track cat) {
            <li [class.active]="selectedCategory() === cat" (click)="scrollToCategory(cat)">
              {{ cat | uppercase }}
            </li>
          }
        </ul>
      </aside>

      <!-- Scrollable Products Content -->
      <div class="sfc-main-content">
        @if (catalog.isLoadingCatalog() && catalog.products().length === 0) {
          <div class="loading-banner">Loading menu from SFC kitchen...</div>
        }

        <!-- Offers Banner Section -->
        @if (catalog.offers().length > 0) {
          <div class="sfc-offers-section" id="category-Offers">
            <h2 class="section-title">EXCLUSIVE DEALS</h2>
            <div class="offers-grid">
              @for (offer of catalog.offers(); track offer.id) {
                <div class="sfc-offer-card" (click)="goToOrder(offer.id)" style="cursor: pointer;">
                  <div class="offer-img">
                    @if (offer.imageBase64) {
                      <img [src]="offer.imageBase64" [alt]="offer.title">
                    }
                    <span class="offer-badge">{{ offer.discountPercentage }}% OFF</span>
                  </div>
                  <div class="offer-info">
                    <h3>{{ offer.title }}</h3>
                    <div class="offer-price">₹{{ offer.price }}</div>
                    <p>{{ offer.description }}</p>
                    @if (offer.addons && offer.addons.length > 0) {
                      <div class="addons-label">
                        <strong>Available Extras:</strong> {{ offer.addons.join(', ') }}
                      </div>
                    }
                    <div class="offer-actions">
                      <button class="btn-primary w-100">Configure & Order</button>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>
        }

        <!-- Render Products grouped by category -->
        @for (cat of productCategories(); track cat) {
          <div class="menu-category-block" [id]="'category-' + cat">
            <h2 class="category-heading">{{ cat | uppercase }}</h2>
            <div class="sfc-products-grid">
              @for (product of getProductsByCategory(cat); track product.id) {
                <div class="sfc-card" (click)="goToOrder(product.id)" style="cursor: pointer;">
                  <div class="sfc-card-img">
                    @if (product.imageBase64) {
                      <img [src]="product.imageBase64" [alt]="product.name">
                    } @else {
                      <div class="card-placeholder">COCKY'S</div>
                    }
                  </div>
                  <div class="sfc-card-content">
                    <h3 class="sfc-item-title">{{ product.name }}</h3>
                    <div class="food-type">
                      <span class="nv-icon"></span> Non veg
                    </div>
                    <div class="sfc-item-price">₹{{ product.price }}</div>
                    <p class="sfc-item-desc">{{ product.description }}</p>
                    @if (product.addons && product.addons.length > 0) {
                      <div class="addons-label">
                        <strong>Available Extras:</strong> {{ product.addons.join(', ') }}
                      </div>
                    }
                    <div class="card-actions">
                      <button class="btn-primary w-100 style-config-btn" [disabled]="!product.isAvailable">
                        {{ product.isAvailable ? 'View Details & Order' : 'Sold Out' }}
                      </button>
                    </div>
                  </div>
                </div>
              }
            </div>
          </div>
        }
      </div>
    </main>

    <!-- Footer -->
    <footer class="sfc-footer">
      <div class="footer-brand">
        <app-brand-logo [iconSize]="44" subtitle="SFC Kadakkal" [centered]="true" />
      </div>
      <p class="footer-tagline">Love at First Bite</p>
      <div class="footer-details">
        <div class="footer-detail-item">
          <span class="footer-icon">📞</span>
          <span>Call / Order: <strong>8139822095</strong></span>
        </div>
        <div class="footer-detail-item">
          <span class="footer-icon">📍</span>
          <span>Location: <strong>Kadakkal, Kerala</strong></span>
        </div>
      </div>
      <a
        class="footer-map-btn"
        href="https://maps.app.goo.gl/p919LegqTZ94YudB6"
        target="_blank"
        rel="noopener noreferrer">
        🗺️ Open Shop Location in Google Maps
      </a>
    </footer>
  `,
  styles: [`
    :host {
      display: block;
      background-color: var(--color-bg);
      min-height: 100vh;
      color: white;
    }

    .loading-banner {
      padding: 20px;
      margin-bottom: 24px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.08);
      text-align: center;
      font-weight: 700;
    }

    /* HEADER */
    .sfc-header {
      background: var(--color-bg);
      border-bottom: 1px solid var(--border-color);
      position: sticky;
      top: 0;
      z-index: 1000;
    }
    .header-container { max-width: 1200px; margin: 0 auto; min-height: 80px; display: flex; justify-content: space-between; align-items: center; padding: 10px 20px; gap: 15px; }
    @media (max-width: 768px) {
      .header-container { flex-direction: column; padding: 15px; }
      .header-left { flex-direction: column; gap: 10px; width: 100%; }
      .header-right { width: 100%; justify-content: center; flex-wrap: wrap; gap: 10px; }
      .handwritten-tag { font-size: 1.2rem; transform: none; }
    }
    .header-left {
      display: flex;
      align-items: center;
      gap: 24px;
    }
    .logo-box {
      display: flex;
      align-items: center;
      padding: 4px 0;
    }
    .handwritten-tag {
      font-family: 'Satisfy', cursive;
      font-size: 1.5rem;
      line-height: 1;
      transform: rotate(-5deg);
    }
    .header-right {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
    }
    .auth-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .auth-pill {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 7px 14px; border-radius: 999px; border: 1px solid rgba(255,255,255,.35);
      background: rgba(0,0,0,.22); color: var(--color-text); font-size: .8rem; font-weight: 800;
      text-decoration: none; cursor: pointer; transition: all var(--transition-fast);
    }
    .auth-pill:hover { border-color: var(--color-secondary); color: var(--color-secondary); }
    .auth-pill-gold { background: var(--color-secondary); border-color: var(--color-secondary); color: #000; }
    .auth-pill-gold:hover { color: #000; filter: brightness(1.06); }
    .user-pill { font-size: .85rem; font-weight: 700; color: var(--color-text-muted); padding: 0 4px; }

    /* WHATSAPP BUTTON HEADER */
    .whatsapp-btn-header {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #25D366;
      color: white;
      padding: 8px 16px;
      border-radius: 999px;
      cursor: pointer;
      box-shadow: 0 4px 10px rgba(0,0,0,0.2);
    }
    .whatsapp-btn-header .wa-icon { font-size: 1.5rem; }
    .whatsapp-btn-header div { display: flex; flex-direction: column; line-height: 1.2; }
    .whatsapp-btn-header small { font-size: 0.65rem; font-weight: 800; }
    .whatsapp-btn-header strong { font-size: 1.1rem; }

    .cart-btn {
      display: flex;
      align-items: center;
      gap: 15px;
      cursor: pointer;
      background: rgba(0,0,0,0.2);
      padding: 6px 12px;
      border-radius: 999px;
    }
    .cart-price { font-weight: 800; font-size: 1.1rem; }
    .cart-icon {
      background: white;
      width: 45px;
      height: 45px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      position: relative;
    }
    .cart-badge {
      position: absolute;
      top: -5px;
      right: -5px;
      background: var(--color-secondary);
      color: black;
      font-size: 0.75rem;
      font-weight: 900;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 2px solid var(--color-bg);
    }

    /* GALLERY MARQUEE */
    .gallery-marquee-wrapper {
      /* One variable tunes the scroll speed: higher = slower. Was 40s hardcoded. */
      --marquee-duration: 80s;
      width: 100%;
      overflow: hidden;
      background: var(--color-bg);
      padding: 20px 0;
      border-bottom: 2px solid var(--border-color);
      display: flex;
      position: relative;
    }
    .marquee-content {
      display: flex;
      gap: 20px;
      animation: scroll-left var(--marquee-duration, 80s) linear infinite;
      width: max-content;
    }
    .gallery-marquee-wrapper:hover .marquee-content {
      animation-play-state: paused;
    }
    @keyframes scroll-left {
      0% { transform: translateX(0); }
      100% { transform: translateX(-50%); }
    }
    .marquee-img {
      width: 300px;
      height: 424px;
      object-fit: cover;
      border-radius: 12px;
      box-shadow: 0 10px 20px rgba(0,0,0,0.3);
      flex-shrink: 0;
    }
    @media (max-width: 768px) {
      .marquee-img { width: 200px; height: 283px; }
      .gallery-marquee-wrapper { padding: 10px 0; }
    }

    /* LAYOUT */
    .sfc-layout {
      max-width: 1200px;
      margin: 40px auto;
      display: flex;
      gap: 40px;
      padding: 0 20px;
      align-items: flex-start;
      flex-wrap: wrap;
    }

    /* SIDEBAR */
    .sfc-sidebar {
      width: 200px;
      position: sticky;
      top: 120px;
    }
    .sidebar-title {
      font-size: 2rem;
      font-weight: 900;
      margin-bottom: 20px;
      color: var(--color-secondary);
    }
    .category-list { list-style: none; padding: 0; }
    .category-list li {
      padding: 15px 0;
      font-weight: 800;
      color: var(--color-text-muted);
      cursor: pointer;
      font-size: 1.1rem;
      transition: color 0.2s;
    }
    .category-list li:hover, .category-list li.active {
      color: white;
      text-shadow: 0 0 10px rgba(255,255,255,0.5);
    }

    @media (max-width: 768px) {
      .sfc-layout { flex-direction: column; gap: 0; margin-top: 10px; }
      .sfc-sidebar {
        width: 100vw;
        position: sticky;
        top: 165px;
        background: #90040D;
        z-index: 990;
        padding: 10px 20px;
        border-bottom: 2px solid rgba(255,255,255,0.2);
        margin: 0 -20px 0;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
      }
      .sidebar-title { display: none; }
      .category-list { display: flex; gap: 20px; overflow-x: auto; padding-bottom: 5px; scrollbar-width: none; }
      .category-list::-webkit-scrollbar { display: none; }
      .category-list li {
        padding: 5px 0; flex-shrink: 0; white-space: nowrap; font-size: 1.05rem;
        border-bottom: 3px solid transparent; font-weight: 900; color: #fff;
      }
      .category-list li.active { border-color: var(--color-secondary); color: var(--color-secondary); }
      .sfc-main-content { min-width: 100%; width: 100%; padding-top: 15px; }
    }

    /* MAIN CONTENT */
    .sfc-main-content { flex: 1; padding-bottom: 100px; min-width: 300px; }
    .section-title, .category-heading {
      font-size: 2.5rem;
      font-style: italic;
      font-weight: 900;
      text-transform: uppercase;
      margin-bottom: 30px;
      color: var(--color-secondary);
    }

    /* WISH MODAL */
    .wish-modal-overlay {
      position: fixed; top: 0; left: 0; width: 100%; height: 100%;
      background: rgba(0,0,0,0.85); z-index: 9999; display: flex; align-items: center; justify-content: center; padding: 16px;
      transition: opacity 0.3s ease;
    }
    .wish-modal-overlay.wish-fading { opacity: 0; pointer-events: none; }
    .wish-modal-content {
      background: var(--color-bg); border: 2px solid var(--color-secondary); border-radius: 20px; padding: 18px 20px;
      max-width: 400px; max-height: 88vh; width: 100%; display: flex; flex-direction: column; overflow: hidden;
      text-align: center; position: relative; animation: popIn 0.45s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    @keyframes popIn { 0% { transform: scale(0.8); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
    .wish-close-btn { position: absolute; top: 12px; right: 12px; background: rgba(255,255,255,0.2); border: none; color: white; width: 32px; height: 32px; border-radius: 50%; cursor: pointer; font-weight: 900; z-index: 2; }
    .wish-close-btn:hover { background: var(--color-secondary); color: black; }
    .wish-title { font-size: 1.5rem; font-weight: 900; color: var(--color-secondary); margin-bottom: 12px; padding-right: 30px; font-style: italic; flex-shrink: 0; }
    .wish-poster-wrapper {
      flex: 1 1 auto; min-height: 0; width: 100%; border-radius: 12px; overflow: hidden; margin-bottom: 14px;
      border: 2px solid rgba(255,255,255,0.12); background: rgba(0,0,0,0.22);
      display: flex; align-items: center; justify-content: center;
    }
    .wish-poster-wrapper img { max-width: 100%; max-height: 50vh; width: auto; height: auto; object-fit: contain; display: block; }
    .wish-continue-btn { background: white; color: var(--color-bg); font-size: 1rem; font-weight: 900; padding: 12px 24px; border-radius: 12px; border: none; cursor: pointer; width: 100%; flex-shrink: 0; }
    .wish-continue-btn:hover { background: #eee; }

    /* OFFERS */
    .offers-grid { display: flex; gap: 20px; margin-bottom: 60px; overflow-x: auto; padding-bottom: 20px; }
    .sfc-offer-card {
      min-width: 320px; background: var(--color-surface); border: 1px solid var(--border-color);
      border-radius: 12px; box-shadow: 0 8px 24px rgba(0,0,0,0.2); overflow: hidden; display: flex; flex-direction: column;
    }
    .offer-img { height: 180px; background: rgba(0,0,0,0.2); position: relative; }
    .offer-img img { width: 100%; height: 100%; object-fit: cover; }
    .offer-badge {
      position: absolute; top: 0; right: 20px; background: var(--color-secondary); color: var(--color-bg);
      padding: 10px 15px 15px; font-weight: 900; font-size: 1.2rem; clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 85%, 0 100%);
    }
    .offer-info { padding: 20px; flex: 1; display: flex; flex-direction: column; }
    .offer-info h3 { font-size: 1.5rem; font-weight: 900; margin-bottom: 5px; }
    .offer-price { font-size: 1.6rem; font-weight: 900; color: var(--color-secondary); margin-bottom: 10px; }
    .offer-actions { margin-top: auto; padding-top: 20px; }

    /* PRODUCTS GRID */
    .menu-category-block { margin-bottom: 60px; }
    .sfc-products-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 25px; }
    @media (min-width: 1200px) { .sfc-products-grid { grid-template-columns: repeat(3, 1fr); } }
    .sfc-card {
      background: rgba(255, 255, 255, 0.05); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px);
      border-radius: 16px; overflow: hidden; display: flex; flex-direction: column; height: 100%;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2); border: 1px solid rgba(255, 255, 255, 0.1);
    }
    .sfc-card:hover { transform: translateY(-5px); border-color: rgba(255, 255, 255, 0.3); box-shadow: 0 15px 35px rgba(0, 0, 0, 0.4); }
    .sfc-card-img { height: 200px; background: rgba(0, 0, 0, 0.2); display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
    .sfc-card-img img { width: 100%; height: 100%; object-fit: cover; transition: 0.5s; }
    .sfc-card:hover .sfc-card-img img { transform: scale(1.08); }
    .sfc-card-content { padding: 18px; flex: 1; display: flex; flex-direction: column; }
    .sfc-item-title { font-size: 1.25rem; font-weight: 850; margin-bottom: 6px; color: white; line-height: 1.2; }
    .food-type { display: flex; align-items: center; gap: 6px; font-size: 0.75rem; color: var(--color-text-muted); font-weight: 600; text-transform: uppercase; margin-bottom: 12px; }
    .nv-icon { width: 12px; height: 12px; border: 1px solid white; display: flex; align-items: center; justify-content: center; position: relative; }
    .nv-icon::after { content: ''; width: 6px; height: 6px; background: white; border-radius: 50%; }
    .sfc-item-price { font-size: 1.5rem; font-weight: 900; margin-bottom: 10px; color: var(--color-secondary); }
    .sfc-item-desc { font-size: 0.9rem; color: var(--color-text-muted); margin-bottom: 10px; line-height: 1.5; flex: 1; }
    .addons-label { background: rgba(0,0,0,0.2); border-radius: 6px; padding: 6px 12px; margin-bottom: 20px; font-size: 0.8rem; color: #ffcccc; border-left: 2px solid var(--color-secondary); }
    .card-actions { display: grid; grid-template-columns: 1fr; gap: 10px; }
    .btn-primary { background: white; color: var(--color-bg); border: none; padding: 12px; border-radius: 999px; font-weight: 800; cursor: pointer; }
    .w-100 { width: 100%; }
    .sfc-footer {
      background: #4A0004;
      color: white;
      padding: 44px 20px;
      text-align: center;
      border-top: 2px solid var(--border-color);
    }
    .footer-brand {
      margin-bottom: 10px;
    }
    .footer-tagline {
      color: var(--color-text-muted);
      font-size: 1rem;
      margin-bottom: 18px;
    }
    .footer-details {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 18px;
      margin-bottom: 20px;
      font-size: 0.95rem;
    }
    .footer-detail-item {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: rgba(255, 255, 255, 0.06);
      padding: 8px 16px;
      border-radius: 999px;
      border: 1px solid rgba(255, 255, 255, 0.12);
    }
    .footer-map-btn {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      background: var(--color-secondary);
      color: #000;
      font-weight: 900;
      font-size: 0.9rem;
      padding: 11px 22px;
      border-radius: 999px;
      text-decoration: none;
      transition: transform 0.2s, filter 0.2s;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.3);
    }
    .footer-map-btn:hover {
      transform: translateY(-2px);
      filter: brightness(1.06);
    }
  `]
})
export class LandingComponent implements OnInit, OnDestroy {
  readonly auth = inject(AuthService);
  readonly catalog = inject(CatalogService);
  readonly cart = inject(CartService);
  private readonly router = inject(Router);

  private readonly _activeCategory = signal<string>('');
  private readonly _dismissedWishId = signal<string | null>(null);
  readonly wishClosing = signal(false);
  private wishAutoCloseTimer: ReturnType<typeof setTimeout> | null = null;
  private wishFadeTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const wish = this.catalog.activeWish();
      if (wish && !this.isWishDismissed(wish.id) && !this.wishClosing()) {
        this.startWishAutoClose(wish.id);
      }
    });
  }

  readonly productCategories = computed(() => {
    const uniqueCats = new Set<string>();
    for (const p of this.catalog.products()) {
      uniqueCats.add(p.category || 'Others');
    }
    return Array.from(uniqueCats);
  });

  readonly categories = computed(() => {
    const cats = this.productCategories();
    return this.catalog.offers().length > 0 ? ['Offers', ...cats] : cats;
  });

  readonly selectedCategory = computed(() => this._activeCategory() || this.categories()[0] || '');
  readonly activeWish = computed(() => this.catalog.activeWish());

  ngOnInit(): void {
    this.catalog.loadPublicCatalog();
  }

  isWishDismissed(wishId: string): boolean {
    return this._dismissedWishId() === wishId || Boolean(sessionStorage.getItem('wish_dismissed_' + wishId));
  }

  dismissWish(wishId: string): void {
    this._dismissedWishId.set(wishId);
    sessionStorage.setItem('wish_dismissed_' + wishId, 'true');
  }

  startWishAutoClose(wishId: string): void {
    if (this.wishClosing() || this.isWishDismissed(wishId) || this.wishAutoCloseTimer !== null) return;
    this.wishAutoCloseTimer = setTimeout(() => {
      this.wishAutoCloseTimer = null;
      this.closeWish(wishId);
    }, 3000);
  }

  closeWish(wishId: string): void {
    if (this.wishClosing() || this.isWishDismissed(wishId)) return;
    this.clearWishTimers();
    this.wishClosing.set(true);
    this.wishFadeTimer = setTimeout(() => {
      this.wishFadeTimer = null;
      this.dismissWish(wishId);
      this.wishClosing.set(false);
    }, 300);
  }

  private clearWishTimers(): void {
    if (this.wishAutoCloseTimer !== null) {
      clearTimeout(this.wishAutoCloseTimer);
      this.wishAutoCloseTimer = null;
    }
    if (this.wishFadeTimer !== null) {
      clearTimeout(this.wishFadeTimer);
      this.wishFadeTimer = null;
    }
  }

  ngOnDestroy(): void {
    this.clearWishTimers();
  }

  goToOrder(id: string): void {
    this.router.navigate(['/order', id]);
  }

  getProductsByCategory(cat: string): Product[] {
    return this.catalog.products().filter((p) => (p.category || 'Others') === cat);
  }

  scrollToCategory(cat: string): void {
    this._activeCategory.set(cat);
    const element = document.getElementById('category-' + cat);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 280;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  }

  scrollToTop(): void {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  contactWhatsapp(): void {
    const text = "Hello Cocky's Fried Chicken Kadakkal! I would like to place an order from your menu.";
    window.open(`https://wa.me/918139822095?text=${encodeURIComponent(text)}`, '_blank');
  }

  viewCart(): void {
    this.router.navigate(['/cart']);
  }

  logout(): void {
    this.auth.logout('/login');
  }
}
