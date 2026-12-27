import { Component, inject } from '@angular/core';
import { formatPrice } from '@demo/platform';
import { injectPlatform, injectStore } from 'frontweave/angular';
import { BillingNoteComponent } from './billing-note.component';
import { CurrentInvoiceService } from './current-invoice.service';

@Component({
	selector: 'app-billing-payment-page',
	imports: [BillingNoteComponent],
	template: `
		@if (invoice.cart(); as cart) {
			<p>
				Remise : <span data-testid="billing-discount">{{ formatPrice(cart.total - cart.discountedTotal, currency()) }}</span>
			</p>
			<p>
				Montant dû : <span data-testid="billing-due">{{ formatPrice(cart.discountedTotal, currency()) }}</span>
			</p>
			<app-billing-note />
		}
	`,
})
export class BillingPaymentPageComponent {
	protected readonly invoice = inject(CurrentInvoiceService);
	private readonly platform = injectPlatform();
	protected readonly currency = injectStore(this.platform.currency);
	protected readonly formatPrice = formatPrice;
}
