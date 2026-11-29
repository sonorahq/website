<script lang="ts">
	import { onMount } from 'svelte';
	import { groups } from '$lib/data/docs';

	/** Every docs group with this page left out, and any group that ends up empty dropped. */
	const rest = groups
		.map((group) => ({
			...group,
			pages: group.pages.filter((entry) => entry.slug !== 'introduction')
		}))
		.filter((group) => group.pages.length);

	let mac = $state(false);

	onMount(() => {
		mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
	});
</script>

<svelte:head>
	<title>Introduction · Sonora docs</title>
</svelte:head>

<h1>Introduction</h1>
<p class="summary">
	How Sonora works once it's installed. To install it, see the <a href="/#steps">install steps</a>.
	Something broken? Try the <a href="/faq">FAQ</a> first.
</p>

<h2 id="contents">What's in the docs</h2>
<table>
	<tbody>
		{#each rest as group (group.label)}
			<tr>
				<th colspan="2">{group.label}</th>
			</tr>
			{#each group.pages as entry (entry.slug)}
				<tr>
					<td><a href="/docs/{entry.slug}">{entry.title}</a></td>
					<td>{entry.summary}</td>
				</tr>
			{/each}
		{/each}
	</tbody>
</table>

<p>Press <kbd>{mac ? '⌘' : 'Ctrl'}</kbd> <kbd>K</kbd> to search the docs and the FAQ.</p>
