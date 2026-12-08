import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';

import { SelectDeliveryTypePopupComponent } from './select-delivery-type-popup.component';
import { SelectOrderTypePopupService } from './select-delivery-type-popup.component.service';
import { PopUpService } from '../select-city-popup/select-city-popup.service';

describe('SelectDeliveryTypePopupComponent', () => {
  let component: SelectDeliveryTypePopupComponent;
  let fixture: ComponentFixture<SelectDeliveryTypePopupComponent>;
  let httpMock: HttpTestingController;
  let cityPopup: PopUpService;
  let deliveryPopup: SelectOrderTypePopupService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [SelectDeliveryTypePopupComponent],
    });
    fixture = TestBed.createComponent(SelectDeliveryTypePopupComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    cityPopup = TestBed.inject(PopUpService);
    deliveryPopup = TestBed.inject(SelectOrderTypePopupService);
    // reset shared popup state: default city has id 0, popup starts open
    cityPopup.selectCity({ id: 0, name: '', pizzerias_quantity: '' });
    deliveryPopup.open();
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the city prompt and fetches nothing when no city is selected', () => {
    httpMock.expectNone('/api/pizzeria/?cityId=0');
    fixture.detectChanges();

    expect(component.pizzerias.length).toBe(0);
    expect(
      fixture.nativeElement.querySelector('.body__prompt')
    ).toBeTruthy();
    expect(fixture.nativeElement.textContent).toContain('оберіть місто');
  });

  it('loads pizzerias once a city is selected', async () => {
    cityPopup.selectCity({ id: 1, name: 'Київ', pizzerias_quantity: '1' });

    const req = httpMock.expectOne('/api/pizzeria/?cityId=1');
    req.flush([{ id: 1, city_id: 1, address: 'вул. Тестова 1' }]);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component.pizzerias.length).toBe(1);
    expect(
      fixture.nativeElement.querySelector('.body__prompt')
    ).toBeFalsy();
  });

  it('chooseCityFirst closes this popup and opens the city popup', () => {
    deliveryPopup.open();
    component.chooseCityFirst();

    let deliveryShown = true;
    deliveryPopup
      .watch()
      .subscribe((value) => (deliveryShown = value))
      .unsubscribe();
    let cityShown = false;
    cityPopup
      .watch()
      .subscribe((value) => (cityShown = value))
      .unsubscribe();

    expect(deliveryShown).toBe(false);
    expect(cityShown).toBe(true);
  });
});
