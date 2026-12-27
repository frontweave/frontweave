import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import type { RemoteProps } from 'mfe-flow';
import { defineAngularApp } from 'mfe-flow/angular';
import { BillingAppComponent } from './billing-app.component';
import { billingRoutes } from './billing.routes';

export default defineAngularApp<RemoteProps<'billing', 'App'>>(BillingAppComponent, {
	providers: [provideZonelessChangeDetection(), provideRouter(billingRoutes, withComponentInputBinding())],
});
