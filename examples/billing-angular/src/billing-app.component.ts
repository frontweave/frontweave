import { Component, input, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
	selector: 'app-billing',
	imports: [RouterOutlet],
	template: `
		<section data-testid="billing-app">
			<p>Framework : Angular</p>
			<p data-testid="billing-user">{{ userName() }}</p>
			<button type="button" (click)="increment()">Compteur : {{ count() }}</button>
			<router-outlet />
		</section>
	`,
	styles: [
		`
			section {
				border: 2px solid #b45309;
				margin-top: 1rem;
				padding: 1rem;
			}
		`,
	],
})
export class BillingAppComponent {
	readonly userName = input('');
	protected readonly count = signal(0);

	protected increment(): void {
		this.count.update((value) => value + 1);
	}
}
