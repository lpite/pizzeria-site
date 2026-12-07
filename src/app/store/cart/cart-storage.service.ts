import { Injectable } from '@angular/core';
import { CartPizza, CartStateInterface } from './cart.reducer';

const CART_STORAGE_KEY = 'cart';

@Injectable({ providedIn: 'root' })
export class CartStorageService {
  load(): CartPizza[] | null {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return null;
      }
      return parsed as CartPizza[];
    } catch {
      return null;
    }
  }

  save(state: CartStateInterface): void {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(state.pizzas));
    } catch {
      // ignore quota / private-mode errors
    }
  }

  clear(): void {
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}
