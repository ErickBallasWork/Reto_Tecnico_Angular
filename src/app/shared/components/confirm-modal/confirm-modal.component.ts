import { ChangeDetectionStrategy, Component, HostListener, input, output } from '@angular/core';

@Component({
  selector: 'app-confirm-modal',
  templateUrl: './confirm-modal.component.html',
  styleUrl: './confirm-modal.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmModalComponent {
  readonly isOpen = input<boolean>(false);
  readonly productName = input<string>('');
  readonly isProcessing = input<boolean>(false);

  readonly cancelled = output<void>();
  readonly confirmed = output<void>();

  onBackdropClick(): void {
    if (!this.isProcessing()) {
      this.cancelled.emit();
    }
  }

  onCancel(): void {
    if (!this.isProcessing()) {
      this.cancelled.emit();
    }
  }

  onConfirm(): void {
    if (!this.isProcessing()) {
      this.confirmed.emit();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen() && !this.isProcessing()) {
      this.cancelled.emit();
    }
  }
}
