import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TableSkeletonComponent } from './table-skeleton.component';

describe('TableSkeletonComponent', () => {
  let fixture: ComponentFixture<TableSkeletonComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TableSkeletonComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TableSkeletonComponent);
  });

  it('should render requested number of skeleton rows', () => {
    fixture.componentRef.setInput('rows', 5);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.bp-skeleton__row')).toHaveLength(5);

    fixture.componentRef.setInput('rows', 10);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelectorAll('.bp-skeleton__row')).toHaveLength(10);
  });
});
