import { ComponentFixture, TestBed } from '@angular/core/testing';

import { StaticTextInputComponent } from './static-text-input.component';

describe('StaticTextInputComponent', () => {
  let component: StaticTextInputComponent;
  let fixture: ComponentFixture<StaticTextInputComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StaticTextInputComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(StaticTextInputComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
