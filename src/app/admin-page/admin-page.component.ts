import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { authClient } from '../auth/auth.client';
import { AuthService } from '../auth/auth.service';
import {
  ORDER_PAYMENT_STATUS_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type AdminOrder,
  type OrderStatus,
} from '../types/order';

const POLL_INTERVAL_MS = 10000;
const TOAST_TTL_MS = 8000;

export interface NewOrderToast {
  id: number;
  customerName: string;
  sum: number;
  createdAt: string;
}

@Component({
  standalone: false,
  selector: 'app-admin-page',
  templateUrl: './admin-page.component.html',
  styleUrls: ['./admin-page.component.scss'],
})
export class AdminPageComponent implements OnInit, OnDestroy {
  userEmail: string | null = null;
  authorized: boolean | null = null;
  isLoading = false;
  error: string | null = null;
  orders: AdminOrder[] = [];
  toasts: NewOrderToast[] = [];
  notificationsEnabled: boolean | null = null;
  statuses = ORDER_STATUSES;
  statusLabels = ORDER_STATUS_LABELS;
  paymentStatusLabels = ORDER_PAYMENT_STATUS_LABELS;

  private knownOrderIds = new Set<number>();
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private audioContext: AudioContext | null = null;
  private notificationPermissionRequested = false;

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
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  ngOnDestroy(): void {
    this.stopPolling();
    document.removeEventListener(
      'visibilitychange',
      this.handleVisibilityChange
    );
    this.closeAudio();
  }

  signInWithGoogle(): void {
    void authClient.signIn.social({
      provider: 'google',
      callbackURL: '/admin',
    });
  }

  async signOut(): Promise<void> {
    await authClient.signOut();
    this.stopPolling();
    this.userEmail = null;
    this.orders = [];
    this.knownOrderIds.clear();
    this.toasts = [];
    this.authorized = false;
    this.cdr.markForCheck();
  }

  enableNotifications(): void {
    if (typeof Notification === 'undefined') {
      return;
    }
    if (Notification.permission === 'granted') {
      this.notificationsEnabled = true;
    } else if (Notification.permission !== 'denied') {
      void Notification.requestPermission().then((permission) => {
        this.notificationsEnabled = permission === 'granted';
        this.notificationPermissionRequested = true;
        this.cdr.markForCheck();
      });
      return;
    } else {
      this.notificationsEnabled = false;
    }
    this.notificationPermissionRequested = true;
    this.cdr.markForCheck();
  }

  dismissToast(id: number): void {
    this.toasts = this.toasts.filter((toast) => toast.id !== id);
    this.cdr.markForCheck();
  }

  loadOrders(background = false): void {
    if (!background) {
      this.isLoading = true;
    }
    this.error = null;
    this.http.get<AdminOrder[]>('/api/admin/orders/').subscribe({
      next: (orders) => {
        this.detectNewOrders(orders);
        this.orders = orders;
        this.isLoading = false;
        this.authorized = true;
        this.startPolling();
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading = false;
        if (err?.status === 403) {
          this.authorized = false;
          this.stopPolling();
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
            this.stopPolling();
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

  private handleVisibilityChange = (): void => {
    if (document.visibilityState === 'visible' && this.authorized === true) {
      this.loadOrders(true);
    }
  };

  private startPolling(): void {
    this.stopPolling();
    this.pollTimer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        this.loadOrders(true);
      }
    }, POLL_INTERVAL_MS);
  }

  private stopPolling(): void {
    if (this.pollTimer !== null) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
  }

  private detectNewOrders(orders: AdminOrder[]): void {
    if (this.knownOrderIds.size > 0) {
      const fresh = orders.filter((order) => !this.knownOrderIds.has(order.id));
      for (const order of fresh) {
        this.notifyNewOrder(order);
      }
    }
    for (const order of orders) {
      this.knownOrderIds.add(order.id);
    }
  }

  private notifyNewOrder(order: AdminOrder): void {
    this.toasts = [
      ...this.toasts,
      {
        id: order.id,
        customerName: order.customerName,
        sum: order.sum,
        createdAt: order.createdAt,
      },
    ];
    this.playSound();
    this.showBrowserNotification(order);
    setTimeout(() => this.dismissToast(order.id), TOAST_TTL_MS);
    this.cdr.markForCheck();
  }

  private showBrowserNotification(order: AdminOrder): void {
    if (
      typeof Notification === 'undefined' ||
      Notification.permission !== 'granted'
    ) {
      if (
        typeof Notification !== 'undefined' &&
        Notification.permission === 'default' &&
        !this.notificationPermissionRequested
      ) {
        this.notificationPermissionRequested = true;
        void Notification.requestPermission().then((permission) => {
          this.notificationsEnabled = permission === 'granted';
          if (permission === 'granted') {
            this.showBrowserNotification(order);
          }
          this.cdr.markForCheck();
        });
      }
      return;
    }
    try {
      new Notification(`Нове замовлення #${order.id}`, {
        body: `${order.customerName} · ${order.sum} ₴`,
      });
    } catch {
      // Notifications not available (e.g. headless/test env).
    }
  }

  private playSound(): void {
    try {
      const Ctor =
        window.AudioContext ??
        (window as unknown as Record<string, unknown>)[
          'webkitAudioContext'
        ];
      if (typeof Ctor !== 'function') {
        return;
      }
      this.audioContext ??= new (Ctor as typeof AudioContext)();
      if (this.audioContext.state === 'suspended') {
        void this.audioContext.resume().catch(() => undefined);
      }
      const context = this.audioContext;
      const startAt = context.currentTime;
      [523.25, 659.25, 783.99].forEach((frequency, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        const offset = index * 0.12;
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, startAt + offset);
        gain.gain.exponentialRampToValueAtTime(
          0.4,
          startAt + offset + 0.02
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          startAt + offset + 0.35
        );
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(startAt + offset);
        oscillator.stop(startAt + offset + 0.4);
      });
    } catch {
      // Audio not available (e.g. no user gesture yet, headless env).
    }
  }

  private closeAudio(): void {
    if (this.audioContext) {
      void this.audioContext.close().catch(() => undefined);
      this.audioContext = null;
    }
  }
}
