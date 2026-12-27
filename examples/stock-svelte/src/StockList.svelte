<script lang="ts">
	import type { Product } from '@demo/platform';
	import type { Navigator } from 'mfe-flow/router';

	let { navigator, products }: { navigator: Navigator; products: readonly Product[] } = $props();
</script>

<ul>
	{#each products as product (product.id)}
		<li><a href={navigator.createHref(`/${product.id}`)}>{product.title}</a></li>
	{/each}
</ul>
