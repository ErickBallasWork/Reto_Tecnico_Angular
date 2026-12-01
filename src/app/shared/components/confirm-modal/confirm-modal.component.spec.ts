import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ConfirmModalComponent } from './confirm-modal.component';

describe('ConfirmModalComponent', () => {
  let fixture: ComponentFixture<ConfirmModalComponent>;
  let component: ConfirmModalComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ConfirmModalComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ConfirmModalComponent);
    component = fixture.componentInstance;
  });

  it('should not render when isOpen is false', () => {
    fixture.componentRef.setInput('isOpen', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.bp-modal__backdrop')).toBeNull();
  });

  it('should display exact confirmation message and emit cancel/confirm actions', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('productName', 'Tarjeta Visa Signature');
    fixture.detectChanges();

    const messageEl = fixture.nativeElement.querySelector(
      '.bp-modal__message'
    ) as HTMLElement;
    expect(messageEl.textContent?.trim()).toBe(
      '¿Estás seguro de eliminar el producto Tarjeta Visa Signature?'
    );

    const cancelSpy = jest.spyOn(component.cancelled, 'emit');
    const confirmSpy = jest.spyOn(component.confirmed, 'emit');

    const buttons = fixture.nativeElement.querySelectorAll(
      '.bp-modal__btn'
    ) as NodeListOf<HTMLButtonElement>;
    buttons[0].click();
    buttons[1].click();

    expect(cancelSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy).toHaveBeenCalledTimes(1);
  });

  it('should emit cancelled on backdrop click and Escape when not processing', () => {
    fixture.componentRef.setInput('isOpen', true);
    fixture.componentRef.setInput('productName', 'Cuenta Flexible');
    fixture.detectChanges();

    const cancelSpy = jest.spyOn(component.cancelled, 'emit');
    const backdrop = fixture.nativeElement.querySelector(
      '.bp-modal__backdrop'
    ) as HTMLElement;
    backdrop.click();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

    expect(cancelSpy).toHaveBeenCalledTimes(2);
  });
});
