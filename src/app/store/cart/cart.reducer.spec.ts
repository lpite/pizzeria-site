import {
  addToCart,
  clearCart,
  removeOnePizza,
  removePizza,
  restoreCart,
} from './cart.actions';
import { CartPizza, CartStateInterface, cartReducer } from './cart.reducer';

describe('cartReducer (order creation flow: cart state)', () => {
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

  const emptyState: CartStateInterface = {
    totalCount: 0,
    totalPrice: 0,
    pizzas: [],
  };

  it('adds a new pizza to an empty cart', () => {
    const state = cartReducer(emptyState, addToCart(margherita));

    expect(state.pizzas.length).toBe(1);
    // Note: the reducer stores the dispatched action object as-is, so the
    // `type` field from the NgRx action ends up on the pizza entry.
    expect(state.pizzas[0]).toEqual(
      jasmine.objectContaining({ ...margherita, quantity: 1 })
    );
    expect(state.pizzas[0].id).toBe(margherita.id);
    expect(state.pizzas[0].quantity).toBe(1);
    expect(state.totalCount).toBe(1);
    expect(state.totalPrice).toBe(250);
  });

  it('increments quantity when the same pizza is added again', () => {
    const oneInCart = cartReducer(emptyState, addToCart(margherita));
    const twoInCart = cartReducer(oneInCart, addToCart(margherita));

    expect(twoInCart.pizzas.length).toBe(1);
    expect(twoInCart.pizzas[0].quantity).toBe(2);
    expect(twoInCart.totalCount).toBe(2);
    expect(twoInCart.totalPrice).toBe(500);
  });

  it('accumulates different pizzas for a multi-item order', () => {
    let state = cartReducer(emptyState, addToCart(margherita));
    state = cartReducer(state, addToCart(pepperoni));
    state = cartReducer(state, addToCart(margherita));

    expect(state.pizzas.length).toBe(2);
    expect(state.totalCount).toBe(3);
    expect(state.totalPrice).toBe(250 * 2 + 300);
    expect(state.pizzas.find((p) => p.id === 1)?.quantity).toBe(2);
    expect(state.pizzas.find((p) => p.id === 2)?.quantity).toBe(1);
  });

  it('removeOnePizza decrements quantity and totals', () => {
    let state = cartReducer(emptyState, addToCart(margherita));
    state = cartReducer(state, addToCart(margherita));

    state = cartReducer(state, removeOnePizza({ pizzaId: margherita.id }));

    expect(state.pizzas[0].quantity).toBe(1);
    expect(state.totalCount).toBe(1);
    expect(state.totalPrice).toBe(250);
  });

  it('removeOnePizza does nothing when quantity is 1', () => {
    const state = cartReducer(emptyState, addToCart(margherita));

    const next = cartReducer(state, removeOnePizza({ pizzaId: margherita.id }));

    expect(next.pizzas[0].quantity).toBe(1);
    expect(next.totalCount).toBe(1);
    expect(next.totalPrice).toBe(250);
  });

  it('removePizza removes the whole line and subtracts quantity * price', () => {
    let state = cartReducer(emptyState, addToCart(margherita));
    state = cartReducer(state, addToCart(margherita));
    state = cartReducer(state, addToCart(pepperoni));

    state = cartReducer(state, removePizza({ pizzaId: margherita.id }));

    expect(state.pizzas.length).toBe(1);
    expect(state.pizzas[0].id).toBe(pepperoni.id);
    expect(state.totalCount).toBe(1);
    expect(state.totalPrice).toBe(300);
  });

  it('clearCart resets the cart (used after a successful order)', () => {
    let state = cartReducer(emptyState, addToCart(margherita));
    state = cartReducer(state, addToCart(pepperoni));

    const cleared = cartReducer(state, clearCart());

    expect(cleared).toEqual(emptyState);
  });

  it('keeps an unknown action returning current state', () => {
    const state = cartReducer(emptyState, addToCart(margherita));

    const next = cartReducer(state, { type: '[Cart] Unknown' } as never);

    expect(next).toEqual(state);
  });

  it('restoreCart restores pizzas and recomputes totals', () => {
    const state = cartReducer(
      emptyState,
      restoreCart({
        pizzas: [
          { ...margherita, quantity: 2 },
          { ...pepperoni, quantity: 3 },
        ],
      })
    );

    expect(state.pizzas.length).toBe(2);
    expect(state.pizzas.find((p) => p.id === 1)?.quantity).toBe(2);
    expect(state.totalCount).toBe(5);
    expect(state.totalPrice).toBe(250 * 2 + 300 * 3);
  });

  it('restoreCart ignores stored totals and drops invalid entries', () => {
    const state = cartReducer(
      emptyState,
      restoreCart({
        pizzas: [
          // stale totals must not be trusted; row with bad price is dropped
          { ...margherita, quantity: 2, price: NaN },
          { ...pepperoni },
          { ...margherita, id: 3, quantity: 0 },
        ],
      })
    );

    expect(state.pizzas.length).toBe(2);
    // quantity 0 falls back to 1
    expect(state.pizzas.find((p) => p.id === 3)?.quantity).toBe(1);
    expect(state.pizzas.find((p) => p.id === 2)?.quantity).toBe(1);
    expect(state.totalCount).toBe(2);
    expect(state.totalPrice).toBe(300 + 250);
  });

  it('restoreCart strips stray fields leaked from dispatched actions', () => {
    const dirty = {
      ...margherita,
      quantity: 1,
      type: '[Cart Store] Add To Cart',
    };

    const state = cartReducer(emptyState, restoreCart({ pizzas: [dirty] }));

    expect(state.pizzas.length).toBe(1);
    expect(state.pizzas[0]).toEqual(margherita);
    expect('type' in state.pizzas[0]).toBe(false);
  });
});
