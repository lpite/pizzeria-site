import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type AdminOrder,
  type OrderStatus,
} from '../types/order';

const ADMIN_PASSWORD_KEY = 'adminPassword';

@Component({
  standalone: false,
  selector: 'app-admin-page',
  templateUrl: './admin-page.component.html',
  styleUrls: ['./admin-page.component.scss'],
})
export class AdminPageComponent implements OnInit {
  password = '';
  authorized: boolean | null = null;
  isLoading = false;
  error: string | null = null;
  orders: AdminOrder[] = [];
  statuses = ORDER_STATUSES;
  statusLabels = ORDER_STATUS_LABELS;

  constructor(
    private http: HttpClient,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    const saved = sessionStorage.getItem(ADMIN_PASSWORD_KEY);
    if (saved) {
      this.password = saved;
      this.loadOrders();
    } else {
      this.authorized = false;
    }
  }

  login(): void {
    sessionStorage.setItem(ADMIN_PASSWORD_KEY, this.password);
    this.loadOrders();
  }

  logout(): void {
    sessionStorage.removeItem(ADMIN_PASSWORD_KEY);
    this.password = '';
    this.orders = [];
    this.authorized = false;
  }

  private headers(): Record<string, string> {
    return { 'x-admin-password': this.password };
  }

  loadOrders(): void {
    this.isLoading = true;
    this.error = null;
    this.http
      .get<AdminOrder[]>('/api/admin/orders/', { headers: this.headers() })
      .subscribe({
        next: (orders) => {
          this.orders = orders;
          this.isLoading = false;
          this.authorized = true;
          this.cdr.markForCheck();
        },
        error: (err) => {
          this.isLoading = false;
          if (err?.status === 403) {
            this.authorized = false;
            this.error = 'Невірний пароль адміністратора.';
          } else {
            this.error = 'Не вдалося завантажити замовлення.';
          }
          this.cdr.markForCheck();
        },
      });
  }

  setStatus(order: AdminOrder, status: OrderStatus): void {
    if (order.status === status) {
      return;
    }
    const previous = order.status;
    order.status = status;
    this.http
      .patch<{ id: number; status: OrderStatus }>('/api/admin/update-order/', { id: order.id, status }, { headers: this.headers() })
      .subscribe({
        next: (updated) => {
          order.status = updated.status;
          this.cdr.markForCheck();
        },
        error: (err) => {
          order.status = previous;
          if (err?.status === 403) {
            this.authorized = false;
            this.error = 'Невірний пароль адміністратора.';
          } else {
            this.error = 'Не вдалося оновити статус.';
          }
          this.cdr.markForCheck();
        },
      });
  }

  statusClass(status: OrderStatus): string {
    return `status status--${status}`;
  }
}
