import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';
import { of } from 'rxjs';

import { AuthService } from '../auth/auth.service';
import { PaymentService } from '../payment/payment.service';
import { PopUpService } from '../select-city-popup/select-city-popup.service';
import { SelectOrderTypePopupService } from '../select-delivery-type-popup/select-delivery-type-popup.component.service';
import { clearCart } from '../store/cart/cart.actions';
import { CartPizza } from '../store/cart/cart.reducer';
import {
  selectPizzas,
  selectTotalPrice,
} from '../store/cart/cart.selectors';
import { CheckoutPageComponent } from './checkout-page.component';

describe('CheckoutPageComponent (order creation flow)', () => {
  let component: CheckoutPageComponent;
  let fixture: ComponentFixture<CheckoutPageComponent>;
  let store: MockStore;
  let httpMock: HttpTestingController;
  let router: Router;
  let navigateSpy: jasmine.Spy;
  let authServiceMock: jasmine.SpyObj<AuthService>;
  let paymentServiceMock: jasmine.SpyObj<PaymentService>;
  let cityPopupMock: jasmine.SpyObj<PopUpService>;
  let orderTypePopupMock: jasmine.SpyObj<SelectOrderTypePopupService>;

  const mockPizzas: CartPizza[] = [
    {
      id: 1,
      name: 'Margherita',
      price: 250,
      imageUrl: 'margherita.png',
      categoryId: 1,
      quantity: 2,
    },
    {
      id: 2,
      name: 'Pepperoni',
      price: 300,
      imageUrl: 'pepperoni.png',
      categoryId: 1,
      quantity: 1,
    },
  ];
  const mockTotal = 800;

  const fillValidCustomerForm = () => {
    component.checkOutForm.controls['name'].setValue('Ivan');
    component.checkOutForm.controls['phoneNumber'].setValue('+380991112233');
  };

  beforeEach(() => {
    authServiceMock = jasmine.createSpyObj<AuthService>('AuthService', [
      'ensureAnonymousSession',
    ]);
    authServiceMock.ensureAnonymousSession.and.returnValue(Promise.resolve());

    paymentServiceMock = jasmine.createSpyObj<PaymentService>(
      'PaymentService',
      ['submitLiqpayForm']
    );

    cityPopupMock = jasmine.createSpyObj<PopUpService>('PopUpService', [
      'getSelectedCity',
    ]);
    cityPopupMock.getSelectedCity.and.returnValue(
      of({ id: 1, name: 'Kyiv', pizzerias_quantity: '3' })
    );

    orderTypePopupMock = jasmine.createSpyObj<SelectOrderTypePopupService>(
      'SelectOrderTypePopupService',
      ['getSelectedPizzeria', 'open']
    );
    orderTypePopupMock.getSelectedPizzeria.and.returnValue(
      of({ id: 1, city_id: 1, address: 'Khreschatyk 1' })
    );

    TestBed.configureTestingModule({
      imports: [ReactiveFormsModule, HttpClientTestingModule, RouterTestingModule],
      declarations: [CheckoutPageComponent],
      providers: [
        provideMockStore({
          initialState: {
            cart: {
              pizzas: mockPizzas,
              totalCount: 3,
              totalPrice: mockTotal,
            },
            filters: { categoryId: 0, sortById: 0 },
          },
        }),
        { provide: AuthService, useValue: authServiceMock },
        { provide: PaymentService, useValue: paymentServiceMock },
        { provide: PopUpService, useValue: cityPopupMock },
        {
          provide: SelectOrderTypePopupService,
          useValue: orderTypePopupMock,
        },
      ],
    });

    store = TestBed.inject(MockStore);
    store.overrideSelector(selectPizzas, mockPizzas);
    store.overrideSelector(selectTotalPrice, mockTotal);
    store.refreshState();

    spyOn(store, 'dispatch');

    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    navigateSpy = spyOn(router, 'navigate').and.returnValue(
      Promise.resolve(true)
    );

    fixture = TestBed.createComponent(CheckoutPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('form validation', () => {
    it('requires a customer name', () => {
      component.checkOutForm.controls['name'].setValue('');
      component.checkOutForm.controls['name'].markAsTouched();

      expect(component.checkOutForm.controls['name'].invalid).toBeTrue();
      expect(component.validateInput('name')).toBeTrue();
    });

    it('accepts a valid Ukrainian phone number', () => {
      component.checkOutForm.controls['phoneNumber'].setValue('+380991112233');

      expect(component.checkOutForm.controls['phoneNumber'].valid).toBeTrue();
    });

    it('rejects an invalid phone number', () => {
      const control = component.checkOutForm.controls['phoneNumber'];
      control.setValue('123');
      control.markAsTouched();

      expect(control.invalid).toBeTrue();
      expect(component.validateInput('phoneNumber')).toBeTrue();
    });

    it('validateInput is false when the field is pristine', () => {
      const control = component.checkOutForm.controls['name'];
      control.setValue('');

      expect(control.invalid).toBeTrue();
      expect(component.validateInput('name')).toBeFalse();
    });
  });

  describe('ngOnInit / cart guard', () => {
    it('redirects home when the cart total is empty', () => {
      store.overrideSelector(selectTotalPrice, 0);
      store.refreshState();
      navigateSpy.calls.reset();

      component.ngOnInit();

      expect(navigateSpy).toHaveBeenCalledWith(['/']);
    });

    it('does not redirect when the cart has items', () => {
      expect(navigateSpy).not.toHaveBeenCalledWith(['/']);
    });
  });

  describe('checkPromoCode', () => {
    it('does nothing when the promocode field is empty', () => {
      component.checkOutForm.controls['promoCode'].setValue('');

      component.checkPromoCode();

      httpMock.expectNone('/api/promocode/?promocode=');
    });

    it('applies a valid promocode: disables input and stores discount', () => {
      spyOn(window, 'alert');
      component.checkOutForm.controls['promoCode'].setValue('SALE10');

      component.checkPromoCode();

      const req = httpMock.expectOne('/api/promocode/?promocode=SALE10');
      expect(req.request.method).toBe('GET');
      req.flush({ valid: true, percentage: 10 });

      expect(component.discountPercentage).toBe(10);
      expect(component.checkOutForm.controls['promoCode'].disabled).toBeTrue();
      expect(window.alert).toHaveBeenCalledWith(
        'Промокод успішно використано!'
      );
    });

    it('alerts on an invalid promocode and keeps the input enabled', () => {
      spyOn(window, 'alert');
      component.checkOutForm.controls['promoCode'].setValue('BAD');

      component.checkPromoCode();

      const req = httpMock.expectOne('/api/promocode/?promocode=BAD');
      req.flush({ valid: false, percentage: 0 });

      expect(component.discountPercentage).toBe(0);
      expect(
        component.checkOutForm.controls['promoCode'].disabled
      ).toBeFalse();
      expect(window.alert).toHaveBeenCalledWith('Такого промокоду не існує!');
    });
  });

  describe('createOrder', () => {
    it('alerts and does not POST when the form is invalid', fakeAsync(() => {
      spyOn(window, 'alert');
      component.checkOutForm.controls['name'].setValue('');
      component.checkOutForm.controls['phoneNumber'].setValue('bad');

      component.createOrder();
      tick();

      expect(window.alert).toHaveBeenCalledWith('Заповніть форму!');
      httpMock.expectNone('/api/order/');
      expect(authServiceMock.ensureAnonymousSession).not.toHaveBeenCalled();
    }));

    it('POSTs the order payload, clears the cart and navigates home on success', fakeAsync(() => {
      spyOn(window, 'alert');
      fillValidCustomerForm();

      const promise = component.createOrder();
      tick();
      return promise.then(() => {
        const req = httpMock.expectOne('/api/order/');
        expect(req.request.method).toBe('POST');
        expect(req.request.withCredentials).toBeTrue();

        const body = req.request.body;
        expect(body.customer).toEqual({
          name: 'Ivan',
          phoneNumber: '+380991112233',
        });
        expect(body.paymentMethod).toBe('credit');
        expect(body.pizzas).toEqual(mockPizzas);
        expect(body.pizzeriaId).toBe(1);
        // Empty promocode is sent as '' (matches backend zod contract).
        expect(body.promocode).toBe('');

        req.flush({ success: true });
        tick();

        expect(authServiceMock.ensureAnonymousSession).toHaveBeenCalled();
        expect(window.alert).toHaveBeenCalledWith(
          'Замовлення створено успішно!'
        );
        expect(store.dispatch).toHaveBeenCalledWith(clearCart());
        expect(navigateSpy).toHaveBeenCalledWith(['/']);
      });
    }));

    it('sends an applied (disabled) promocode via getRawValue', fakeAsync(() => {
      spyOn(window, 'alert');
      fillValidCustomerForm();
      component.checkOutForm.controls['promoCode'].setValue('SALE10');
      component.checkOutForm.controls['promoCode'].disable();
      component.discountPercentage = 10;

      const promise = component.createOrder();
      tick();
      return promise.then(() => {
        const req = httpMock.expectOne('/api/order/');
        expect(req.request.body.promocode).toBe('SALE10');

        req.flush({ success: true });
        tick();

        expect(store.dispatch).toHaveBeenCalledWith(clearCart());
      });
    }));

    it('redirects to LiqPay instead of navigating home for card orders', fakeAsync(() => {
      spyOn(window, 'alert');
      fillValidCustomerForm();
      const payment = {
        data: 'ZGF0YQ==',
        signature: 'c2lnbmF0dXJl',
        checkoutUrl: 'https://www.liqpay.ua/api/3/checkout',
        orderId: 42,
      };

      const promise = component.createOrder();
      tick();
      return promise.then(() => {
        const req = httpMock.expectOne('/api/order/');
        req.flush({ success: true, payment });
        tick();

        expect(paymentServiceMock.submitLiqpayForm).toHaveBeenCalledWith(
          payment
        );
        expect(store.dispatch).toHaveBeenCalledWith(clearCart());
        expect(window.alert).not.toHaveBeenCalled();
        expect(navigateSpy).not.toHaveBeenCalled();
      });
    }));

    it('alerts when the backend cannot create a payment', fakeAsync(() => {
      spyOn(window, 'alert');
      fillValidCustomerForm();

      const promise = component.createOrder();
      tick();
      return promise.then(() => {
        const req = httpMock.expectOne('/api/order/');
        req.flush({ success: false, error: 'Online payment is not configured' });
        tick();

        expect(window.alert).toHaveBeenCalledWith(
          'Не вдалося створити замовлення. Спробуйте ще раз.'
        );
        expect(paymentServiceMock.submitLiqpayForm).not.toHaveBeenCalled();
        expect(store.dispatch).not.toHaveBeenCalledWith(clearCart());
        expect(navigateSpy).not.toHaveBeenCalledWith(['/']);
      });
    }));

    it('sends cash orders without redirecting to LiqPay', fakeAsync(() => {
      spyOn(window, 'alert');
      fillValidCustomerForm();
      component.checkOutForm.controls['paymentMethod'].setValue('cash');

      const promise = component.createOrder();
      tick();
      return promise.then(() => {
        const req = httpMock.expectOne('/api/order/');
        expect(req.request.body.paymentMethod).toBe('cash');
        req.flush({ success: true });
        tick();

        expect(window.alert).toHaveBeenCalledWith(
          'Замовлення створено успішно!'
        );
        expect(paymentServiceMock.submitLiqpayForm).not.toHaveBeenCalled();
        expect(store.dispatch).toHaveBeenCalledWith(clearCart());
        expect(navigateSpy).toHaveBeenCalledWith(['/']);
      });
    }));

    it('does not clear the cart or navigate when the backend reports failure', fakeAsync(() => {
      spyOn(window, 'alert');
      fillValidCustomerForm();

      const promise = component.createOrder();
      tick();
      return promise.then(() => {
        const req = httpMock.expectOne('/api/order/');
        req.flush({ success: false });
        tick();

        expect(store.dispatch).not.toHaveBeenCalled();
        expect(navigateSpy).not.toHaveBeenCalledWith(['/']);
      });
    }));
  });
});
