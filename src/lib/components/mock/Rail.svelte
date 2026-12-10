<script module lang="ts">
	/** The desktop's `CardLayout`: the narrowest and widest a card stands and the least room between two. */
	const CARD_MIN = 130;
	const CARD_MAX = 190;
	const CARD_GAP = 16;

	/** How many cards fit across `room` and how wide each stands, on whole pixels as the desktop lays them. */
	export function cardLayout(room: number): { columns: number; card: number; gap: number } {
		const width = Math.floor(Math.max(room, CARD_MIN));
		const columns = Math.max(Math.floor((width + CARD_GAP) / (CARD_MIN + CARD_GAP)), 1);
		const card = Math.min(Math.floor((width - CARD_GAP * (columns - 1)) / columns), CARD_MAX);
		const gap = columns > 1 ? (width - card * columns) / (columns - 1) : CARD_GAP;
		return { columns, card, gap };
	}
</script>

<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import { glide, goal } from '$lib/mock/glide';
	import Control from './Control.svelte';

	let {
		title,
		items,
		card,
		key
	}: {
		title: string;
		items: T[];
		/** Draws one tile `width` wide. */
		card: Snippet<[T, number]>;
		key: (item: T) => string;
	} = $props();

	/** The page inset the rail reaches past on either side, fading its cards out across it. */
	const INSET = 24;
	/** How close to an end the rail counts as resting against it. */
	const STEADY = 0.5;
	/** The tallest of a section title's line and a small control, the desktop's `head`. */
	const HEAD = 34;

	let width = $state(0);
	let scroller = $state<HTMLDivElement>();
	let at = $state(0);
	let reach = $state(0);

	const layout = $derived(cardLayout(width));
	const paged = $derived(items.length > layout.columns);

	function measure() {
		if (!scroller) return;
		at = goal(scroller, 'x');
		reach = scroller.scrollWidth - scroller.clientWidth;
	}

	/** Glides the rail one row of cards on, or back. */
	function slide(forward: boolean) {
		if (!scroller) return;
		const row = (layout.card + layout.gap) * layout.columns;
		const next = goal(scroller, 'x') + (forward ? row : -row);
		glide(scroller, 'x', next);
		at = Math.max(0, Math.min(next, reach));
	}

	$effect(() => {
		void width;
		void items;
		measure();
	});
</script>

<section class="rail" bind:clientWidth={width}>
	<div class="head" style:height="{HEAD}px">
		<h2>{title}</h2>
		{#if paged}
			<div class="steps">
				<Control
					icon="chevron-left"
					title="Previous"
					variant="outline"
					small
					disabled={at <= STEADY}
					onclick={() => slide(false)}
				/>
				<Control
					icon="chevron-right"
					title="Next"
					variant="outline"
					small
					disabled={reach <= 0 || at >= reach - STEADY}
					onclick={() => slide(true)}
				/>
			</div>
		{/if}
	</div>
	<div
		class="scroller"
		bind:this={scroller}
		style:margin-inline="{-INSET}px"
		style:padding-inline="{INSET}px"
		style:--inset="{INSET}px"
		onscroll={() => {
			if (scroller) at = scroller.scrollLeft;
		}}
	>
		<div class="row" style:gap="{layout.gap}px">
			{#each items as item (key(item))}
				<div class="slot" style:width="{layout.card}px">{@render card(item, layout.card)}</div>
			{/each}
		</div>
	</div>
</section>

<style>
	.rail {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 10.5px;
		min-width: 0;
	}

	.head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 14px;
	}

	h2 {
		min-width: 0;
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 24px;
		font-weight: 600;
		line-height: 1.4;
		letter-spacing: normal;
	}

	.steps {
		display: flex;
		flex: none;
		align-items: center;
		gap: 3.5px;
		height: 34px;
	}

	/* the rail reaches past the content by the page inset and fades its cards out across it */
	.scroller {
		overflow-x: auto;
		overflow-y: hidden;
		scrollbar-width: none;
		mask-image: linear-gradient(
			90deg,
			transparent,
			#000 var(--inset),
			#000 calc(100% - var(--inset)),
			transparent
		);
	}

	.scroller::-webkit-scrollbar {
		display: none;
	}

	.row {
		display: flex;
		width: max-content;
	}

	.slot {
		display: flex;
		flex: none;
	}
</style>
