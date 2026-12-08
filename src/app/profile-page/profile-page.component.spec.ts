import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ProfilePageComponent } from './profile-page.component';
import { AuthService } from '../auth/auth.service';
import type { Order } from '../types/order';

const mockOrder: Order = {
  id: 1,
  sum: 378,
  paymentMethod: 'cash',
  status: 'new',
  createdAt: '2026-12-07T15:05:45.524Z',
  pizzas: [],
};

describe('ProfilePageComponent', () => {
  let component: ProfilePageComponent;
  let fixture: ComponentFixture<ProfilePageComponent>;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      declarations: [ProfilePageComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        {
          provide: AuthService,
          useValue: { ensureAnonymousSession: () => Promise.resolve() },
        },
      ],
    });
    fixture = TestBed.createComponent(ProfilePageComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    fixture.destroy();
    httpMock.verify();
  });

  it('creates and loads orders on init', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/orders/');
    req.flush([mockOrder]);
    fixture.detectChanges();

    expect(component.orders.length).toBe(1);
    expect(component.isLoading).toBe(false);
  });

  it('reloads orders when the window regains focus', async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    httpMock.expectOne('/api/orders/').flush([mockOrder]);
    fixture.detectChanges();
    expect(component.orders[0].status).toBe('new');

    window.dispatchEvent(new Event('focus'));
    await fixture.whenStable();

    const req = httpMock.expectOne('/api/orders/');
    req.flush([{ ...mockOrder, status: 'delivering' }]);
    fixture.detectChanges();

    expect(component.orders[0].status).toBe('delivering');
  });

  it('does not reload while the initial load is still in flight', async () => {
    fixture.detectChanges();
    await fixture.whenStable();

    // Initial request still pending: focus must not trigger a second one.
    window.dispatchEvent(new Event('focus'));
    await fixture.whenStable();

    httpMock.expectOne('/api/orders/');
    httpMock.verify();
  });
});
