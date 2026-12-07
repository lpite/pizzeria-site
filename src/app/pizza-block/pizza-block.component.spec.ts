import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideMockStore } from '@ngrx/store/testing';

import { PizzaBlockComponent } from './pizza-block.component';

describe('PizzaBlockComponent', () => {
  let component: PizzaBlockComponent;
  let fixture: ComponentFixture<PizzaBlockComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [PizzaBlockComponent],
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
    fixture = TestBed.createComponent(PizzaBlockComponent);
    component = fixture.componentInstance;
    component.pizza = {
      id: 1,
      name: 'Margherita',
      price: 250,
      imageUrl: 'margherita.png',
      categoryId: 1,
    };
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
