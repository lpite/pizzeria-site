import { ComponentFixture, TestBed } from '@angular/core/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { RouterTestingModule } from '@angular/router/testing';
import { MockStore, provideMockStore } from '@ngrx/store/testing';

import { clearCart } from '../store/cart/cart.actions';
import { CartPizza } from '../store/cart/cart.reducer';
import {
  selectPizzas,
  selectTotalCount,
  selectTotalPrice,
} from '../store/cart/cart.selectors';
import { CartPageComponent } from './cart-page.component';

describe('CartPageComponent (order creation flow: cart step)', () => {
  let component: CartPageComponent;
  let fixture: ComponentFixture<CartPageComponent>;
  let store: MockStore;

  const mockPizzas: CartPizza[] = [
    {
      id: 1,
      name: 'Margherita',
      price: 250,
      imageUrl: 'margherita.png',
      categoryId: 1,
      quantity: 2,
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [CartPageComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        provideMockStore({
          initialState: {
            cart: { pizzas: mockPizzas, totalCount: 2, totalPrice: 500 },
            filters: { categoryId: 0, sortById: 0 },
          },
        }),
      ],
    });

    store = TestBed.inject(MockStore);
    store.overrideSelector(selectPizzas, mockPizzas);
    store.overrideSelector(selectTotalCount, 2);
    store.overrideSelector(selectTotalPrice, 500);
    store.refreshState();
    spyOn(store, 'dispatch');

    fixture = TestBed.createComponent(CartPageComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('selects pizzas, count and total price for the order', (done) => {
    component.pizzas$.subscribe((pizzas) => {
      expect(pizzas).toEqual(mockPizzas);
      done();
    });
    component.totalCount$.subscribe((count) => expect(count).toBe(2));
    component.totalPrice$.subscribe((price) => expect(price).toBe(500));
  });

  it('dispatches clearCart when the cart is cleared', () => {
    component.clearCart();

    expect(store.dispatch).toHaveBeenCalledWith(clearCart());
  });
});
