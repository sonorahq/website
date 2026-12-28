<script module lang="ts">
	/** What the tiles of a grid or a shelf are, which decides how wide they stand. */
	export type Tiles = 'covers' | 'faces' | 'plates';

	/** The width each kind of tile is laid out close to and the least room between two. */
	const sizes: Record<Tiles, { wanted: number; gap: number }> = {
		covers: { wanted: 160, gap: 16 },
		faces: { wanted: 116, gap: 20 },
		plates: { wanted: 188, gap: 12 }
	};
	const LEAST = 130;

	/**
	 * How many tiles fill `room` and how wide each stands, on whole pixels as the desktop lays them.
	 * What is left over goes to the gaps, so a full row ends at the room's edge.
	 */
	export function cardLayout(
		room: number,
		tiles: Tiles = 'covers'
	): { columns: number; card: number; gap: number } {
		const { wanted, gap: least } = sizes[tiles];
		const width = Math.floor(Math.max(room, LEAST));
		const columns = Math.max(Math.round((width + least) / (wanted + least)), 1);
		const card = Math.floor((width - least * (columns - 1)) / columns);
		const gap = columns > 1 ? (width - card * columns) / (columns - 1) : least;
		return { columns, card, gap };
	}
</script>

<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import Shelf from './Shelf.svelte';

	let {
		title,
		items,
		card,
		key,
		tiles = 'covers',
		onmore = undefined
	}: {
		title: string;
		items: T[];
		/** Draws one tile `width` wide. */
		card: Snippet<[T, number]>;
		key: (item: T) => string;
		/** What the tiles are. Artists alone stand smaller, with their names centred. */
		tiles?: Tiles;
		/** Makes the title a link to the page the rail is the first row of. */
		onmore?: () => void;
	} = $props();

	let width = $state(0);

	const layout = $derived(cardLayout(width, tiles));
</script>

<Shelf
	{title}
	{onmore}
	slots={items.length}
	across={layout.columns}
	slot={layout.card}
	gap={layout.gap}
	bind:width
>
	{#each items as item (key(item))}
		<div class="slot" style:width="{layout.card}px">{@render card(item, layout.card)}</div>
	{/each}
</Shelf>

<style>
	.slot {
		display: flex;
		flex: none;
		align-items: flex-start;
	}
</style>
