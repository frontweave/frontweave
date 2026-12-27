import { Component } from '@angular/core';

@Component({
	selector: 'app-billing-not-found-page',
	template: '<h2 class="title">Introuvable</h2>',
	styles: [
		`
			.title {
				color: rgb(180, 83, 9);
			}
		`,
	],
})
export class BillingNotFoundPageComponent {}
