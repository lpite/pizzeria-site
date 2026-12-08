import { Injectable } from '@angular/core';

import type { LiqpayPayment } from '../types/order';

/**
 * Redirects the browser to the LiqPay checkout page by auto-submitting
 * a hidden form (the way LiqPay's cnb_form works, without jQuery).
 */
@Injectable({ providedIn: 'root' })
export class PaymentService {
  submitLiqpayForm(payment: LiqpayPayment): void {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = payment.checkoutUrl;
    form.acceptCharset = 'utf-8';
    form.style.display = 'none';

    const dataInput = document.createElement('input');
    dataInput.type = 'hidden';
    dataInput.name = 'data';
    dataInput.value = payment.data;

    const signatureInput = document.createElement('input');
    signatureInput.type = 'hidden';
    signatureInput.name = 'signature';
    signatureInput.value = payment.signature;

    form.appendChild(dataInput);
    form.appendChild(signatureInput);
    document.body.appendChild(form);
    form.submit();
  }
}
