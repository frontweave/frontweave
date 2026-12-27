<script lang="ts">
	import { fetchProduct, formatPrice, type Breadcrumb, type PlatformProps, type Product } from '@demo/platform';
	import type { Navigator } from 'mfe-flow/router';
	import { createStoreValue } from 'mfe-flow/svelte';
	import ResourceStatus from './ResourceStatus.svelte';
	import StockReviews from './StockReviews.svelte';
	import StockTitle from './StockTitle.svelte';
	import { createResource } from './createResource.svelte';
	import { categoryPath, type ProductTab } from './route';

	let { navigator, platform, id, tab }: { navigator: Navigator; id: string; tab: ProductTab } & PlatformProps =
		$props();

	const product = createResource(
		() => id,
		(productId, signal) => fetchProduct(platform.session, productId, signal),
	);
	const currency = createStoreValue(platform.currency);

	const rootCrumb: Breadcrumb = { label: 'Stock', href: navigator.createHref('/') };

	const productCrumbs = (item: Product): Breadcrumb[] => [
		rootCrumb,
		{ label: item.category, href: navigator.createHref(categoryPath(item.category)) },
		{ label: item.title },
	];

	$effect(() => {
		platform.setBreadcrumbs(product.current.status === 'ready' ? productCrumbs(product.current.data) : [rootCrumb]);
	});
</script>

{#if product.current.status === 'ready'}
	{@const item = product.current.data}
	<StockTitle>{item.title}</StockTitle>
	<p>Catégorie : <a href={navigator.createHref(categoryPath(item.category))}>{item.category}</a></p>
	<p>Prix : <span data-testid="stock-price">{formatPrice(item.price, currency.current)}</span></p>
	<p>Quantité : <span data-testid="stock-quantity">{item.stock}</span></p>
	<nav class="ui-tabs" aria-label="Onglets">
		<a href={navigator.createHref(`/${id}`)} aria-current={tab === 'details' ? 'page' : undefined}>Fiche</a>
		<a href={navigator.createHref(`/${id}/reviews`)} aria-current={tab === 'reviews' ? 'page' : undefined}>Avis</a>
	</nav>
	{#if tab === 'details'}
		<p>{item.description}</p>
	{:else}
		<StockReviews reviews={item.reviews} />
	{/if}
	<a href={navigator.createHref('/')}>Tout le stock</a>
{:else}
	<ResourceStatus status={product.current.status} onRetry={product.retry} />
{/if}
