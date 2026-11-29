import { Component, input } from '@angular/core';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  template: `
    <div class="brand-lockup" [class.compact]="compact()" [class.centered]="centered()">
      <svg
        class="hen-icon"
        [style.width.px]="iconSize()"
        [style.height.px]="iconSize()"
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true">
        <!-- Gold badge circle -->
        <circle cx="32" cy="34" r="26" fill="#ffc107" fill-opacity="0.16" stroke="#ffc107" stroke-width="2.5" />
        <!-- Red comb -->
        <path d="M27 16c0-3 2.5-5 5-4.5 1-2.5 4.5-2.5 5.5 0 2.5-.5 4.5 1.5 4 4" fill="#ff3b30" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" />
        <!-- Hen head & plump body -->
        <path
          d="M21 37c0-9 5-16 11-16 5 0 8 4 8 9 0 2 .5 3 2.5 3.5 3.5.8 6.5 3.5 6.5 7.5 0 6.5-6 11-15 11-8 0-13-5.5-13-15z"
          fill="#ffffff" />
        <!-- Tail feathers -->
        <path d="M45 34c4-4 8-3 8 0-2 2-3 4-3 6 3-1 5 1 4 3-3 2-6 2-9 1" fill="#ffc107" stroke="#90040D" stroke-width="1.5" stroke-linejoin="round" />
        <!-- Wing -->
        <path d="M27 36c4-2 10 0 11 5-4 3-9 2-11-5z" fill="#ffc107" />
        <!-- Beak -->
        <path d="M21 28l-6 2.5 6 2.5z" fill="#ffc107" stroke="#90040D" stroke-width="1.2" stroke-linejoin="round" />
        <!-- Eye -->
        <circle cx="26.5" cy="27" r="2" fill="#90040D" />
        <!-- Wattle -->
        <circle cx="22.5" cy="33" r="2.2" fill="#ff3b30" />
      </svg>

      <div class="brand-text">
        <span class="brand-name">COCKY'S FRIED CHICKEN</span>
        @if (subtitle()) {
          <span class="brand-sub">{{ subtitle() }}</span>
        }
      </div>
    </div>
  `,
  styles: [`
    .brand-lockup {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      text-align: left;
    }
    .brand-lockup.centered {
      justify-content: center;
    }
    .hen-icon {
      flex-shrink: 0;
      filter: drop-shadow(0 3px 8px rgba(0, 0, 0, 0.3));
    }
    .brand-text {
      display: flex;
      flex-direction: column;
      line-height: 1.08;
    }
    .brand-name {
      font-size: 1.45rem;
      font-style: italic;
      font-weight: 900;
      letter-spacing: -0.5px;
      color: #ffffff;
    }
    .compact .brand-name {
      font-size: 1.05rem;
    }
    .brand-sub {
      font-size: 0.72rem;
      text-transform: uppercase;
      letter-spacing: 2.5px;
      color: var(--color-secondary);
      font-weight: 800;
      margin-top: 3px;
    }
    @media (max-width: 768px) {
      .brand-name {
        font-size: 1.15rem;
      }
    }
  `]
})
export class BrandLogoComponent {
  readonly iconSize = input<number>(48);
  readonly subtitle = input<string>('SFC Kadakkal');
  readonly compact = input<boolean>(false);
  readonly centered = input<boolean>(false);
}
