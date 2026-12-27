import type { Routes } from '@angular/router';
import { BillingDetailPageComponent } from './billing-detail-page.component';
import { BillingListPageComponent } from './billing-list-page.component';
import { BillingNotFoundPageComponent } from './billing-not-found-page.component';

export const billingRoutes: Routes = [
	{ path: '', component: BillingListPageComponent },
	{ path: ':id', component: BillingDetailPageComponent },
	{ path: '**', component: BillingNotFoundPageComponent },
];
