<script lang="ts">
	import { downloads, type Job } from '$lib/mock/downloads.svelte';
	import { press } from '$lib/mock/motion';
	import { tip } from '$lib/mock/tip';
	import Icon from './Icon.svelte';
	import Ring from './Ring.svelte';

	/**
	 * The download button of a hero, which fills a ring in place of its icon while the tracks come in.
	 * It stands with the hero's other round buttons and wears their fills.
	 */
	let { job, ids }: { job: Omit<Job, 'left'>; ids: string[] } = $props();

	const state = $derived(downloads.holds(ids));
	const share = $derived(
		ids.reduce((sum, id) => sum + (downloads.of(id) ?? 0), 0) / Math.max(ids.length, 1)
	);
	const title = $derived(
		state === null ? 'Downloading. Click to stop' : state ? 'Remove download' : 'Download'
	);
</script>

<button
	type="button"
	class="download"
	aria-label={title}
	onclick={() => downloads.toggle(job, ids)}
	use:press
	use:tip={title}
>
	{#if state === false}
		<Icon name="download" />
	{:else}
		<Ring done={share} />
	{/if}
</button>

<style>
	.download {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-rest);
		color: var(--m-foreground);
		cursor: pointer;
		/* the hover fill comes on at once and fades out once the pointer leaves */
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.download:hover {
		background: var(--m-control-hover);
		transition-duration: 0s;
	}

	.download:active {
		background: var(--m-control-active);
	}
</style>
