import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { Store } from '@ngrx/store';
import { PopUpService } from './select-city-popup/select-city-popup.service';
import { cityValidator } from './types/City';
import { AuthService } from './auth/auth.service';
import { AppStateInterface } from './types/appState.interface';
import { restoreCart } from './store/cart/cart.actions';
import { selectFeature as selectCart } from './store/cart/cart.selectors';
import { CartStorageService } from './store/cart/cart-storage.service';

@Component({
  standalone: false,
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss'],
})
export class AppComponent implements OnInit, OnDestroy {
  private cartSubscription?: Subscription;

  constructor(
    private selectCityPopupService: PopUpService,
    private authService: AuthService,
    private store: Store<AppStateInterface>,
    private cartStorage: CartStorageService
  ) {}
  ngOnInit(): void {
    try {
      const raw = localStorage.getItem('city');
      if (raw) {
        const savedCity = cityValidator.parse(JSON.parse(raw));
        if (savedCity) {
          this.selectCityPopupService.selectCity(savedCity);
        }
      }
    } catch {
      // ignore invalid stored city
    }
    const savedPizzas = this.cartStorage.load();
    if (savedPizzas?.length) {
      this.store.dispatch(restoreCart({ pizzas: savedPizzas }));
    }
    this.cartSubscription = this.store
      .select(selectCart)
      .subscribe((cart) => this.cartStorage.save(cart));
    void this.authService.ensureAnonymousSession();
  }

  ngOnDestroy(): void {
    this.cartSubscription?.unsubscribe();
  }
}
