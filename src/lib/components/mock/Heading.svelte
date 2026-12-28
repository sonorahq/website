<script lang="ts">
	import Icon from './Icon.svelte';
	import Runout from './Runout.svelte';

	/** The heading of a part of a page that is not a shelf, set as the title of a `Shelf` is. */
	let {
		title,
		onmore = undefined
	}: {
		title: string;
		/** Makes the title a link to the page the part is taken from. */
		onmore?: () => void;
	} = $props();
</script>

<div class="heading">
	{#if onmore}
		<button type="button" aria-label="Open {title}" onclick={onmore}>
			<h2><Runout text={title} /></h2>
			<span class="chevron"><Icon name="chevron-right" size={19} /></span>
		</button>
	{:else}
		<h2><Runout text={title} /></h2>
	{/if}
</div>

<style>
	/* the title's line stands taller than the head and hangs out over its top, as a shelf's does */
	.heading {
		display: flex;
		flex: none;
		align-items: flex-end;
		height: 33.5px;
		min-width: 0;
	}

	button {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 3.5px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	h2 {
		min-width: 0;
		margin: 0;
		font-size: 24px;
		font-weight: 600;
		line-height: 39px;
		letter-spacing: normal;
	}

	.chevron {
		position: relative;
		top: 2px;
		display: flex;
		flex: none;
		color: var(--m-muted-foreground);
	}

	button:hover .chevron {
		color: var(--m-foreground);
	}
</style>
