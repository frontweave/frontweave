<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<h2 class="title">{@render children()}</h2>

<style>
	.title {
		color: #7c3aed;
	}
</style>
