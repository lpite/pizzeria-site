import { HttpClient } from '@angular/common/http';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { AppStateInterface } from '../types/appState.interface';
import { selectPizzas, selectTotalPrice } from '../store/cart/cart.selectors';
import { CartPizza } from '../store/cart/cart.reducer';
import { Router } from '@angular/router';
import { clearCart } from '../store/cart/cart.actions';
import { Pizzeria } from '../types/Pizzeria';
import { City, cityValidator } from '../types/City';
import { PopUpService } from '../select-city-popup/select-city-popup.service';
import { SelectOrderTypePopupService } from '../select-delivery-type-popup/select-delivery-type-popup.component.service';
import { AuthService } from '../auth/auth.service';
import { PaymentService } from '../payment/payment.service';
import type { CreateOrderResponse } from '../types/order';

@Component({
  standalone: false,
  selector: 'app-checkout-page',
  templateUrl: './checkout-page.component.html',
  styleUrls: ['./checkout-page.component.scss'],
})
export class CheckoutPageComponent implements OnInit {
  checkOutForm = this.formBuilder.group({
    name: ['', Validators.required],
    phoneNumber: [
      '+380',
      [Validators.required, Validators.pattern(/\+380\d{3}\d{2}\d{2}\d{2}/gi)],
    ],
    promoCode: [''],
    paymentMethod: ['credit'],
  });
  pizzas$: Observable<CartPizza[]> = this.store.select(selectPizzas);
  cartTotalPrice$: Observable<number> = this.store.select(selectTotalPrice);

  discountPercentage: number = 0;
  math = Math;
  selectedCity!: City;


  constructor(
    private formBuilder: FormBuilder,
    private http: HttpClient,
    private store: Store<AppStateInterface>,
    private router: Router,
    private selectCityPopupService: PopUpService,
    public selectOrderTypePopupService: SelectOrderTypePopupService,
    private authService: AuthService,
    private paymentService: PaymentService
  ) {}

  showPopupSelectOrderType() {
    this.selectOrderTypePopupService.open();

  }

  ngOnInit(): void {
    this.cartTotalPrice$.subscribe((cartTotalPrice) => {
      if (!cartTotalPrice) {
        this.router.navigate(['/']);
      }
    });
    this.selectCityPopupService.getSelectedCity().subscribe((city) => {
      this.selectedCity = city;
    });
  }

  checkPromoCode(): void {
    if (this.checkOutForm.value.promoCode?.length) {
      this.http
        .get<{ valid: boolean; percentage: number }>(
          `/api/promocode/?promocode=${this.checkOutForm.value.promoCode}`
        )
        .subscribe({
          next: ({ valid, percentage }) => {
            if (!valid) {
              alert('Такого промокоду не існує!');
            } else {
              this.checkOutForm.controls.promoCode.disable();
              this.discountPercentage = percentage;
              alert('Промокод успішно використано!');
            }
          },
        });
    }
  }

  async createOrder(): Promise<void> {
    if (this.checkOutForm.valid) {
      const paymentMethod =
        this.checkOutForm.value.paymentMethod === 'cash' ? 'cash' : 'credit';

      let pizzeriaId: number | null = null;
      this.selectOrderTypePopupService.getSelectedPizzeria().subscribe((pizzeria) => {
        if (pizzeria && pizzeria.id) {
          pizzeriaId = pizzeria.id;
        }
      });

      const orderObject: any = {
        paymentMethod,
        pizzeriaId,
        pizzas: [],
        promocode: this.checkOutForm.getRawValue().promoCode || '',
        customer: {
          name: this.checkOutForm.value.name,
          phoneNumber: this.checkOutForm.value.phoneNumber,
        },
      };
      this.pizzas$.subscribe((pizzas) => {
        orderObject.pizzas = pizzas;
      });
      await this.authService.ensureAnonymousSession();
      this.http
        .post<CreateOrderResponse>('/api/order/', orderObject, {
          withCredentials: true,
        })
        .subscribe((response) => {
          if (!response.success) {
            alert('Не вдалося створити замовлення. Спробуйте ще раз.');
            return;
          }
          if (response.payment) {
            this.store.dispatch(clearCart());
            this.paymentService.submitLiqpayForm(response.payment);
            return;
          }
          alert('Замовлення створено успішно!');
          this.store.dispatch(clearCart());
          this.router.navigate(['/']);
        });
    } else {
      alert('Заповніть форму!');
    }
  }

  validateInput(inputName: string): boolean {
    const isInvalid = this.checkOutForm.get(inputName)?.invalid;
    const isTouched = this.checkOutForm.get(inputName)?.touched;
    const isDirty = this.checkOutForm.get(inputName)?.dirty;
    if (isInvalid && (isTouched || isDirty)) {
      return true;
    }
    return false;
  }
}
