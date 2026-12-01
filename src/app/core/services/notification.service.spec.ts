import { TestBed } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    jest.useFakeTimers();
    TestBed.configureTestingModule({});
    service = TestBed.inject(NotificationService);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('should set and auto-dismiss success notifications', () => {
    service.showSuccess('Guardado', 'Éxito', 3000);
    expect(service.notification()).toEqual(
      expect.objectContaining({ type: 'success', message: 'Guardado', title: 'Éxito' })
    );

    jest.advanceTimersByTime(3000);
    expect(service.notification()).toBeNull();
  });

  it('should keep error notifications until cleared manually', () => {
    service.showError('Falló');
    expect(service.notification()?.type).toBe('error');

    jest.advanceTimersByTime(10000);
    expect(service.notification()?.message).toBe('Falló');

    service.clear();
    expect(service.notification()).toBeNull();
  });
});
