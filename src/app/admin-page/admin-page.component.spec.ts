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
});
