import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ConfirmDialogService } from './core/services/confirm-dialog.service';
import { NotificationService } from './core/services/notification.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  protected readonly title = signal("Cocky's Fried Chicken");
  protected readonly notifications = inject(NotificationService);
  protected readonly confirmDialog = inject(ConfirmDialogService);
}
