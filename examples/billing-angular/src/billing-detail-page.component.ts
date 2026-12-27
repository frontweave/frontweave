import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
	selector: 'app-billing-detail-page',
	imports: [RouterLink],
	template: `
		<h2>Facturation {{ id() }}</h2>
		<p data-testid="billing-tab">{{ tab() ?? 'aucun' }}</p>
		<a [routerLink]="'/' + id()" [queryParams]="{ tab: 'historique' }">Historique</a>
		<a routerLink="/">Retour à la liste</a>
		<a href="/team/{{ id() }}">Voir dans le remote suivant</a>
	`,
})
export class BillingDetailPageComponent {
	readonly id = input.required<string>();
	readonly tab = input<string>();
}
