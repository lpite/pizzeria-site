import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';
import { provideZoneChangeDetection } from '@angular/core';

import { AppModule } from './app/app.module';
import { provideState, provideStore } from '@ngrx/store';
import { filterReducer } from './app/store/filter.reducer';

platformBrowserDynamic()
  .bootstrapModule(AppModule, {
    // Angular 22 boots NgModule apps zoneless (NoopNgZone) by default, which
    // disables automatic change detection for manual subscriptions.
    // Opt back into Zone.js-based change detection.
    applicationProviders: [provideZoneChangeDetection()],
  })
  .catch((err) => console.error(err));
