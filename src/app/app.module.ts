import { NgModule, isDevMode } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { StoreModule } from '@ngrx/store';
import { StoreDevtoolsModule } from '@ngrx/store-devtools';

import { PizzaBlockComponent } from './pizza-block/pizza-block.component';
import { FiltersBlockComponent } from './filters-block/filters-block.component';

import { filterReducer } from './store/filter.reducer';
import { CartPageComponent } from './cart-page/cart-page.component';
import { MainPageComponent } from './main-page/main-page.component';
import { HeaderComponent } from './header/header.component';
import { cartReducer } from './store/cart/cart.reducer';
import { PizzaCartBlockComponent } from './pizza-cart-block/pizza-cart-block.component';
import { ContactFormComponent } from './contact-form/contact-form.component';
import { FooterComponent } from './footer/footer.component';
import { AboutPageComponent } from './about-page/about-page.component';
import { ContactPageComponent } from './contact-page/contact-page.component';
import { OurTeamPageComponent } from './our-team-page/our-team-page.component';
import { CheckoutPageComponent } from './checkout-page/checkout-page.component';
import { ProfilePageComponent } from './profile-page/profile-page.component';
import { AdminPageComponent } from './admin-page/admin-page.component';
import { PaymentResultComponent } from './payment-result/payment-result.component';
import { PaymentSuccessComponent } from './payment-success/payment-success.component';
import { PaymentFailedComponent } from './payment-failed/payment-failed.component';
import { SelectCityPopupComponent } from './select-city-popup/select-city-popup.component';
import { SelectDeliveryTypePopupComponent } from './select-delivery-type-popup/select-delivery-type-popup.component';

@NgModule({
  declarations: [
    AppComponent,
    PizzaBlockComponent,
    FiltersBlockComponent,
    CartPageComponent,
    MainPageComponent,
    HeaderComponent,
    PizzaCartBlockComponent,
    ContactFormComponent,
    FooterComponent,
    AboutPageComponent,
    ContactPageComponent,
    OurTeamPageComponent,
    CheckoutPageComponent,
    ProfilePageComponent,
    AdminPageComponent,
    PaymentResultComponent,
    PaymentSuccessComponent,
    PaymentFailedComponent,
    SelectCityPopupComponent,
    SelectDeliveryTypePopupComponent,
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    StoreModule.forRoot({ filters: filterReducer, cart: cartReducer }),
    StoreDevtoolsModule.instrument({
      maxAge: 25, // Retains last 25 states
      logOnly: !isDevMode(), // Restrict extension to log-only mode
      autoPause: true, // Pauses recording actions and state changes when the extension window is not open
      trace: false, //  If set to true, will include stack trace for every dispatched action, so you can see it in trace tab jumping directly to that part of code
      traceLimit: 75, // maximum stack trace frames to be stored (in case trace option was provided as true)
    }),
  ],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
