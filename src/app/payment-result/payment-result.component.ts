import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute, Router } from '@angular/router';

import type { OrderPaymentStatus } from '../types/order';

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 60000;

/**
 * Landing page for the LiqPay `result_url` redirect. Polls the verified
 * order payment status and forwards to the success / failure page.
 */
@Component({
  standalone: false,
  selector: 'app-payment-result',
  templateUrl: './payment-result.component.html',
  styleUrls: ['./payment-result.component.scss'],
})
export class PaymentResultComponent implements OnInit, OnDestroy {
  timedOut = false;
  private timer?: ReturnType<typeof setInterval>;
  private timeout?: ReturnType<typeof setTimeout>;

  constructor(
    private route: ActivatedRoute,
    private http: HttpClient,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const orderId = Number(
      this.route.snapshot.queryParamMap.get('orderId') ?? ''
    );
    if (!Number.isInteger(orderId) || orderId <= 0) {
      void this.router.navigate(['/']);
      return;
    }
    this.checkStatus(orderId);
    this.timer = setInterval(() => this.checkStatus(orderId), POLL_INTERVAL_MS);
    this.timeout = setTimeout(() => {
      this.stopPolling();
      this.timedOut = true;
      this.cdr.markForCheck();
    }, POLL_TIMEOUT_MS);
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }

  private checkStatus(orderId: number): void {
    this.http
      .get<{ paymentStatus: OrderPaymentStatus }>(
        `/api/order-status?orderId=${orderId}`,
        { withCredentials: true }
      )
      .subscribe({
        next: (response) => {
          if (response.paymentStatus === 'paid') {
            this.stopPolling();
            void this.router.navigate(['/payment/success']);
          } else if (response.paymentStatus === 'failed') {
            this.stopPolling();
            void this.router.navigate(['/payment/failed']);
          }
          this.cdr.markForCheck();
        },
        error: () => {
          this.cdr.markForCheck();
        },
      });
  }

  private stopPolling(): void {
    if (this.timer !== undefined) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
    if (this.timeout !== undefined) {
      clearTimeout(this.timeout);
      this.timeout = undefined;
    }
  }
}
