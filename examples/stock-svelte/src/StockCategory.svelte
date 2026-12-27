<script lang="ts">
	import { fetchCategory, type PlatformProps } from '@demo/platform';
	import type { Navigator } from 'mfe-flow/router';
	import ResourceStatus from './ResourceStatus.svelte';
	import StockList from './StockList.svelte';
	import StockTitle from './StockTitle.svelte';
	import { createResource } from './createResource.svelte';
	import { PRODUCT_LIST_LIMIT } from './productList';

	let { navigator, platform, slug }: { navigator: Navigator; slug: string } & PlatformProps = $props();

	const products = createResource(
		() => slug,
		async (categorySlug, signal) =>
			(await fetchCategory(platform.session, categorySlug, signal)).products.slice(0, PRODUCT_LIST_LIMIT),
	);

	$effect(() => {
		platform.setBreadcrumbs([{ label: 'Stock', href: navigator.createHref('/') }, { label: `Catégorie ${slug}` }]);
	});
</script>

<StockTitle>Catégorie {slug}</StockTitle>
{#if products.current.status === 'ready'}
	<StockList {navigator} products={products.current.data} />
{:else}
	<ResourceStatus status={products.current.status} onRetry={products.retry} />
{/if}
