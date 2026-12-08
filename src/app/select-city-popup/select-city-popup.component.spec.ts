import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SelectCityPopupComponent } from './select-city-popup.component';
import { PopUpService } from './select-city-popup.service';

describe('SelectCityPopupComponent', () => {
  let component: SelectCityPopupComponent;
  let fixture: ComponentFixture<SelectCityPopupComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [SelectCityPopupComponent]
    });
    fixture = TestBed.createComponent(SelectCityPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('closes when clicking outside the dialog body', () => {
    const popupService = TestBed.inject(PopUpService);
    popupService.open();
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.popup') as HTMLElement).click();
    fixture.detectChanges();

    let shown = true;
    popupService
      .watch()
      .subscribe((value) => (shown = value))
      .unsubscribe();
    expect(shown).toBe(false);
  });

  it('stays open when clicking inside the dialog body', () => {
    const popupService = TestBed.inject(PopUpService);
    popupService.open();
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.popup .body') as HTMLElement).click();
    fixture.detectChanges();

    let shown = false;
    popupService
      .watch()
      .subscribe((value) => (shown = value))
      .unsubscribe();
    expect(shown).toBe(true);
  });
});
