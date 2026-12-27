import { Component, computed, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { injectPlatform, injectStore } from 'frontweave/angular';

@Component({
	selector: 'app-billing',
	imports: [RouterOutlet],
	template: `
		<section class="ui-card" data-testid="billing-app">
			<p>Framework : Angular</p>
			<p data-testid="billing-user">{{ firstName() }}</p>
			<button type="button" class="ui-button" (click)="increment()">Compteur : {{ count() }}</button>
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
	private readonly sessionState = injectStore(injectPlatform().session.state);
	protected readonly firstName = computed(() => {
		const state = this.sessionState();
		return state.status === 'authenticated' ? state.user.firstName : '';
	});
	protected readonly count = signal(0);

	protected increment(): void {
		this.count.update((value) => value + 1);
	}
}
