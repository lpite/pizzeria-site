import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';
import { ORDER_STATUS_LABELS, type Order } from '../types/order';

@Component({
  standalone: false,
  selector: 'app-profile-page',
  templateUrl: './profile-page.component.html',
  styleUrls: ['./profile-page.component.scss'],
})
export class ProfilePageComponent implements OnInit {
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
      return;
    }
    this.http.get<Order[]>('/api/orders/', { withCredentials: true }).subscribe({
      next: (orders) => {
        this.orders = orders;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading = false;
        this.hasError = true;
      },
    });
  }
}
