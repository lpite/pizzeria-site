import { TestBed } from '@angular/core/testing';
import { PaymentService } from './payment.service';

describe('PaymentService', () => {
  let service: PaymentService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(PaymentService);
  });

  afterEach(() => {
    document
      .querySelectorAll('form[action="https://www.liqpay.ua/api/3/checkout"]')
      .forEach((form) => form.remove());
  });

  it('builds and auto-submits a LiqPay checkout form', () => {
    const submitSpy = spyOn(HTMLFormElement.prototype, 'submit');
    const payment = {
      data: 'ZGF0YQ==',
      signature: 'c2lnbmF0dXJl',
      checkoutUrl: 'https://www.liqpay.ua/api/3/checkout',
      orderId: 42,
    };

    service.submitLiqpayForm(payment);

    const form = document.querySelector<HTMLFormElement>(
      'form[action="https://www.liqpay.ua/api/3/checkout"]'
    );
    expect(form).not.toBeNull();
    expect(form?.method.toLowerCase()).toBe('post');
    expect(
      (form?.querySelector('input[name="data"]') as HTMLInputElement)?.value
    ).toBe('ZGF0YQ==');
    expect(
      (form?.querySelector('input[name="signature"]') as HTMLInputElement)
        ?.value
    ).toBe('c2lnbmF0dXJl');
    expect(submitSpy).toHaveBeenCalledTimes(1);
  });
});
