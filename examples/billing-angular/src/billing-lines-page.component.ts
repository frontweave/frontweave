import { Component, inject } from '@angular/core';
import { formatPrice } from '@demo/platform';
import { injectStore } from 'mfe-flow/angular';
import { CurrentInvoiceService } from './current-invoice.service';
import { PlatformService } from './platform.service';

@Component({
	selector: 'app-billing-lines-page',
	template: `
		@if (invoice.cart(); as cart) {
			<table class="ui-table">
				<thead>
					<tr>
						<th>Produit</th>
						<th>Prix</th>
						<th>Quantité</th>
						<th>Total</th>
					</tr>
				</thead>
				<tbody>
					@for (product of cart.products; track product.id) {
						<tr>
							<td>{{ product.title }}</td>
							<td>{{ formatPrice(product.price, currency()) }}</td>
							<td>{{ product.quantity }}</td>
							<td>{{ formatPrice(product.total, currency()) }}</td>
						</tr>
					}
				</tbody>
			</table>
		}
	`,
})
export class BillingLinesPageComponent {
	protected readonly invoice = inject(CurrentInvoiceService);
	private readonly platform = inject(PlatformService).current();
	protected readonly currency = injectStore(this.platform.currency);
	protected readonly formatPrice = formatPrice;
}
