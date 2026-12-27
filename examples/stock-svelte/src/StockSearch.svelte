<script lang="ts">
	import { searchProducts, type PlatformProps } from '@demo/platform';
	import type { Navigator } from 'mfe-flow/router';
	import ResourceStatus from './ResourceStatus.svelte';
	import StockList from './StockList.svelte';
	import StockTitle from './StockTitle.svelte';
	import { createResource } from './createResource.svelte';
	import { PRODUCT_LIST_LIMIT } from './productList';

	let { navigator, platform, query }: { navigator: Navigator; query: string } & PlatformProps = $props();

	const products = createResource(
		() => query,
		async (term, signal) =>
			(await searchProducts(platform.session, { query: term, limit: PRODUCT_LIST_LIMIT }, signal)).products,
	);

	$effect(() => {
		platform.setBreadcrumbs([{ label: 'Stock' }]);
	});

	const search = (event: SubmitEvent & { currentTarget: HTMLFormElement }): void => {
		event.preventDefault();
		const term = new FormData(event.currentTarget).get('q');
		navigator.push(`/?q=${encodeURIComponent(typeof term === 'string' ? term : '')}`);
	};
</script>

<StockTitle>Stock</StockTitle>
<form onsubmit={search}>
	<label>Rechercher <input name="q" type="search" value={query} /></label>
	<button type="submit">Rechercher</button>
</form>
{#if products.current.status === 'ready'}
	<StockList {navigator} products={products.current.data} />
{:else}
	<ResourceStatus status={products.current.status} onRetry={products.retry} />
{/if}
