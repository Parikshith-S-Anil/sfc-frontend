import { Injectable, signal } from '@angular/core';

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
  showCancel?: boolean;
}

interface ActiveDialogState extends ConfirmDialogOptions {
  resolve: (result: boolean) => void;
}

@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly _dialog = signal<ActiveDialogState | null>(null);
  readonly dialog = this._dialog.asReadonly();

  confirm(options: ConfirmDialogOptions): Promise<boolean> {
    return new Promise<boolean>((resolve) => {
      this._dialog.set({
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        danger: false,
        showCancel: true,
        ...options,
        resolve
      });
    });
  }

  alert(title: string, message: string): Promise<boolean> {
    return this.confirm({
      title,
      message,
      confirmText: 'OK',
      showCancel: false
    });
  }

  respond(accepted: boolean): void {
    const current = this._dialog();
    if (!current) return;
    this._dialog.set(null);
    current.resolve(accepted);
  }
}
