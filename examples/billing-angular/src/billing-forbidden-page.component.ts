import { Component } from '@angular/core';

@Component({
	selector: 'app-billing-forbidden-page',
	template: '<h2 class="title">Accès refusé</h2>',
	styles: [
		`
			.title {
				color: rgb(180, 83, 9);
			}
		`,
	],
})
export class BillingForbiddenPageComponent {}
