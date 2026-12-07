import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { provideMockStore } from '@ngrx/store/testing';

import { FiltersBlockComponent } from './filters-block.component';

describe('FiltersBlockComponent', () => {
  let component: FiltersBlockComponent;
  let fixture: ComponentFixture<FiltersBlockComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [FiltersBlockComponent],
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
    fixture = TestBed.createComponent(FiltersBlockComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
