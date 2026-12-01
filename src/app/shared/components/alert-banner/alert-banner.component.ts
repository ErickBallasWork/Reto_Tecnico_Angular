import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { NotificationType } from '../../../core/services/notification.service';

@Component({
  selector: 'app-alert-banner',
  templateUrl: './alert-banner.component.html',
  styleUrl: './alert-banner.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertBannerComponent {
  readonly type = input<NotificationType>('info');
  readonly title = input<string>('');
  readonly message = input.required<string>();
  readonly dismissible = input<boolean>(true);
  readonly retryable = input<boolean>(false);

  readonly dismissed = output<void>();
  readonly retried = output<void>();
}
