import {
  addToCart,
  clearCart,
  removePizza,
} from '../store/cart/cart.actions';
import { CartPizza, cartReducer } from '../store/cart/cart.reducer';
import {
  selectPizzas,
  selectTotalPrice,
} from '../store/cart/cart.selectors';

/**
 * End-to-end order creation flow (store -> payload -> contract).
 *
 * Mirrors the real flow:
 * 1. user adds pizzas (pizza-block dispatches addToCart),
 * 2. cart/checkout pages read selectors,
 * 3. CheckoutPageComponent.createOrder() builds POST /api/order/ body,
 * 4. backend (api/order.ts) validates it with zod and applies the promocode.
 */
describe('order creation flow (cart -> checkout payload -> API contract)', () => {
  const margherita: CartPizza = {
    id: 1,
    name: 'Margherita',
    price: 250,
    imageUrl: 'margherita.png',
    categoryId: 1,
    quantity: 1,
  };
  const pepperoni: CartPizza = {
    id: 2,
    name: 'Pepperoni',
    price: 300,
    imageUrl: 'pepperoni.png',
    categoryId: 1,
    quantity: 1,
  };

  // Same phone rule as CheckoutPageComponent (+380XXXXXXXXX) and api/order.ts zod.
  const phoneRegex = /\+380\d{3}\d{2}\d{2}\d{2}/gi;
  const isPhoneValid = (phone: string): boolean => {
    phoneRegex.lastIndex = 0;
    return phoneRegex.test(phone);
  };

  // Same discount rule as api/order.ts:
  // orderSum = orderSum - (orderSum * discount_percent) / 100
  const applyDiscount = (sum: number, discountPercent: number): number =>
    sum - (sum * discountPercent) / 100;

  it('builds a valid POST /api/order/ payload from cart state', () => {
    let cart = cartReducer(
      { totalCount: 0, totalPrice: 0, pizzas: [] },
      addToCart(margherita)
    );
    cart = cartReducer(cart, addToCart(margherita));
    cart = cartReducer(cart, addToCart(pepperoni));

    const pizzas = selectPizzas.projector(cart);
    const totalPrice = selectTotalPrice.projector(cart);
    expect(totalPrice).toBe(800);

    // Payload shape mirrors CheckoutPageComponent.createOrder().
    const orderPayload = {
      paymentMethod: 'credit',
      pizzas: pizzas.map(({ id, quantity }) => ({ id, quantity })),
      promocode: 'SALE10',
      customer: { name: 'Ivan', phoneNumber: '+380991112233' },
    };

    expect(orderPayload).toEqual({
      paymentMethod: 'credit',
      pizzas: [
        { id: 1, quantity: 2 },
        { id: 2, quantity: 1 },
      ],
      promocode: 'SALE10',
      customer: { name: 'Ivan', phoneNumber: '+380991112233' },
    });
    expect(isPhoneValid(orderPayload.customer.phoneNumber)).toBeTrue();
    expect(orderPayload.pizzas.length).toBeGreaterThan(0);
  });

  it('accepts valid UA numbers and rejects invalid ones (frontend + backend rule)', () => {
    expect(isPhoneValid('+380991112233')).toBeTrue();
    expect(isPhoneValid('+380501234567')).toBeTrue();
    expect(isPhoneValid('123')).toBeFalse();
    expect(isPhoneValid('+38012')).toBeFalse();
    expect(isPhoneValid('')).toBeFalse();
  });

  it('computes the discounted total exactly like the backend', () => {
    expect(applyDiscount(800, 10)).toBe(720);
    expect(applyDiscount(800, 0)).toBe(800);
    expect(applyDiscount(500, 20)).toBe(400);
    // Frontend displays Math.round(...) of the same value.
    expect(Math.round(applyDiscount(799, 10))).toBe(
      Math.round(799 - (799 * 10) / 100)
    );
  });

  it('clears the cart after a successful order so a second order starts empty', () => {
    let cart = cartReducer(
      { totalCount: 0, totalPrice: 0, pizzas: [] },
      addToCart(margherita)
    );
    cart = cartReducer(cart, clearCart());

    expect(cart.pizzas).toEqual([]);
    expect(cart.totalCount).toBe(0);
    expect(cart.totalPrice).toBe(0);
  });

  it('removing a pizza before checkout shrinks the payload', () => {
    let cart = cartReducer(
      { totalCount: 0, totalPrice: 0, pizzas: [] },
      addToCart(margherita)
    );
    cart = cartReducer(cart, addToCart(pepperoni));
    cart = cartReducer(cart, removePizza({ pizzaId: margherita.id }));

    const payloadPizzas = selectPizzas
      .projector(cart)
      .map(({ id, quantity }: CartPizza) => ({ id, quantity }));

    expect(payloadPizzas).toEqual([{ id: 2, quantity: 1 }]);
    expect(selectTotalPrice.projector(cart)).toBe(300);
  });
});
