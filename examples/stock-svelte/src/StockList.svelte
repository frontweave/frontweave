<script lang="ts">
	import type { Navigator } from 'mfe-flow/router';

	let { navigator }: { navigator: Navigator } = $props();

	const items = [1, 2, 3];
</script>

<h2>Stock</h2>
<ul>
	{#each items as id (id)}
		<li><a href={navigator.createHref(`/${id}`)}>Élément {id}</a></li>
	{/each}
</ul>
