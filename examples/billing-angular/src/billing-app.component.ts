import { Component, inject, input, signal, type OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import type { Platform } from '@demo/platform';
import { PlatformService } from './platform.service';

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
export class BillingAppComponent implements OnInit {
	readonly platform = input.required<Platform>();
	private readonly platforms = inject(PlatformService);
	protected readonly firstName = signal('');
	protected readonly count = signal(0);

	ngOnInit(): void {
		const platform = this.platform();
		this.platforms.provide(platform);
		const state = platform.session.state.get();
		this.firstName.set(state.status === 'authenticated' ? state.user.firstName : '');
	}

	protected increment(): void {
		this.count.update((value) => value + 1);
	}
}
