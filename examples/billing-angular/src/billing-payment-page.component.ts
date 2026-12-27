import { Component, inject } from '@angular/core';
import { formatPrice } from '@demo/platform';
import { injectStore } from 'mfe-flow/angular';
import { CurrentInvoiceService } from './current-invoice.service';
import { PlatformService } from './platform.service';

@Component({
	selector: 'app-billing-payment-page',
	template: `
		@if (invoice.cart(); as cart) {
			<p>
				Remise : <span data-testid="billing-discount">{{ formatPrice(cart.total - cart.discountedTotal, currency()) }}</span>
			</p>
			<p>
				Montant dû : <span data-testid="billing-due">{{ formatPrice(cart.discountedTotal, currency()) }}</span>
			</p>
		}
	`,
})
export class BillingPaymentPageComponent {
	protected readonly invoice = inject(CurrentInvoiceService);
	private readonly platform = inject(PlatformService).current();
	protected readonly currency = injectStore(this.platform.currency);
	protected readonly formatPrice = formatPrice;
}
