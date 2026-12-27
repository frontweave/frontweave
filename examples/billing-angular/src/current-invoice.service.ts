import { computed, inject, Injectable, resource, signal } from '@angular/core';
import { fetchCart } from '@demo/platform';
import { PlatformService } from './platform.service';
import { isInvoiceId } from './invoice-id';

@Injectable()
export class CurrentInvoiceService {
	private readonly platform = inject(PlatformService).current();
	private readonly requestedId = signal('');
	private readonly cartResource = resource({
		params: () => {
			const id = this.requestedId();
			return isInvoiceId(id) ? id : undefined;
		},
		loader: ({ params, abortSignal }) => fetchCart(this.platform.session, params, abortSignal),
	});
	readonly error = this.cartResource.error;
	readonly cart = computed(() => (this.cartResource.status() === 'resolved' ? this.cartResource.value() : undefined));

	select(id: string): void {
		this.requestedId.set(id);
	}

	reload(): void {
		this.cartResource.reload();
	}
}
