<script lang="ts">
	import type { Product } from '@demo/platform';
	import { useNavigator } from 'frontweave/svelte';

	let { products }: { products: readonly Product[] } = $props();

	const navigator = useNavigator();
</script>

<ul>
	{#each products as product (product.id)}
		<li><a href={navigator.createHref(`/${product.id}`)}>{product.title}</a></li>
	{/each}
</ul>
