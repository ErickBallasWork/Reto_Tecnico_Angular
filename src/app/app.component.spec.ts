import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotificationService } from './core/services/notification.service';
import { App } from './app.component';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app and render header', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(fixture.componentInstance).toBeTruthy();
    expect(compiled.querySelector('.bp-header__brand')?.getAttribute('aria-label')).toBe(
      'Banco Pichincha - Ir al listado de productos',
    );
    expect(compiled.textContent).toContain('Catálogo');
    expect(compiled.textContent).toContain('API Docs (Swagger)');
  });

  it('should display and dismiss global notification banner', () => {
    const fixture = TestBed.createComponent(App);
    const notificationService = TestBed.inject(NotificationService);

    notificationService.showSuccess('Producto creado con éxito', 'Éxito', 0);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Producto creado con éxito');

    const closeButton = compiled.querySelector('.bp-alert__close') as HTMLButtonElement;
    closeButton.click();
    fixture.detectChanges();

    expect(compiled.querySelector('.bp-alert')).toBeNull();
  });
});
