import { CommonModule } from '@angular/common';
import { Component, ElementRef, HostListener, computed, inject, model, signal } from '@angular/core';

interface CalendarDayCell {
  iso: string;
  day: number;
  inCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
}

@Component({
  selector: 'app-futuristic-date-picker',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="fdp-wrapper" [class.fdp-open]="isOpen()">
      <button
        type="button"
        class="fdp-trigger"
        (click)="toggleOpen()"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="dialog">
        <span class="fdp-corner fdp-tl"></span>
        <span class="fdp-corner fdp-br"></span>

        <div class="fdp-icon-box">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="3" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <circle cx="12" cy="15.5" r="1.5" fill="currentColor" />
          </svg>
        </div>

        <div class="fdp-readout">
          <span class="fdp-meta-label">
            <span class="fdp-pulse-dot" [class.locked]="!!value()"></span>
            {{ value() ? 'TARGET DATE LOCKED' : 'SELECT TARGET DATE' }}
          </span>
          <span class="fdp-display-value">
            @if (selectedDisplay(); as disp) {
              {{ disp.formatted }}
            } @else {
              <span class="fdp-placeholder">Choose celebration date...</span>
            }
          </span>
        </div>

        @if (selectedDisplay(); as disp) {
          <span class="fdp-weekday-chip">{{ disp.weekday }}</span>
        }

        <span class="fdp-chevron" [class.rotated]="isOpen()">▾</span>
      </button>

      @if (isOpen()) {
        <div class="fdp-popover" role="dialog" aria-label="Futuristic Date Selector">
          <div class="fdp-scanline"></div>

          <!-- Quick Presets -->
          <div class="fdp-presets">
            <button type="button" class="fdp-preset-btn" (click)="selectOffsetDays(0)">Today</button>
            <button type="button" class="fdp-preset-btn" (click)="selectOffsetDays(1)">Tomorrow</button>
            <button type="button" class="fdp-preset-btn" (click)="selectOffsetDays(7)">+7 Days</button>
            <button type="button" class="fdp-preset-btn" (click)="selectOffsetMonths(1)">+1 Month</button>
          </div>

          <!-- Month / Year Header -->
          <div class="fdp-header">
            <button type="button" class="fdp-nav-btn" (click)="shiftMonth(-1)" title="Previous Month">‹</button>

            <button type="button" class="fdp-month-toggle" (click)="toggleViewMode()">
              <span class="fdp-month-label">{{ viewMonthName() }}</span>
              <span class="fdp-year-pill">{{ viewYear() }}</span>
            </button>

            <button type="button" class="fdp-nav-btn" (click)="shiftMonth(1)" title="Next Month">›</button>
          </div>

          @if (viewMode() === 'months') {
            <div class="fdp-year-bar">
              <button type="button" class="fdp-nav-btn mini" (click)="shiftYear(-1)">«</button>
              <span class="fdp-year-heading">{{ viewYear() }}</span>
              <button type="button" class="fdp-nav-btn mini" (click)="shiftYear(1)">»</button>
            </div>
            <div class="fdp-months-grid">
              @for (m of monthNames; track m; let idx = $index) {
                <button
                  type="button"
                  class="fdp-month-cell"
                  [class.active]="idx === viewMonth()"
                  (click)="pickMonth(idx)">
                  {{ m.slice(0, 3) | uppercase }}
                </button>
              }
            </div>
          } @else {
            <!-- Weekday Headers -->
            <div class="fdp-weekdays">
              @for (wd of weekdayLabels; track wd) {
                <span>{{ wd }}</span>
              }
            </div>

            <!-- Day Matrix -->
            <div class="fdp-days-grid">
              @for (cell of calendarCells(); track cell.iso) {
                <button
                  type="button"
                  class="fdp-day-cell"
                  [class.outside]="!cell.inCurrentMonth"
                  [class.today]="cell.isToday"
                  [class.selected]="cell.isSelected"
                  (click)="selectDate(cell.iso)">
                  <span class="fdp-day-num">{{ cell.day }}</span>
                  @if (cell.isToday) {
                    <span class="fdp-today-dot"></span>
                  }
                </button>
              }
            </div>
          }

          <!-- HUD Footer -->
          <div class="fdp-footer">
            <div class="fdp-iso-chip">
              <span class="fdp-iso-tag">ISO</span>
              <code>{{ value() || '---- -- --' }}</code>
              @if (relativeCountdown(); as rel) {
                <span class="fdp-delta">{{ rel }}</span>
              }
            </div>
            <div class="fdp-footer-actions">
              @if (value()) {
                <button type="button" class="fdp-clear-btn" (click)="clearDate()">Clear</button>
              }
              <button type="button" class="fdp-done-btn" (click)="isOpen.set(false)">Done</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      position: relative;
    }
    .fdp-wrapper {
      position: relative;
      width: 100%;
    }
    .fdp-trigger {
      position: relative;
      width: 100%;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 14px;
      background: linear-gradient(135deg, rgba(16, 8, 12, 0.72), rgba(74, 0, 4, 0.55));
      border: 1px solid rgba(255, 193, 7, 0.35);
      border-radius: 12px;
      color: #fff;
      cursor: pointer;
      text-align: left;
      transition: all 0.25s ease;
      box-shadow: inset 0 0 18px rgba(255, 193, 7, 0.06), 0 4px 16px rgba(0, 0, 0, 0.25);
    }
    .fdp-trigger:hover,
    .fdp-open .fdp-trigger {
      border-color: var(--color-secondary);
      box-shadow: 0 0 22px rgba(255, 193, 7, 0.26), inset 0 0 20px rgba(255, 193, 7, 0.12);
    }
    .fdp-corner {
      position: absolute;
      width: 8px;
      height: 8px;
      border-color: var(--color-secondary);
      border-style: solid;
      pointer-events: none;
    }
    .fdp-tl { top: -1px; left: -1px; border-width: 2px 0 0 2px; border-radius: 4px 0 0 0; }
    .fdp-br { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; border-radius: 0 0 4px 0; }

    .fdp-icon-box {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(255, 193, 7, 0.14);
      border: 1px solid rgba(255, 193, 7, 0.3);
      color: var(--color-secondary);
      flex-shrink: 0;
    }
    .fdp-readout {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .fdp-meta-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.65rem;
      font-weight: 800;
      letter-spacing: 1.5px;
      color: rgba(255, 224, 130, 0.85);
    }
    .fdp-pulse-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: rgba(255, 255, 255, 0.4);
    }
    .fdp-pulse-dot.locked {
      background: #00e676;
      box-shadow: 0 0 8px #00e676;
    }
    .fdp-display-value {
      font-size: 1rem;
      font-weight: 800;
      letter-spacing: 0.4px;
      margin-top: 2px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .fdp-placeholder {
      color: rgba(255, 255, 255, 0.5);
      font-weight: 600;
    }
    .fdp-weekday-chip {
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(255, 193, 7, 0.16);
      border: 1px solid rgba(255, 193, 7, 0.35);
      color: var(--color-secondary);
      font-size: 0.72rem;
      font-weight: 900;
      letter-spacing: 1px;
    }
    .fdp-chevron {
      font-size: 0.9rem;
      color: var(--color-secondary);
      transition: transform 0.2s ease;
    }
    .fdp-chevron.rotated {
      transform: rotate(180deg);
    }

    /* POPOVER */
    .fdp-popover {
      position: absolute;
      top: calc(100% + 10px);
      right: 0;
      width: 340px;
      max-width: 92vw;
      z-index: 1200;
      padding: 16px;
      border-radius: 18px;
      background: linear-gradient(160deg, rgba(28, 7, 13, 0.97), rgba(66, 6, 14, 0.97));
      backdrop-filter: blur(22px);
      -webkit-backdrop-filter: blur(22px);
      border: 1px solid rgba(255, 193, 7, 0.48);
      box-shadow: 0 24px 55px rgba(0, 0, 0, 0.65), 0 0 28px rgba(255, 193, 7, 0.18);
      animation: fdpPop 0.18s cubic-bezier(0.175, 0.885, 0.32, 1.275);
      overflow: hidden;
    }
    @keyframes fdpPop {
      from { opacity: 0; transform: translateY(-6px) scale(0.97); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .fdp-scanline {
      position: absolute;
      inset: 0 0 auto 0;
      height: 2px;
      background: linear-gradient(90deg, transparent, var(--color-secondary), #00e5ff, transparent);
      opacity: 0.85;
    }

    .fdp-presets {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 6px;
      margin-bottom: 14px;
    }
    .fdp-preset-btn {
      padding: 6px 4px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      background: rgba(255, 255, 255, 0.06);
      color: #ffe6e6;
      font-size: 0.72rem;
      font-weight: 800;
      cursor: pointer;
      transition: all 0.2s;
    }
    .fdp-preset-btn:hover {
      border-color: var(--color-secondary);
      background: rgba(255, 193, 7, 0.18);
      color: var(--color-secondary);
    }

    .fdp-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .fdp-nav-btn {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(255, 255, 255, 0.06);
      color: #fff;
      font-size: 1.2rem;
      font-weight: 900;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: 0.2s;
    }
    .fdp-nav-btn:hover {
      border-color: var(--color-secondary);
      color: var(--color-secondary);
      background: rgba(255, 193, 7, 0.14);
    }
    .fdp-nav-btn.mini {
      width: 28px;
      height: 28px;
      font-size: 0.95rem;
    }
    .fdp-month-toggle {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: 10px;
      border: 1px solid rgba(255, 193, 7, 0.28);
      background: rgba(255, 193, 7, 0.08);
      color: #fff;
      cursor: pointer;
      font-weight: 900;
      letter-spacing: 0.8px;
    }
    .fdp-month-label {
      font-size: 0.95rem;
      text-transform: uppercase;
    }
    .fdp-year-pill {
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--color-secondary);
      color: #000;
      font-size: 0.78rem;
      font-weight: 900;
    }

    .fdp-year-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
      padding: 4px 8px;
      border-radius: 8px;
      background: rgba(255, 255, 255, 0.05);
    }
    .fdp-year-heading {
      font-weight: 900;
      color: var(--color-secondary);
      letter-spacing: 1px;
    }
    .fdp-months-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 12px;
    }
    .fdp-month-cell {
      padding: 10px 6px;
      border-radius: 10px;
      border: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.05);
      color: #fff;
      font-weight: 800;
      font-size: 0.82rem;
      cursor: pointer;
      transition: 0.2s;
    }
    .fdp-month-cell:hover,
    .fdp-month-cell.active {
      border-color: var(--color-secondary);
      background: var(--color-secondary);
      color: #000;
    }

    .fdp-weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 4px;
      text-align: center;
      margin-bottom: 6px;
    }
    .fdp-weekdays span {
      font-size: 0.68rem;
      font-weight: 800;
      letter-spacing: 1px;
      color: rgba(255, 204, 204, 0.72);
    }

    .fdp-days-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 4px;
      margin-bottom: 14px;
    }
    .fdp-day-cell {
      position: relative;
      height: 36px;
      border-radius: 9px;
      border: 1px solid rgba(255, 255, 255, 0.06);
      background: rgba(255, 255, 255, 0.04);
      color: #fff;
      font-weight: 700;
      font-size: 0.86rem;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.15s ease;
    }
    .fdp-day-cell:hover {
      border-color: var(--color-secondary);
      background: rgba(255, 193, 7, 0.2);
      transform: translateY(-1px);
    }
    .fdp-day-cell.outside {
      opacity: 0.34;
    }
    .fdp-day-cell.today {
      border-color: #00e676;
      box-shadow: inset 0 0 10px rgba(0, 230, 118, 0.25);
    }
    .fdp-today-dot {
      position: absolute;
      bottom: 3px;
      width: 4px;
      height: 4px;
      border-radius: 50%;
      background: #00e676;
    }
    .fdp-day-cell.selected {
      background: var(--color-secondary);
      border-color: #fff;
      color: #000;
      font-weight: 900;
      box-shadow: 0 0 16px rgba(255, 193, 7, 0.6);
    }
    .fdp-day-cell.selected .fdp-today-dot {
      background: #000;
    }

    .fdp-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding-top: 10px;
      border-top: 1px dashed rgba(255, 255, 255, 0.18);
    }
    .fdp-iso-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.75rem;
      color: #ffe6e6;
    }
    .fdp-iso-tag {
      padding: 2px 5px;
      border-radius: 4px;
      background: rgba(0, 229, 255, 0.16);
      color: #00e5ff;
      font-weight: 900;
      font-size: 0.65rem;
    }
    .fdp-delta {
      color: #00e676;
      font-weight: 800;
      font-size: 0.7rem;
    }
    .fdp-footer-actions {
      display: flex;
      gap: 6px;
    }
    .fdp-clear-btn {
      padding: 5px 10px;
      border-radius: 8px;
      border: 1px solid rgba(255, 255, 255, 0.2);
      background: transparent;
      color: #ffcccc;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
    }
    .fdp-done-btn {
      padding: 5px 12px;
      border-radius: 8px;
      border: none;
      background: var(--color-secondary);
      color: #000;
      font-size: 0.75rem;
      font-weight: 900;
      cursor: pointer;
    }
  `]
})
export class FuturisticDatePickerComponent {
  private readonly host = inject(ElementRef<HTMLElement>);

  readonly value = model<string>('');
  readonly isOpen = signal(false);
  readonly viewMode = signal<'days' | 'months'>('days');

  private readonly now = new Date();
  readonly viewYear = signal(this.now.getFullYear());
  readonly viewMonth = signal(this.now.getMonth());

  readonly weekdayLabels = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  readonly monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  readonly viewMonthName = computed(() => this.monthNames[this.viewMonth()]);

  readonly selectedDisplay = computed(() => {
    const iso = this.value();
    const parsed = this.parseIsoDate(iso);
    if (!parsed) return null;
    const monthShort = this.monthNames[parsed.getMonth()].slice(0, 3).toUpperCase();
    const day = String(parsed.getDate()).padStart(2, '0');
    const year = parsed.getFullYear();
    const weekday = this.weekdayLabels[parsed.getDay()];
    return { formatted: `${day} ${monthShort} ${year}`, weekday };
  });

  readonly relativeCountdown = computed(() => {
    const parsed = this.parseIsoDate(this.value());
    if (!parsed) return '';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diffDays = Math.round((parsed.getTime() - today.getTime()) / 86_400_000);
    if (diffDays === 0) return 'TODAY';
    if (diffDays === 1) return 'TOMORROW';
    if (diffDays > 1) return `IN ${diffDays}D`;
    return `${Math.abs(diffDays)}D AGO`;
  });

  readonly calendarCells = computed<CalendarDayCell[]>(() => {
    const year = this.viewYear();
    const month = this.viewMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = firstDay.getDay();
    const gridStart = new Date(year, month, 1 - startOffset);

    const todayIso = this.toIsoDate(new Date());
    const selectedIso = this.value();

    const cells: CalendarDayCell[] = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      const iso = this.toIsoDate(d);
      cells.push({
        iso,
        day: d.getDate(),
        inCurrentMonth: d.getMonth() === month,
        isToday: iso === todayIso,
        isSelected: iso === selectedIso
      });
    }
    return cells;
  });

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (this.isOpen() && !this.host.nativeElement.contains(event.target as Node)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.isOpen.set(false);
  }

  toggleOpen(): void {
    const next = !this.isOpen();
    if (next) {
      const parsed = this.parseIsoDate(this.value()) ?? new Date();
      this.viewYear.set(parsed.getFullYear());
      this.viewMonth.set(parsed.getMonth());
      this.viewMode.set('days');
    }
    this.isOpen.set(next);
  }

  toggleViewMode(): void {
    this.viewMode.update((m) => (m === 'days' ? 'months' : 'days'));
  }

  shiftMonth(delta: number): void {
    const next = new Date(this.viewYear(), this.viewMonth() + delta, 1);
    this.viewYear.set(next.getFullYear());
    this.viewMonth.set(next.getMonth());
  }

  shiftYear(delta: number): void {
    this.viewYear.update((y) => y + delta);
  }

  pickMonth(monthIdx: number): void {
    this.viewMonth.set(monthIdx);
    this.viewMode.set('days');
  }

  selectDate(iso: string): void {
    this.value.set(iso);
    this.isOpen.set(false);
  }

  selectOffsetDays(days: number): void {
    const d = new Date();
    d.setDate(d.getDate() + days);
    this.value.set(this.toIsoDate(d));
    this.viewYear.set(d.getFullYear());
    this.viewMonth.set(d.getMonth());
    this.isOpen.set(false);
  }

  selectOffsetMonths(months: number): void {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    this.value.set(this.toIsoDate(d));
    this.viewYear.set(d.getFullYear());
    this.viewMonth.set(d.getMonth());
    this.isOpen.set(false);
  }

  clearDate(): void {
    this.value.set('');
  }

  private toIsoDate(date: Date): string {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  private parseIsoDate(iso: string): Date | null {
    if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return Number.isNaN(dt.getTime()) ? null : dt;
  }
}
