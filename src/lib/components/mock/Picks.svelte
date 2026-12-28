<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import { coverGround } from '$lib/mock/settings.svelte';
	import Shelf from './Shelf.svelte';

	let {
		title,
		items,
		row,
		key,
		rows = 5,
		vacancy = '',
		action = undefined
	}: {
		title: string;
		items: T[];
		/** Draws one listed card. */
		row: Snippet<[T, number]>;
		key: (item: T) => string;
		/** How many rows a column holds. */
		rows?: number;
		/** What the deck says in place of its rows while it has none. */
		vacancy?: string;
		/** A control at the right of the title, before the pager. */
		action?: Snippet;
	} = $props();

	/** The desktop's `Picks`: up to three columns at least this wide each, with this much between two. */
	const MAX_COLUMNS = 3;
	const MIN_COLUMN = 280;
	const COLUMN_GAP = 24;
	/** How far a row's hover fill reaches past its cover and its text. */
	const BLEED = 8;
	const COVER = 36;

	let width = $state(0);

	const across = $derived(Math.min(Math.max(Math.floor(width / MIN_COLUMN), 1), MAX_COLUMNS));
	const slot = $derived(
		Math.max((width - COLUMN_GAP * (across - 1)) / across, MIN_COLUMN / 2) + BLEED * 2
	);
	const lanes = $derived(
		Array.from({ length: Math.ceil(items.length / rows) }, (_, lane) =>
			items
				.slice(lane * rows, (lane + 1) * rows)
				.map((item, at) => ({ item, place: lane * rows + at }))
		)
	);
</script>

<Shelf
	{title}
	{action}
	slots={lanes.length}
	{across}
	{slot}
	gap={COLUMN_GAP - BLEED * 2}
	bleed={BLEED}
	bind:width
>
	{#each lanes as lane, at (at)}
		<div
			class="lane"
			style:width="{slot}px"
			style:--card-round="calc({coverGround(COVER, BLEED)}px * var(--m-smooth, 1))"
		>
			{#each lane as { item, place } (key(item))}
				{@render row(item, place)}
			{/each}
		</div>
	{:else}
		{#if vacancy}<p>{vacancy}</p>{/if}
	{/each}
</Shelf>

<style>
	.lane {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 4px;
	}

	p {
		margin: 0;
		padding-inline: 8px;
		font-size: 13px;
		color: var(--m-muted-foreground);
	}
</style>
