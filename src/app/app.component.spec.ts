import { NO_ERRORS_SCHEMA } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Store } from '@ngrx/store';
import { of } from 'rxjs';
import { AppComponent } from './app.component';
import { AuthService } from './auth/auth.service';
import { CartStorageService } from './store/cart/cart-storage.service';
import { PopUpService } from './select-city-popup/select-city-popup.service';

describe('AppComponent', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [RouterTestingModule],
      declarations: [AppComponent],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        {
          provide: AuthService,
          useValue: { ensureAnonymousSession: () => Promise.resolve() },
        },
        {
          provide: Store,
          useValue: { select: () => of(null), dispatch: () => {} },
        },
        {
          provide: CartStorageService,
          useValue: { load: () => null, save: () => {} },
        },
      ],
    })
  );

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the app wrapper', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.wrapper')).toBeTruthy();
  });

  it('opens the city popup when no city is stored', () => {
    localStorage.removeItem('city');
    const popupService = TestBed.inject(PopUpService);
    const openSpy = spyOn(popupService, 'open');

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(openSpy).toHaveBeenCalled();
    fixture.destroy();
  });

  it('does not open the city popup when a city is stored', () => {
    localStorage.setItem(
      'city',
      JSON.stringify({ id: 1, name: 'Київ', pizzerias_quantity: '1' })
    );
    const popupService = TestBed.inject(PopUpService);
    const openSpy = spyOn(popupService, 'open');

    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    expect(openSpy).not.toHaveBeenCalled();
    fixture.destroy();
    localStorage.removeItem('city');
  });

  it('does not open the city popup on the admin page', () => {
    localStorage.removeItem('city');
    window.history.replaceState({}, '', '/admin');
    const popupService = TestBed.inject(PopUpService);
    const openSpy = spyOn(popupService, 'open');

    try {
      const fixture = TestBed.createComponent(AppComponent);
      fixture.detectChanges();

      expect(openSpy).not.toHaveBeenCalled();
      fixture.destroy();
    } finally {
      window.history.replaceState({}, '', '/');
    }
  });
});
