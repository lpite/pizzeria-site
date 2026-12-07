import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideMockStore } from '@ngrx/store/testing';

import { PizzaCartBlockComponent } from './pizza-cart-block.component';

describe('PizzaCartBlockComponent', () => {
  let component: PizzaCartBlockComponent;
  let fixture: ComponentFixture<PizzaCartBlockComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [PizzaCartBlockComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        provideMockStore({
          initialState: {
            cart: { pizzas: [], totalCount: 0, totalPrice: 0 },
            filters: { categoryId: 0, sortById: 0 },
          },
        }),
      ],
    });
    fixture = TestBed.createComponent(PizzaCartBlockComponent);
    component = fixture.componentInstance;
    component.pizza = {
      id: 1,
      name: 'Margherita',
      price: 250,
      imageUrl: 'margherita.png',
      categoryId: 1,
      quantity: 2,
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
