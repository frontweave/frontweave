import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import type { PlatformProps } from '@demo/platform';
import { defineAngularApp } from 'mfe-flow/angular';
import { BillingAppComponent } from './billing-app.component';
import { billingRoutes } from './billing.routes';

export default defineAngularApp<PlatformProps>(BillingAppComponent, {
	providers: [provideZonelessChangeDetection(), provideRouter(billingRoutes, withComponentInputBinding())],
});
