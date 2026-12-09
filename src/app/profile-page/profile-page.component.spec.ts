import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ProfilePageComponent } from './profile-page.component';
import { AuthService } from '../auth/auth.service';
import { PaymentService } from '../payment/payment.service';
import type { Order } from '../types/order';

const mockOrder: Order = {
  id: 1,
  sum: 378,
  paymentMethod: 'cash',
  paymentStatus: 'unpaid',
  status: 'new',
  pizzeriaId: null,
  pizzeriaAddress: null,
  cityName: null,
  createdAt: '2026-12-07T15:05:45.524Z',
  pizzas: [],
};

const mockPayment = {
  data: 'ZGF0YQ==',
  signature: 'c2lnbmF0dXJl',
  checkoutUrl: 'https://www.liqpay.ua/api/3/checkout',
  orderId: 1,
};

describe('ProfilePageComponent', () => {
  let component: ProfilePageComponent;
  let fixture: ComponentFixture<ProfilePageComponent>;
  let httpMock: HttpTestingController;
  let paymentServiceMock: jasmine.SpyObj<PaymentService>;

  beforeEach(() => {
    paymentServiceMock = jasmine.createSpyObj<PaymentService>(
      'PaymentService',
      ['submitLiqpayForm']
    );
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [ProfilePageComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        {
          provide: AuthService,
          useValue: { ensureAnonymousSession: () => Promise.resolve() },
        },
        { provide: PaymentService, useValue: paymentServiceMock },
      ],
    });
    fixture = TestBed.createComponent(ProfilePageComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    fixture.destroy();
    httpMock.verify();
  });

  it('creates and loads orders on init', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/orders/');
    req.flush([mockOrder]);
    fixture.detectChanges();

    expect(component.orders.length).toBe(1);
    expect(component.isLoading).toBe(false);
  });

  it('reloads orders when the window regains focus', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    httpMock.expectOne('/api/orders/').flush([mockOrder]);
    fixture.detectChanges();
    expect(component.orders[0].status).toBe('new');

    window.dispatchEvent(new Event('focus'));
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/orders/');
    req.flush([{ ...mockOrder, status: 'delivering' }]);
    fixture.detectChanges();

    expect(component.orders[0].status).toBe('delivering');
  });

  it('does not reload while the initial load is still in flight', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    // Initial request still pending: focus must not trigger a second one.
    window.dispatchEvent(new Event('focus'));
    await fixture.whenStable();

    httpMock.expectOne('/api/orders/');
    httpMock.verify();
  });

  it('offers payment only for unpaid card orders', () => {
    expect(
      component.canPay({ ...mockOrder, paymentMethod: 'credit' })
    ).toBeTrue();
    expect(
      component.canPay({ ...mockOrder, paymentMethod: 'credit', paymentStatus: 'paid' })
    ).toBeFalse();
    expect(component.canPay(mockOrder)).toBeFalse();
  });

  it('requests a LiqPay payment and submits the form on success', fakeAsync(() => {
    component.payForOrder({ ...mockOrder, paymentMethod: 'credit' });
    tick();

    const req = httpMock.expectOne('/api/order/pay');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ orderId: 1 });
    req.flush({ success: true, payment: mockPayment });
    tick();

    expect(paymentServiceMock.submitLiqpayForm).toHaveBeenCalledWith(
      mockPayment
    );
    expect(component.payingOrderId).toBeNull();
  }));

  it('alerts and does not redirect when payment creation fails', fakeAsync(() => {
    spyOn(window, 'alert');
    component.payForOrder({ ...mockOrder, paymentMethod: 'credit' });
    tick();

    const req = httpMock.expectOne('/api/order/pay');
    req.flush({ success: false });
    tick();

    expect(window.alert).toHaveBeenCalled();
    expect(paymentServiceMock.submitLiqpayForm).not.toHaveBeenCalled();
    expect(component.payingOrderId).toBeNull();
  }));
});
