import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AlertBannerComponent } from './alert-banner.component';

describe('AlertBannerComponent', () => {
  let fixture: ComponentFixture<AlertBannerComponent>;
  let component: AlertBannerComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlertBannerComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(AlertBannerComponent);
    component = fixture.componentInstance;
  });

  it('should render title, message, retry and close buttons and emit events', () => {
    fixture.componentRef.setInput('type', 'error');
    fixture.componentRef.setInput('title', 'Error');
    fixture.componentRef.setInput('message', 'Fallo de red');
    fixture.componentRef.setInput('retryable', true);
    fixture.componentRef.setInput('dismissible', true);
    fixture.detectChanges();

    const retrySpy = jest.spyOn(component.retried, 'emit');
    const dismissSpy = jest.spyOn(component.dismissed, 'emit');

    expect(fixture.nativeElement.textContent).toContain('Error');
    expect(fixture.nativeElement.textContent).toContain('Fallo de red');

    (fixture.nativeElement.querySelector('.bp-alert__retry') as HTMLButtonElement).click();
    (fixture.nativeElement.querySelector('.bp-alert__close') as HTMLButtonElement).click();

    expect(retrySpy).toHaveBeenCalledTimes(1);
    expect(dismissSpy).toHaveBeenCalledTimes(1);
  });
});
