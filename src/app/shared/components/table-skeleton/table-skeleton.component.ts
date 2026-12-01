import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-table-skeleton',
  templateUrl: './table-skeleton.component.html',
  styleUrl: './table-skeleton.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableSkeletonComponent {
  readonly rows = input<number>(5);
  readonly rowIndices = computed(() =>
    Array.from({ length: Math.max(1, this.rows()) }, (_, index) => index)
  );
}
