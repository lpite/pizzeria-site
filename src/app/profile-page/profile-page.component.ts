import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';
import { ORDER_STATUS_LABELS, type Order } from '../types/order';

@Component({
  standalone: false,
  selector: 'app-profile-page',
  templateUrl: './profile-page.component.html',
  styleUrls: ['./profile-page.component.scss'],
})
export class ProfilePageComponent implements OnInit, OnDestroy {
  orders: Order[] = [];
  isLoading = true;
  hasError = false;
  statusLabels = ORDER_STATUS_LABELS;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit(): Promise<void> {
    try {
      await this.authService.ensureAnonymousSession();
    } catch {
      this.isLoading = false;
      this.hasError = true;
      this.cdr.markForCheck();
      return;
    }
    this.loadOrders();
    window.addEventListener('focus', this.handleFocus);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  ngOnDestroy(): void {
    window.removeEventListener('focus', this.handleFocus);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private handleFocus = (): void => {
    void this.refreshOrders();
  };

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === 'visible') {
      void this.refreshOrders();
    }
  };

  private async refreshOrders(): Promise<void> {
    // Skip background refresh while the initial load is still in flight.
    if (this.isLoading) {
      return;
    }
    try {
      await this.authService.ensureAnonymousSession();
    } catch {
      return;
    }
    this.loadOrders(true);
  }

  private loadOrders(background = false): void {
    if (!background) {
      this.isLoading = true;
      this.hasError = false;
    }
    this.http.get<Order[]>('/api/orders/', { withCredentials: true }).subscribe({
      next: (orders) => {
        this.orders = orders;
        this.isLoading = false;
        this.hasError = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        if (!background || this.orders.length === 0) {
          this.hasError = true;
        }
        this.cdr.markForCheck();
      },
    });
  }
}
