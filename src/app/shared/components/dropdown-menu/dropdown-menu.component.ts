import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  HostListener,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

export interface DropdownMenuItem {
  id: string;
  label: string;
  danger?: boolean;
}

const DEFAULT_MENU_ITEMS: DropdownMenuItem[] = [
  { id: 'edit', label: 'Editar' },
  { id: 'delete', label: 'Eliminar', danger: true },
];

@Component({
  selector: 'app-dropdown-menu',
  templateUrl: './dropdown-menu.component.html',
  styleUrl: './dropdown-menu.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DropdownMenuComponent {
  private readonly elementRef = inject(ElementRef<HTMLElement>);

  readonly items = input<DropdownMenuItem[]>(DEFAULT_MENU_ITEMS);
  readonly ariaLabel = input<string>('Acciones del producto');
  readonly actionSelected = output<string>();

  readonly isOpen = signal(false);
  readonly menuPosition = signal<{ top: number; left: number }>({ top: 0, left: 0 });
  readonly triggerButton = viewChild<ElementRef<HTMLButtonElement>>('triggerBtn');

  toggle(event: Event): void {
    event.stopPropagation();
    const nextState = !this.isOpen();

    if (nextState) {
      this.updatePosition();
    }

    this.isOpen.set(nextState);
  }

  selectItem(itemId: string, event: Event): void {
    event.stopPropagation();
    this.isOpen.set(false);
    this.actionSelected.emit(itemId);
  }

  close(): void {
    this.isOpen.set(false);
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event): void {
    if (!this.isOpen()) {
      return;
    }

    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
      this.triggerButton()?.nativeElement.focus();
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
    }
  }

  private updatePosition(): void {
    const button = this.triggerButton()?.nativeElement;
    if (!button) {
      return;
    }

    const rect = button.getBoundingClientRect();
    const menuWidth = 152;
    const estimatedMenuHeight = this.items().length * 42 + 12;
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;

    const openUpward = rect.bottom + estimatedMenuHeight > viewportHeight - 16;
    const top = openUpward ? Math.max(8, rect.top - estimatedMenuHeight) : rect.bottom + 4;
    const left = Math.min(
      viewportWidth - menuWidth - 8,
      Math.max(8, rect.right - menuWidth)
    );

    this.menuPosition.set({ top, left });
  }
}
