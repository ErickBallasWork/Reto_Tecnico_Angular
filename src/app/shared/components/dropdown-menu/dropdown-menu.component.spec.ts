import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DropdownMenuComponent } from './dropdown-menu.component';

describe('DropdownMenuComponent', () => {
  let fixture: ComponentFixture<DropdownMenuComponent>;
  let component: DropdownMenuComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DropdownMenuComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DropdownMenuComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should toggle menu on trigger click and emit selected action', () => {
    const emitSpy = jest.spyOn(component.actionSelected, 'emit');
    const trigger = fixture.nativeElement.querySelector(
      '.bp-dropdown__trigger'
    ) as HTMLButtonElement;

    expect(fixture.nativeElement.querySelector('.bp-dropdown__menu')).toBeNull();

    trigger.click();
    fixture.detectChanges();

    const menuItems = fixture.nativeElement.querySelectorAll(
      '.bp-dropdown__action'
    ) as NodeListOf<HTMLButtonElement>;
    expect(menuItems).toHaveLength(2);

    menuItems[0].click();
    fixture.detectChanges();

    expect(emitSpy).toHaveBeenCalledWith('edit');
    expect(fixture.nativeElement.querySelector('.bp-dropdown__menu')).toBeNull();
  });

  it('should close on document outside click and Escape key', () => {
    const trigger = fixture.nativeElement.querySelector(
      '.bp-dropdown__trigger'
    ) as HTMLButtonElement;
    trigger.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.bp-dropdown__menu')).not.toBeNull();

    document.body.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.bp-dropdown__menu')).toBeNull();

    trigger.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.bp-dropdown__menu')).not.toBeNull();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.bp-dropdown__menu')).toBeNull();
  });
});
