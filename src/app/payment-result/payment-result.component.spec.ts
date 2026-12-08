import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import {
  HttpClientTestingModule,
  HttpTestingController,
} from '@angular/common/http/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { of } from 'rxjs';
import { PaymentResultComponent } from './payment-result.component';

describe('PaymentResultComponent', () => {
  let component: PaymentResultComponent;
  let fixture: ComponentFixture<PaymentResultComponent>;
  let httpMock: HttpTestingController;
  let router: Router;
  let navigateSpy: jasmine.Spy;

  function setup(orderId: string | null) {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule, RouterTestingModule],
      declarations: [PaymentResultComponent],
      providers: [
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { queryParamMap: new Map(orderId ? [['orderId', orderId]] : []) },
          },
        },
      ],
    });
    fixture = TestBed.createComponent(PaymentResultComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    navigateSpy = spyOn(router, 'navigate').and.returnValue(
      Promise.resolve(true)
    );
  }

  afterEach(() => {
    httpMock.verify();
  });

  it('creates', () => {
    setup('1');
    expect(component).toBeTruthy();
  });

  it('navigates home without an order id', fakeAsync(() => {
    setup(null);
    fixture.detectChanges();
    tick();
    expect(navigateSpy).toHaveBeenCalledWith(['/']);
  }));

  it('navigates to the success page once the order is paid', fakeAsync(() => {
    setup('7');
    fixture.detectChanges();
    tick();

    const req = httpMock.expectOne('/api/order-status?orderId=7');
    req.flush({ id: 7, status: 'preparing', paymentStatus: 'paid', sum: 378 });
    tick();

    expect(navigateSpy).toHaveBeenCalledWith(['/payment/success']);
  }));

  it('navigates to the failure page when payment failed', fakeAsync(() => {
    setup('7');
    fixture.detectChanges();
    tick();

    const req = httpMock.expectOne('/api/order-status?orderId=7');
    req.flush({ id: 7, status: 'new', paymentStatus: 'failed', sum: 378 });
    tick();

    expect(navigateSpy).toHaveBeenCalledWith(['/payment/failed']);
  }));

  it('keeps polling while the payment is pending', fakeAsync(() => {
    setup('7');
    fixture.detectChanges();
    tick();

    httpMock.expectOne('/api/order-status?orderId=7').flush({
      id: 7,
      status: 'new',
      paymentStatus: 'unpaid',
      sum: 378,
    });
    tick();
    expect(navigateSpy).not.toHaveBeenCalled();

    tick(3000);
    httpMock.expectOne('/api/order-status?orderId=7').flush({
      id: 7,
      status: 'new',
      paymentStatus: 'paid',
      sum: 378,
    });
    tick();
    expect(navigateSpy).toHaveBeenCalledWith(['/payment/success']);
    fixture.destroy();
  }));
});
