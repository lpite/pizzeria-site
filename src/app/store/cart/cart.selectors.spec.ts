import { AppStateInterface } from '../../types/appState.interface';
import { CartPizza, CartStateInterface } from './cart.reducer';
import {
  selectFeature,
  selectPizzas,
  selectPizzaQuantity,
  selectTotalCount,
  selectTotalPrice,
} from './cart.selectors';

describe('cart selectors (order creation flow)', () => {
  const pizzas: CartPizza[] = [
    {
      id: 1,
      name: 'Margherita',
      price: 250,
      imageUrl: 'margherita.png',
      categoryId: 1,
      quantity: 2,
    },
    {
      id: 2,
      name: 'Pepperoni',
      price: 300,
      imageUrl: 'pepperoni.png',
      categoryId: 1,
      quantity: 1,
    },
  ];

  const cart: CartStateInterface = {
    totalCount: 3,
    totalPrice: 800,
    pizzas,
  };

  const state: AppStateInterface = {
    cart,
    filters: { categoryId: 0, sortById: 0 } as never,
  };

  it('selectFeature returns the cart slice', () => {
    expect(selectFeature(state)).toBe(cart);
  });

  it('selectPizzas returns lines used to build the order payload', () => {
    expect(selectPizzas.projector(cart)).toBe(pizzas);
  });

  it('selectTotalCount returns the total quantity shown in cart/checkout', () => {
    expect(selectTotalCount.projector(cart)).toBe(3);
  });

  it('selectTotalPrice returns the sum sent to the order page', () => {
    expect(selectTotalPrice.projector(cart)).toBe(800);
  });

  it('selectPizzaQuantity returns quantity for a pizza in the cart', () => {
    expect(selectPizzaQuantity({ id: 1 }).projector(cart)).toBe(2);
  });

  it('selectPizzaQuantity returns undefined for a pizza not in the cart', () => {
    expect(selectPizzaQuantity({ id: 999 }).projector(cart)).toBeUndefined();
  });
});
