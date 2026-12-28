<script lang="ts">
	import { menu, type Item, type Tile } from '$lib/mock/menu.svelte';
	import { press, rise } from '$lib/mock/motion';
	import { settings } from '$lib/mock/settings.svelte';
	import { tip } from '$lib/mock/tip';
	import Cover from './Cover.svelte';
	import Face from './Face.svelte';
	import Icon from './Icon.svelte';
	import MenuPanel from './MenuPanel.svelte';
	import RangeSlider from './RangeSlider.svelte';
	import Ring from './Ring.svelte';
	import Runout from './Runout.svelte';

	let {
		items,
		tiles = [],
		width = 196,
		least = 0,
		footer = []
	}: {
		items: Item[];
		tiles?: Tile[];
		/** How wide the menu draws, unless `least` lets its rows widen it from there. */
		width?: number;
		least?: number;
		footer?: string[];
	} = $props();

	/** How long a submenu stays open once the pointer leaves its row, the desktop's `SUBMENU_CLOSE_DELAY`. */
	const SUBMENU_CLOSE = 160;

	let hovered = $state('');
	let query = $state('');

	/** The rows on show: a search hides the lead rows and narrows the filtered ones. */
	const shown = $derived.by(() => {
		const needle = query.trim().toLowerCase();
		if (!needle) return items;
		return items.filter(
			(item) => !item.lead && (!item.filtered || (item.label ?? '').toLowerCase().includes(needle))
		);
	});
	const unmatched = $derived(
		!!query.trim() && items.some((item) => item.filtered) && !shown.some((item) => item.filtered)
	);
	let leave = 0;

	function enter(item: Item) {
		clearTimeout(leave);
		hovered = item.id;
	}

	function exit() {
		clearTimeout(leave);
		leave = window.setTimeout(() => (hovered = ''), SUBMENU_CLOSE);
	}

	function pick(item: Item) {
		if (item.disabled || item.submenu) return;
		item.onclick?.();
		if (!item.stays) menu.close();
	}
</script>

<div
	class="panel"
	class:glass={settings.blur}
	role="menu"
	style:width={least ? undefined : `${width}px`}
	style:min-width={least ? `${least}px` : undefined}
>
	{#if tiles.length}
		<div class="tiles">
			{#each tiles as tile (tile.id)}
				<button
					type="button"
					class="tile"
					class:active={tile.active}
					aria-label={tile.title}
					aria-pressed={tile.active}
					disabled={!tile.onclick}
					use:press
					use:tip={tile.onclick ? tile.title : undefined}
					onclick={() => tile.onclick?.()}
				>
					{#if tile.ring !== undefined}
						<Ring done={tile.ring} />
					{:else}
						<Icon name={tile.icon} />
					{/if}
				</button>
			{/each}
		</div>
	{/if}

	<div class="rows">
		{#each shown as item (item.id)}
			{#if item.search}
				<input
					class="search"
					placeholder={item.label}
					aria-label={item.label}
					bind:value={query}
					onclick={(event) => event.stopPropagation()}
				/>
				{#if unmatched}<div class="row disabled">No matches</div>{/if}
			{:else if item.separator}
				<span class="separator"></span>
			{:else if item.range}
				<RangeSlider label={item.label ?? ''} range={item.range} />
			{:else}
				<div
					class="row"
					class:marked={item.selected}
					class:open={!!item.submenu && hovered === item.id}
					class:detailed={!!item.detail}
					class:disabled={item.disabled}
					class:heading={item.heading}
					role="menuitem"
					tabindex="-1"
					aria-disabled={item.disabled}
					aria-label={item.hint ? `${item.label}. ${item.hint}` : undefined}
					aria-haspopup={item.submenu ? 'menu' : undefined}
					aria-expanded={item.submenu ? hovered === item.id : undefined}
					onmouseenter={() => enter(item)}
					onmouseleave={exit}
					onclick={() => pick(item)}
					onkeydown={(event) => event.key === 'Enter' && pick(item)}
					use:press={{ depth: item.disabled || item.submenu || item.heading ? 1 : undefined }}
				>
					<span class="press">
						<span class="main">
							{#if item.cover}
								<Cover src={item.cover} size={20} circle={item.round} />
							{:else if item.ring !== undefined}
								<Ring done={item.ring} size={14} />
							{:else if item.icon}
								<Icon name={item.icon} size={14} />
							{/if}
							<span class="text">
								<Runout text={item.label ?? ''} />
								{#if item.detail}<span class="detail">{item.detail}</span>{/if}
							</span>
						</span>
						{#if item.faces?.length}
							<span class="faces">
								{#each item.faces as person (person.id)}<Face {person} size={18} ring />{/each}
							</span>
						{/if}
						{#if item.hint}
							<span class="hint" use:tip={{ text: item.hint, perch: 'above' }}>
								<Icon name="info" size={13} />
							</span>
						{/if}
						{#if item.action}
							{@const action = item.action}
							<button
								type="button"
								class="action"
								aria-label={action.title}
								onclick={(event) => {
									event.stopPropagation();
									action.onclick();
								}}><Icon name={action.icon} size={14} /></button
							>
						{/if}
						{#if item.selected || item.checked}<span class="mark">✓</span>{/if}
						{#if item.submenu}<span class="mark">›</span>{/if}
					</span>

					{#if item.submenu && hovered === item.id}
						<div class="nested" in:rise out:rise>
							<MenuPanel items={item.submenu} width={item.width ?? 236} />
						</div>
					{/if}
				</div>
			{/if}
		{/each}
	</div>

	{#if footer.length}
		<div class="footer">
			{#each footer as note (note)}<span>{note}</span>{/each}
		</div>
	{/if}
</div>

<style>
	/* the menu sets its own type size and leading, as the desktop's does wherever it opens from */
	.panel {
		display: flex;
		flex-direction: column;
		gap: 3.5px;
		padding: 3.5px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-round-panel);
		corner-shape: var(--m-corner);
		background: var(--m-popover);
		color: var(--m-popover-foreground);
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
		font-size: 14px;
		line-height: 1.618;
		white-space: nowrap;
	}

	/* with the blur on, the panel is a little see-through over a frost of what it covers */
	.panel.glass {
		background: color-mix(in srgb, var(--m-popover) 82%, transparent);
		backdrop-filter: blur(8px);
	}

	.tiles {
		display: flex;
		gap: 3.5px;
	}

	/* a ghost button sharing the row evenly, filled only while it is on */
	.tile {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		justify-content: center;
		height: 32px;
		border: 0;
		border-radius: var(--m-round-tucked);
		corner-shape: var(--m-corner-row);
		background: none;
		color: var(--m-popover-foreground);
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.tile.active {
		background: var(--m-secondary-active);
		color: var(--m-primary);
	}

	.tile:hover:not(:disabled) {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.tile:active:not(:disabled):not(.active) {
		background: var(--m-secondary-active);
	}

	.tile:disabled {
		color: color-mix(in srgb, var(--m-muted-foreground) 55%, transparent);
		cursor: default;
	}

	.rows {
		display: flex;
		flex-direction: column;
		gap: 2px;
	}

	.search {
		height: 30px;
		margin-bottom: 2px;
		padding: 0 9px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-round-tucked);
		corner-shape: var(--m-corner-row);
		background: var(--m-secondary);
		color: var(--m-foreground);
		font: inherit;
		font-size: 13px;
		outline: none;
	}

	.separator {
		flex: none;
		height: 1px;
		margin: 3px 7px;
		background: var(--m-border);
	}

	/* the fill comes on at once under the pointer and fades out after it leaves */
	.row {
		position: relative;
		border-radius: var(--m-round-tucked);
		corner-shape: var(--m-corner-row);
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.row.marked {
		background: var(--m-secondary-active);
	}

	.row:hover:not(.disabled),
	.row.open {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.row.disabled {
		color: var(--m-muted-foreground);
		cursor: default;
	}

	/* a row that can be picked shrinks under the pointer the way a button does */
	.press {
		display: flex;
		min-width: 0;
		align-items: center;
		justify-content: space-between;
		gap: 10.5px;
		padding: 3.5px 10.5px;
		line-height: 22px;
	}

	.row.detailed .press {
		padding-top: 7px;
		padding-bottom: 7px;
	}

	.main {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: 7px;
	}

	.text {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
	}

	.detail {
		font-size: 12px;
		line-height: 1.25;
		white-space: normal;
		color: var(--m-muted-foreground);
	}

	.faces {
		display: flex;
		flex: none;
	}

	.faces > :global(* + *) {
		margin-left: -5px;
	}

	.mark {
		flex: none;
	}

	.hint {
		display: flex;
		flex: none;
		color: var(--m-muted-foreground);
	}

	.row.heading {
		font-size: 12px;
		font-weight: 600;
		color: var(--m-muted-foreground);
	}

	.action {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 22px;
		height: 22px;
		margin-right: -6px;
		border: 0;
		border-radius: var(--m-round-tucked);
		corner-shape: var(--m-corner-row);
		background: none;
		color: var(--m-muted-foreground);
		cursor: pointer;
	}

	.action:hover {
		background: var(--m-secondary-active);
		color: var(--m-foreground);
	}

	.footer {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 7px;
		padding: 7px 7px 3.5px;
		border-top: 1px solid var(--m-border);
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	/* a submenu opens beside its row, its first row level with it, on the left when the right has no room */
	.nested {
		position: absolute;
		top: -3.5px;
		left: 100%;
		z-index: 1;
		padding-left: 3.5px;
		cursor: default;
	}

	:global(.flip) .nested {
		right: 100%;
		left: auto;
		padding-right: 3.5px;
		padding-left: 0;
	}
</style>
