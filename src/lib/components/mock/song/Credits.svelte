<script lang="ts">
	import { route } from '$lib/mock/route.svelte';
	import type { Credit } from '$lib/mock/song';
	import Control from '../Control.svelte';
	import Cover from '../Cover.svelte';
	import Runout from '../Runout.svelte';

	/** The people behind a song under what each did. Those in the catalogue open their page. */
	let { credits }: { credits: Credit[] } = $props();

	const FACE = 34;
	/** A list longer than this folds to its first few. */
	const MOST = 7;
	const FOLDED = 5;

	let open = $state(false);

	const folds = $derived(credits.length > MOST);
	const shown = $derived(folds && !open ? credits.slice(0, FOLDED) : credits);

	const initials = (name: string) =>
		name
			.split(/[\s-]+/)
			.map((word) => word[0])
			.filter((letter) => /\p{L}/u.test(letter ?? ''))
			.slice(0, 2)
			.join('')
			.toUpperCase();
</script>

{#snippet person(credit: Credit)}
	{#if credit.image || credit.artist}
		<Cover src={credit.image} size={FACE} circle fallback="user-round" />
	{:else}
		<span class="initials" style:width="{FACE}px" style:height="{FACE}px" aria-hidden="true"
			>{initials(credit.name)}</span
		>
	{/if}
	<span class="name"><Runout text={credit.name} /></span>
{/snippet}

<section>
	<h3>Credits</h3>
	<div class="groups">
		{#each shown as credit (credit.name)}
			<div>
				<p>{credit.roles}</p>
				{#if credit.artist}
					<button
						type="button"
						class="row"
						onclick={() => route.go({ screen: 'artist', id: credit.artist })}
						>{@render person(credit)}</button
					>
				{:else}
					<div class="row">{@render person(credit)}</div>
				{/if}
			</div>
		{/each}
	</div>
	{#if folds}
		<div class="more">
			<Control
				small
				row
				label={open ? 'Show less' : 'Show all'}
				trailing={open ? 'chevron-up' : 'chevron-down'}
				onclick={() => (open = !open)}
			/>
		</div>
	{/if}
</section>

<style>
	h3 {
		margin: 0;
		padding-bottom: 7px;
		color: var(--m-muted-foreground);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: normal;
		line-height: 1.618;
	}

	.groups {
		display: flex;
		flex-direction: column;
		gap: 10.5px;
		margin-inline: -8px;
	}

	p {
		margin: 0;
		padding: 0 8px 3.5px;
		color: var(--m-muted-foreground);
		font-size: 12px;
		line-height: 1.618;
	}

	.row {
		display: flex;
		width: 100%;
		box-sizing: border-box;
		align-items: center;
		gap: 10.5px;
		padding: 4px 8px;
		border: 0;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
		background: none;
		color: inherit;
		font: inherit;
		text-align: left;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	button.row {
		cursor: pointer;
	}

	button.row:hover {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.initials {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		border-radius: 50%;
		background: var(--m-secondary);
		color: var(--m-muted-foreground);
		font-size: 11.5px;
	}

	.name {
		min-width: 0;
		font-weight: 500;
	}

	.more {
		padding-top: 3.5px;
		margin-left: -8px;
	}
</style>
