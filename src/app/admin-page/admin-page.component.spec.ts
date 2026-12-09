import {
  ComponentFixture,
  TestBed,
  discardPeriodicTasks,
  fakeAsync,
  tick,
} from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';
import { AdminPageComponent } from './admin-page.component';
import { AuthService } from '../auth/auth.service';
import type { AdminOrder } from '../types/order';
import type { Pizza } from '../types/Pizza';

const mockOrder: AdminOrder = {
  id: 1,
  customerName: 'Test',
  customerPhone: '+380991112233',
  sum: 378,
  paymentMethod: 'cash',
  paymentStatus: 'unpaid',
  status: 'new',
  pizzeriaId: null,
  pizzeriaAddress: null,
  cityName: null,
  userId: 'user-1',
  createdAt: '2026-12-07T15:05:45.524Z',
  pizzas: [],
};

const mockPizza: Pizza = {
  id: 1,
  name: 'Margherita',
  price: 250,
  imageUrl: 'margherita.jpg',
  inFuture: false,
  categoryId: 1,
};

describe('AdminPageComponent', () => {
  let component: AdminPageComponent;
  let fixture: ComponentFixture<AdminPageComponent>;
  let httpMock: HttpTestingController;
  let getSessionUser: jasmine.Spy;

  beforeEach(() => {
    getSessionUser = jasmine.createSpy('getSessionUser');
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, FormsModule],
      declarations: [AdminPageComponent],
      providers: [{ provide: AuthService, useValue: { getSessionUser } }],
    });
    fixture = TestBed.createComponent(AdminPageComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });


  function openCount(): number {
    return (httpMock as unknown as { open: unknown[] }).open.length;
  }

  afterEach(() => {
    fixture.destroy();
    httpMock.verify();
  });

  it('creates and shows the Google login gate when not signed in', async () => {
    getSessionUser.and.resolveTo(null);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(component.authorized).toBe(false);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Google');
  });

  it('loads orders for a signed-in non-anonymous user', async () => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/admin/orders/');
    req.flush([mockOrder]);

    expect(component.orders.length).toBe(1);
    expect(component.authorized).toBe(true);
  });

  it('shows the gate again on 403', async () => {
    getSessionUser.and.resolveTo({
      id: 'user-1',
      email: 'stranger@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/admin/orders/');
    req.flush({ error: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

    expect(component.authorized).toBe(false);
    expect(component.error).toContain('Google');
  });

  it('updates an order status and rolls back on error', async () => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    await fixture.whenStable();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    expect(component.orders[0].status).toBe('new');

    component.setStatus(component.orders[0], 'preparing');
    const req = httpMock.expectOne('/api/admin/update-order/');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ id: 1, status: 'preparing' });
    req.flush({ id: 1, status: 'preparing' });
    expect(component.orders[0].status).toBe('preparing');

    component.setStatus(component.orders[0], 'done');
    const failing = httpMock.expectOne('/api/admin/update-order/');
    failing.flush(
      { error: 'Invalid request' },
      { status: 400, statusText: 'Bad Request' }
    );
    expect(component.orders[0].status).toBe('preparing');
  });

  it('polls for orders and toasts on a new arrival', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();
    expect(component.toasts.length).toBe(0);

    tick(10000);
    httpMock
      .expectOne('/api/admin/orders/')
      .flush([{ ...mockOrder }, { ...mockOrder, id: 2 }]);
    tick();
    expect(component.toasts.length).toBe(1);
    expect(component.toasts[0].id).toBe(2);

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('does not toast for already known orders', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    tick(10000);
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();
    expect(component.toasts.length).toBe(0);

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('dismisses a toast on click', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    tick(10000);
    httpMock
      .expectOne('/api/admin/orders/')
      .flush([{ ...mockOrder }, { ...mockOrder, id: 3 }]);
    tick();
    expect(component.toasts.length).toBe(1);

    component.dismissToast(3);
    expect(component.toasts.length).toBe(0);

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('loads pizzas on first switch to the pizzas tab', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    component.selectTab('pizzas');
    const req = httpMock.expectOne('/api/admin/pizzas');
    expect(req.request.method).toBe('GET');
    req.flush([mockPizza]);
    tick();

    expect(component.pizzas.length).toBe(1);
    expect(component.pizzas[0].name).toBe('Margherita');

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('does not reload pizzas when switching tabs again', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    component.selectTab('pizzas');
    httpMock.expectOne('/api/admin/pizzas').flush([mockPizza]);
    tick();

    component.selectTab('orders');
    component.selectTab('pizzas');
    tick();
    httpMock.expectNone('/api/admin/pizzas');
    expect(component.pizzas.length).toBe(1);
    expect(component.pizzasLoaded).toBe(true);

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('creates a pizza from the editor form', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    component.selectTab('pizzas');
    httpMock.expectOne('/api/admin/pizzas').flush([]);
    tick();

    component.startCreate();
    expect(component.editingPizza).not.toBeNull();
    if (!component.editingPizza) {
      throw new Error('expected an editing draft');
    }
    component.editingPizza.name = 'Diablo';
    component.editingPizza.price = 279;
    component.editingPizza.categoryId = 1;
    component.savePizza();

    const req = httpMock.expectOne('/api/admin/pizzas');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      name: 'Diablo',
      price: 279,
      imageUrl: '',
      inFuture: false,
      categoryId: 1,
    });
    req.flush({
      id: 5,
      name: 'Diablo',
      price: 279,
      imageUrl: '',
      inFuture: false,
      categoryId: 1,
    });
    tick();

    expect(component.pizzas.length).toBe(1);
    expect(component.pizzas[0].name).toBe('Diablo');
    expect(component.editingPizza).toBeNull();

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('updates a pizza and closes the editor on save', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    component.selectTab('pizzas');
    httpMock.expectOne('/api/admin/pizzas').flush([mockPizza]);
    tick();

    component.startEdit(component.pizzas[0]);
    expect(component.editingPizza).not.toBeNull();
    if (component.editingPizza) {
      component.editingPizza.price = 299;
    }
    component.savePizza();

    const req = httpMock.expectOne('/api/admin/pizzas/1');
    expect(req.request.method).toBe('PATCH');
    req.flush({ ...mockPizza, price: 299 });
    tick();

    expect(component.pizzas[0].price).toBe(299);
    expect(component.editingPizza).toBeNull();

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('deletes a pizza after confirmation', fakeAsync(() => {
    spyOn(window, 'confirm').and.returnValue(true);
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    component.selectTab('pizzas');
    httpMock.expectOne('/api/admin/pizzas').flush([mockPizza]);
    tick();
    expect(component.pizzas.length).toBe(1);

    component.deletePizza(component.pizzas[0]);

    const req = httpMock.expectOne('/api/admin/pizzas/1');
    expect(req.request.method).toBe('DELETE');
    req.flush({ id: 1 });
    tick();

    expect(component.pizzas.length).toBe(0);
    expect(window.confirm).toHaveBeenCalled();

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('does not delete without confirmation', fakeAsync(() => {
    spyOn(window, 'confirm').and.returnValue(false);
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    component.selectTab('pizzas');
    httpMock.expectOne('/api/admin/pizzas').flush([mockPizza]);
    tick();

    component.deletePizza(component.pizzas[0]);
    tick();

    httpMock.expectNone('/api/admin/pizzas/1');
    expect(component.pizzas.length).toBe(1);

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('validates the pizza form before saving', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    component.selectTab('pizzas');
    httpMock.expectOne('/api/admin/pizzas').flush([]);
    tick();

    component.startCreate();
    component.savePizza();
    tick();

    expect(component.pizzaError).toBeTruthy();
    expect(component.editingPizza).not.toBeNull();
    httpMock.expectNone('/api/admin/pizzas');

    discardPeriodicTasks();
    fixture.destroy();
  }));

  it('shows an error when the pizzas list fails to load', fakeAsync(() => {
    getSessionUser.and.resolveTo({
      id: 'admin-1',
      email: 'boss@example.com',
      isAnonymous: false,
    });
    fixture.detectChanges();
    tick();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    tick();

    component.selectTab('pizzas');
    const req = httpMock.expectOne('/api/admin/pizzas');
    req.flush('error', { status: 500, statusText: 'Server Error' });
    tick();

    expect(component.pizzasError).toBeTruthy();
    expect(component.pizzasLoaded).toBe(false);

    discardPeriodicTasks();
    fixture.destroy();
  }));
});
