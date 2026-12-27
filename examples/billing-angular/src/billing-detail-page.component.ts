import { Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { isNotFound } from '@demo/platform';
import { NAVIGATOR } from 'mfe-flow/angular';
import { CurrentInvoiceService } from './current-invoice.service';
import { isInvoiceId } from './invoice-id';
import { PlatformService } from './platform.service';

@Component({
	selector: 'app-billing-detail-page',
	imports: [RouterLink, RouterLinkActive, RouterOutlet],
	template: `
		@if (!isValid()) {
			<h2 class="title">Introuvable</h2>
		} @else if (invoice.error(); as error) {
			@if (isNotFound(error)) {
				<h2 class="title">Introuvable</h2>
			} @else {
				<p role="alert">Erreur de chargement</p>
				<button type="button" class="ui-button" (click)="invoice.reload()">Réessayer</button>
			}
		} @else if (invoice.cart()) {
			<h2 class="title">Facture {{ id() }}</h2>
			<p class="ui-actions">
				<a routerLink="/">Toutes les factures</a>
				<a [href]="'/orders/' + id()">Voir la commande</a>
			</p>
			<nav class="ui-tabs" aria-label="Onglets">
				<a [routerLink]="'/' + id() + '/lines'" routerLinkActive ariaCurrentWhenActive="page">Lignes</a>
				<a [routerLink]="'/' + id() + '/payment'" routerLinkActive ariaCurrentWhenActive="page">Paiement</a>
			</nav>
			<router-outlet />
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
export class BillingDetailPageComponent {
	readonly id = input.required<string>();
	protected readonly invoice = inject(CurrentInvoiceService);
	private readonly platform = inject(PlatformService).current();
	private readonly navigator = inject(NAVIGATOR);
	protected readonly isValid = computed(() => isInvoiceId(this.id()));
	protected readonly isNotFound = isNotFound;

	constructor() {
		effect(() => this.invoice.select(this.id()));
		effect(() => {
			this.platform.setBreadcrumbs([
				{ label: 'Factures', href: this.navigator.createHref('/') },
				{ label: `Facture ${this.id()}` },
			]);
		});
	}
}
