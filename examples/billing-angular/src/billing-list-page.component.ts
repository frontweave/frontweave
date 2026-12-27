import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
	selector: 'app-billing-list-page',
	imports: [RouterLink],
	template: `
		<h2>Facturation</h2>
		<ul>
			@for (id of items; track id) {
				<li><a [routerLink]="'/' + id">Élément {{ id }}</a></li>
			}
		</ul>
	`,
})
export class BillingListPageComponent {
	protected readonly items = [1, 2, 3];
}
