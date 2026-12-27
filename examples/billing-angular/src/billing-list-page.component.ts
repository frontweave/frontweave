import { Component, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { fetchCarts, formatPrice } from '@demo/platform';
import { injectStore } from 'mfe-flow/angular';
import { PlatformService } from './platform.service';

@Component({
	selector: 'app-billing-list-page',
	imports: [RouterLink],
	template: `
		<h2 class="title">Factures</h2>
		@if (invoices.error()) {
			<p role="alert">Erreur de chargement</p>
			<button type="button" class="ui-button" (click)="invoices.reload()">Réessayer</button>
		} @else if (invoices.value(); as carts) {
			<ul>
				@for (cart of carts; track cart.id) {
					<li><a [routerLink]="'/' + cart.id">Facture {{ cart.id }}</a> : {{ formatPrice(cart.total, currency()) }}</li>
				}
			</ul>
		} @else {
			<p role="status">Chargement</p>
		}
	`,
	styles: [
		`
			.title {
				color: rgb(180, 83, 9);
			}
		`,
	],
})
export class BillingListPageComponent {
	private readonly platform = inject(PlatformService).current();
	protected readonly currency = injectStore(this.platform.currency);
	protected readonly formatPrice = formatPrice;
	protected readonly invoices = resource({
		loader: async ({ abortSignal }) =>
			(await fetchCarts(this.platform.session, { limit: 10, skip: 0 }, abortSignal)).carts,
	});

	constructor() {
		this.platform.setBreadcrumbs([{ label: 'Factures' }]);
	}
}
