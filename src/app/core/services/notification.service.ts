import { Injectable, signal } from '@angular/core';

export type NotificationType = 'success' | 'error' | 'warning' | 'info';

export interface NotificationState {
  id: number;
  type: NotificationType;
  message: string;
  title?: string;
}

@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly _notification = signal<NotificationState | null>(null);
  private dismissTimer: ReturnType<typeof setTimeout> | null = null;
  private nextId = 1;

  readonly notification = this._notification.asReadonly();

  showSuccess(message: string, title = 'Operación exitosa', autoDismissMs = 5000): void {
    this.show('success', message, title, autoDismissMs);
  }

  showError(message: string, title = 'Error en la operación', autoDismissMs = 0): void {
    this.show('error', message, title, autoDismissMs);
  }

  show(
    type: NotificationType,
    message: string,
    title?: string,
    autoDismissMs = 5000
  ): void {
    this.clearTimer();
    const id = this.nextId++;
    this._notification.set({ id, type, message, title });

    if (autoDismissMs > 0) {
      this.dismissTimer = setTimeout(() => {
        if (this._notification()?.id === id) {
          this._notification.set(null);
        }
      }, autoDismissMs);
    }
  }

  clear(): void {
    this.clearTimer();
    this._notification.set(null);
  }

  private clearTimer(): void {
    if (this.dismissTimer !== null) {
      clearTimeout(this.dismissTimer);
      this.dismissTimer = null;
    }
  }
}
