import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { authClient } from '../auth/auth.client';
import { AuthService } from '../auth/auth.service';
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type AdminOrder,
  type OrderStatus,
} from '../types/order';

@Component({
  standalone: false,
  selector: 'app-admin-page',
  templateUrl: './admin-page.component.html',
  styleUrls: ['./admin-page.component.scss'],
})
export class AdminPageComponent implements OnInit {
  userEmail: string | null = null;
  authorized: boolean | null = null;
  isLoading = false;
  error: string | null = null;
  orders: AdminOrder[] = [];
  statuses = ORDER_STATUSES;
  statusLabels = ORDER_STATUS_LABELS;

  constructor(
    private http: HttpClient,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit(): Promise<void> {
    const user = await this.authService.getSessionUser();
    if (user && !user.isAnonymous && user.email) {
      this.userEmail = user.email;
      this.loadOrders();
    } else {
      this.authorized = false;
      this.cdr.markForCheck();
    }
  }

  signInWithGoogle(): void {
    void authClient.signIn.social({
      provider: 'google',
      callbackURL: '/admin',
    });
  }

  async signOut(): Promise<void> {
    await authClient.signOut();
    this.userEmail = null;
    this.orders = [];
    this.authorized = false;
    this.cdr.markForCheck();
  }

  loadOrders(): void {
    this.isLoading = true;
    this.error = null;
    this.http.get<AdminOrder[]>('/api/admin/orders/').subscribe({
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
          this.error =
            'Цей Google-акаунт не має доступу до адмін-панелі.';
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
      .patch<{ id: number; status: OrderStatus }>('/api/admin/update-order/', { id: order.id, status })
      .subscribe({
        next: (updated) => {
          order.status = updated.status;
          this.cdr.markForCheck();
        },
        error: (err) => {
          order.status = previous;
          if (err?.status === 403) {
            this.authorized = false;
            this.error = 'Доступ заборонено.';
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
