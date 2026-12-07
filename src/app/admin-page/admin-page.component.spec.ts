import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { FormsModule } from '@angular/forms';
import { AdminPageComponent } from './admin-page.component';
import type { AdminOrder } from '../types/order';

const mockOrder: AdminOrder = {
  id: 1,
  customerName: 'Test',
  customerPhone: '+380991112233',
  sum: 378,
  paymentMethod: 'cash',
  status: 'new',
  userId: 'user-1',
  createdAt: '2026-12-07T15:05:45.524Z',
  pizzas: [],
};

describe('AdminPageComponent', () => {
  let component: AdminPageComponent;
  let fixture: ComponentFixture<AdminPageComponent>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, FormsModule],
      declarations: [AdminPageComponent],
    });
    fixture = TestBed.createComponent(AdminPageComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('creates and shows the password gate when not authorized', () => {
    expect(component).toBeTruthy();
    expect(component.authorized).toBe(false);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.admin-login')).toBeTruthy();
  });

  it('loads orders after login and sends the password header', () => {
    component.password = 'secret';
    component.login();

    const req = httpMock.expectOne('/api/admin/orders/');
    expect(req.request.headers.get('x-admin-password')).toBe('secret');
    req.flush([mockOrder]);

    expect(component.orders.length).toBe(1);
    expect(component.authorized).toBe(true);
  });

  it('shows the gate again on 403', () => {
    component.password = 'wrong';
    component.login();

    const req = httpMock.expectOne('/api/admin/orders/');
    req.flush({ error: 'Forbidden' }, { status: 403, statusText: 'Forbidden' });

    expect(component.authorized).toBe(false);
    expect(component.error).toContain('пароль');
  });

  it('updates an order status and rolls back on error', () => {
    component.password = 'secret';
    component.login();
    httpMock.expectOne('/api/admin/orders/').flush([mockOrder]);
    expect(component.orders[0].status).toBe('new');

    component.setStatus(component.orders[0], 'preparing');
    const req = httpMock.expectOne('/api/admin/update-order/');
    expect(req.request.method).toBe('PATCH');
    expect(req.request.headers.get('x-admin-password')).toBe('secret');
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
});
