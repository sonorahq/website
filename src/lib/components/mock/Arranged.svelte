<script lang="ts">
	import { arrange, BUTTON, GAP, HINT, ROW, spanOf, stacks } from '$lib/mock/arrange.svelte';
	import { fits, keyed, panels, toolOf, type Slot } from '$lib/mock/panels.svelte';
	import Icon from './Icon.svelte';
	import PanelItem from './PanelItem.svelte';

	/**
	 * A slot of a bar on the Customize panels page: its items as tiles to drag or take out, on a
	 * dashed ground that steps aside for the item held over it.
	 */
	let {
		slot,
		rail = false
	}: {
		slot: Slot;
		/** Draws the sidebar's rows as icons alone. */
		rail?: boolean;
	} = $props();

	const NAMES: Record<Slot, string> = {
		titleStart: 'Title bar, start',
		titleCenter: 'Title bar, center',
		titleEnd: 'Title bar, end',
		sidebar: 'Sidebar',
		library: 'Sidebar library',
		player: 'Player bar',
		playerEnd: 'Player bar, end'
	};

	const tall = $derived(stacks(slot));
	const aimed = $derived(arrange.aim?.slot === slot);
	const open = $derived(!arrange.held || fits(arrange.held.item, slot));

	/** The tiles with the room before and behind each, the hole for the held item among it. */
	const tiles = $derived.by(() => {
		const { held, aim } = arrange;
		const hole = held && aimed ? spanOf(held.item, slot) + GAP : 0;
		const all = keyed(panels.slots[slot]);
		const here = all.filter(({ at }) => !(held?.from?.slot === slot && held.from.at === at));
		const next = hole ? here.find(({ at }) => at >= aim!.gap) : undefined;
		return all.map((tile) => {
			const place = here.indexOf(tile);
			const full = spanOf(tile.item, slot);
			if (place < 0) return { ...tile, span: 0, before: 0, behind: 0, gone: true };
			return {
				...tile,
				span: full,
				before: (place ? GAP : 0) + (tile === next ? hole : 0),
				behind: hole && !next && tile === here.at(-1) ? hole : 0,
				gone: false
			};
		});
	});
	/** An empty slot keeps the room of one item, which the held one then takes. */
	const least = $derived(
		aimed && arrange.held ? spanOf(arrange.held.item, slot) : tall ? ROW : BUTTON.height + 2
	);
</script>

<div
	class="slot"
	class:tall
	class:rail
	class:aimed
	class:closed={!open}
	class:snapping={arrange.snapping}
	style:--least="{least}px"
	role="list"
	aria-label={NAMES[slot]}
	data-panel-slot={slot}
>
	{#each tiles as { item, at, key, span, before, behind, gone } (key)}
		{@const label = toolOf(item).label}
		<div
			class="tile"
			class:gone
			class:away={arrange.away(item, { slot, at })}
			class:resting={item !== 'refresh' && !panels.offers(item)}
			style:--span="{span}px"
			style:--before="{before}px"
			style:--behind="{behind}px"
			role="listitem"
			aria-label={label}
			data-panel-at={at}
			onpointerdown={(event) => arrange.grab(event, item, { slot, at })}
		>
			{#if item === 'search' && slot === 'titleCenter'}
				<span class="field"><Icon name="search" /><span>{HINT}</span></span>
			{:else}
				<PanelItem {item} {slot} {rail} still />
			{/if}
			<button
				type="button"
				class="badge"
				aria-label="Remove {label}"
				onpointerdown={(event) => event.stopPropagation()}
				onclick={() => panels.remove({ slot, at })}
			>
				<Icon name="x" size={10} />
			</button>
		</div>
	{/each}
</div>

<style>
	.slot {
		position: relative;
		display: flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		min-width: var(--least);
		height: 28px;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		background: color-mix(in srgb, var(--m-foreground) 5%, transparent);
		transition:
			min-width var(--m-spring-reorder-span) var(--m-spring-reorder),
			min-height var(--m-spring-reorder-span) var(--m-spring-reorder),
			background-color var(--m-base) var(--m-ease-out-quad);
		animation: ease-in var(--m-base) var(--m-ease-out-quad);
	}

	.slot.tall {
		flex-direction: column;
		align-items: stretch;
		min-width: 0;
		height: auto;
		min-height: var(--least);
	}

	/* the edge lies just outside the ground, so a held row as wide as the slot leaves it in sight */
	.slot::after {
		content: '';
		position: absolute;
		inset: -1px;
		border: 1px dashed color-mix(in srgb, var(--m-muted-foreground) 35%, transparent);
		border-radius: inherit;
		corner-shape: inherit;
		pointer-events: none;
		transition: opacity var(--m-base) var(--m-ease-out-quad);
	}

	.slot.aimed::after {
		border-style: solid;
		border-color: color-mix(in srgb, var(--m-primary) 35%, transparent);
	}

	.slot.closed {
		background: transparent;
	}

	.slot.closed::after {
		opacity: 0;
	}

	@keyframes ease-in {
		from {
			background: transparent;
		}
	}

	.tile {
		position: relative;
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: var(--span);
		height: 26px;
		margin: 0 var(--behind) 0 var(--before);
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		cursor: grab;
		touch-action: none;
		transition:
			width var(--m-spring-reorder-span) var(--m-spring-reorder),
			height var(--m-spring-reorder-span) var(--m-spring-reorder),
			margin var(--m-spring-reorder-span) var(--m-spring-reorder),
			background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.tall > .tile {
		width: auto;
		height: var(--span);
		margin: var(--before) 0 var(--behind);
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
	}

	.tall > .tile > :global(.row) {
		flex: 1;
	}

	.tall.rail > .tile > :global(.row) {
		flex: none;
	}

	.snapping,
	.snapping > .tile {
		transition-duration: 0s;
	}

	.tile:hover {
		background: var(--m-control-rest);
	}

	.tall > .tile:hover {
		background: var(--m-table-hover);
	}

	.tile.resting > :global(:first-child) {
		opacity: 0.55;
	}

	.tile.gone,
	.tile.away {
		visibility: hidden;
	}

	.tile.gone {
		overflow: hidden;
	}

	.field {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		box-sizing: border-box;
		gap: 7px;
		height: 26px;
		padding: 0 11.5px;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-wide);
		color: var(--m-muted-foreground);
		white-space: nowrap;
		overflow: hidden;
	}

	/* a badge on the corner of a button, and a plain cross at the end of a row */
	.badge {
		position: absolute;
		top: -4px;
		right: -4px;
		z-index: 1;
		display: flex;
		align-items: center;
		justify-content: center;
		box-sizing: border-box;
		width: 16px;
		height: 16px;
		padding: 0;
		border: 1px solid var(--m-border);
		border-radius: 50%;
		background: var(--m-secondary);
		color: var(--m-muted-foreground);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
		cursor: pointer;
		opacity: 0;
	}

	.tall:not(.rail) .badge {
		top: calc(50% - 8px);
		right: 8px;
		border: 0;
		background: none;
		box-shadow: none;
	}

	.badge:hover {
		color: var(--m-foreground);
	}

	.tile:hover .badge,
	.badge:focus-visible {
		opacity: 1;
	}
</style>
