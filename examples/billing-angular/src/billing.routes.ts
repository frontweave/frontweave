import type { Routes } from '@angular/router';
import { billingAccessGuard, billingForbiddenPath } from './billing-access.guard';
import { BillingDetailPageComponent } from './billing-detail-page.component';
import { BillingForbiddenPageComponent } from './billing-forbidden-page.component';
import { BillingLinesPageComponent } from './billing-lines-page.component';
import { BillingListPageComponent } from './billing-list-page.component';
import { BillingNotFoundPageComponent } from './billing-not-found-page.component';
import { BillingPaymentPageComponent } from './billing-payment-page.component';
import { CurrentInvoiceService } from './current-invoice.service';

export const billingRoutes: Routes = [
	{ path: billingForbiddenPath, component: BillingForbiddenPageComponent },
	{
		path: '',
		canActivate: [billingAccessGuard],
		children: [
			{ path: '', component: BillingListPageComponent },
			{
				path: ':id',
				component: BillingDetailPageComponent,
				providers: [CurrentInvoiceService],
				children: [
					{ path: '', pathMatch: 'full', redirectTo: 'lines' },
					{ path: 'lines', component: BillingLinesPageComponent },
					{ path: 'payment', component: BillingPaymentPageComponent },
				],
			},
			{ path: '**', component: BillingNotFoundPageComponent },
		],
	},
];
