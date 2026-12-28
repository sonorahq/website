<script lang="ts">
	import { onDestroy } from 'svelte';
	import { flip } from 'svelte/animate';
	import { arrange, TILE } from '$lib/mock/arrange.svelte';
	import { sampler, springs, still } from '$lib/mock/motion';
	import { panels, toolOf } from '$lib/mock/panels.svelte';
	import { route } from '$lib/mock/route.svelte';
	import Control from '../Control.svelte';
	import HeldItem from '../HeldItem.svelte';
	import Icon from '../Icon.svelte';

	/**
	 * The desktop's Customize panels page: every item the bars leave out as a tile to drag into
	 * them, while the bars themselves take their items back. Enter puts a tile where it belongs.
	 */

	/** The room between two tiles and the most that stand in a row. */
	const GAP = 12;
	const MOST = 5;
	const INSET = 24;

	let room = $state(0);
	const columns = $derived(
		Math.min(Math.max(Math.floor((room - INSET * 2 + GAP) / (TILE.width + GAP)), 1), MOST)
	);
	const width = $derived(columns * TILE.width + (columns - 1) * GAP);

	/** The tiles sliding into the room one leaves, on the spring the bars step aside on. */
	function slide(node: Element, rects: { from: DOMRect; to: DOMRect }) {
		const made = sampler(springs.reorder);
		return flip(node, rects, { duration: still() ? 0 : made.duration, easing: made.at });
	}

	function done() {
		if (route.behind) route.back();
		else route.go({ screen: 'home' });
	}

	onDestroy(() => arrange.stop());
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && done()} />

<div class="page" bind:clientWidth={room} role="region" aria-label="Customize panels">
	<div class="column" style:width="{width}px">
		<div class="head">
			<Control icon="undo-2" label="Reset" onclick={() => panels.reset()} />
			<Control variant="filled" label="Done" onclick={done} />
		</div>
		<div class="tiles" role="list" aria-label="Items to add">
			{#each panels.unplaced as item (item)}
				{@const { icon, label } = toolOf(item)}
				<div class="cell" role="listitem" animate:slide>
					<button
						type="button"
						class="tile"
						class:away={arrange.away(item, null)}
						data-panel-item={item}
						onpointerdown={(event) => arrange.grab(event, item, null)}
						onkeydown={(event) => {
							if (event.key !== 'Enter' && event.key !== ' ') return;
							event.preventDefault();
							panels.show(item);
						}}
					>
						<span class="icon"><Icon name={icon} size={20} /></span>
						<span class="caption">{label}</span>
					</button>
				</div>
			{/each}
		</div>
	</div>
	<HeldItem />
</div>

<style>
	.page {
		display: flex;
		flex: 1;
		min-width: 0;
		height: 100%;
		box-sizing: border-box;
		justify-content: center;
		padding: 72px 24px calc(24px + var(--m-bottom, 0px));
		overflow: hidden auto;
		scrollbar-width: none;
	}

	.column {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 24px;
	}

	.head {
		display: flex;
		flex: none;
		justify-content: flex-end;
		gap: 7px;
	}

	.tiles {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 12px;
	}

	.cell {
		display: flex;
	}

	.tile {
		position: relative;
		box-sizing: border-box;
		width: 120px;
		height: 88px;
		padding: 0;
		border: 1px solid var(--m-border);
		border-radius: calc(var(--m-radius) * 2 * var(--m-smooth, 1));
		corner-shape: var(--m-corner);
		background: var(--m-secondary);
		color: var(--m-foreground);
		font: inherit;
		cursor: grab;
		touch-action: none;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.tile:hover {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.tile.away {
		visibility: hidden;
	}

	.icon {
		position: absolute;
		top: 38%;
		left: 50%;
		display: flex;
		translate: -50% -50%;
	}

	.caption {
		position: absolute;
		top: 62%;
		right: 8px;
		left: 8px;
		overflow: hidden;
		color: var(--m-muted-foreground);
		font-size: 13px;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
