import { Component, OnInit } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from '../auth/auth.service';

interface OrderPizza {
  id: number;
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  id: number;
  sum: number;
  paymentMethod: string;
  createdAt: string;
  pizzas: OrderPizza[];
}

@Component({
  standalone: false,
  selector: 'app-profile-page',
  templateUrl: './profile-page.component.html',
  styleUrls: ['./profile-page.component.scss'],
})
export class ProfilePageComponent implements OnInit {
  orders: Order[] = [];
  isLoading = true;

  constructor(
    private http: HttpClient,
    private authService: AuthService
  ) {}

  async ngOnInit(): Promise<void> {
    await this.authService.ensureAnonymousSession();
    this.http.get<Order[]>('/api/orders/', { withCredentials: true }).subscribe({
      next: (orders) => {
        this.orders = orders;
        this.isLoading = false;
      },
      error: () => {
        this.isLoading = false;
      },
    });
  }
}