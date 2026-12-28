<script lang="ts">
	import { albums, catalogue } from '$lib/mock/album';
	import { floats } from '$lib/mock/bar';
	import { FOLD, RAIL, SIDEBAR_MIN } from '$lib/mock/chrome-motion';
	import { library, pinOf, type Pin } from '$lib/mock/library.svelte';
	import { menu, type Sheet } from '$lib/mock/menu.svelte';
	import { albumMenu, artistMenu, playlistMenu, trackMenu } from '$lib/mock/menus';
	import { press } from '$lib/mock/motion';
	import { keyed, panels, type Slot } from '$lib/mock/panels.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { artists, playlists } from '$lib/mock/screens';
	import { coverGround } from '$lib/mock/settings.svelte';
	import { tip } from '$lib/mock/tip';
	import Arranged from './Arranged.svelte';
	import Card from './Card.svelte';
	import Control from './Control.svelte';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import PanelItem from './PanelItem.svelte';

	/**
	 * The left sidebar: the navigation rows, the library's under their heading, and the pins. Below
	 * halfway to its least width it draws as the rail, a column of icons and covers alone.
	 */
	let {
		width
	}: {
		/** How wide the sidebar lays itself out, partway through a slide too. */
		width: number;
	} = $props();

	/** The cover on the rail and the room it keeps around itself, half a card's. */
	const GLANCE = 36;
	const GLANCE_PAD = 4;
	/** The rail's side padding. */
	const RAIL_PAD = 7;
	/** How long the scrollbar stays after the rows stop moving. */
	const LINGER = 2000;
	/** The length the rows fade over at the foot while the player bar floats. */
	const FOOT_FADE = 24;
	const SORTS = [
		{ id: 'alphabetical', label: 'Alphabetical' },
		{ id: 'kind', label: 'By type' }
	];
	/** The order the kinds take when the pins are sorted by type. */
	const RANKS = ['Playlist', 'Album', 'Artist', 'Song'];

	let open = $state(true);
	let sort = $state<string | null>(null);
	let reversed = $state(false);
	/** Whether the rest of the library is listed under the pins. */
	let full = $state(false);

	const at = $derived(route.now);
	const rail = $derived(width < FOLD);
	/** The rows fade out and back in as the sidebar passes from one of its two forms to the other. */
	const opacity = $derived.by(() => {
		const fold = Math.min(Math.max((SIDEBAR_MIN - width) / (SIDEBAR_MIN - RAIL), 0), 1);
		return 0.25 + 0.75 * Math.abs(1 - 2 * fold);
	});

	/** Whether the library's rows stand under their heading, which they keep while they are arranged. */
	const shelved = $derived(panels.arranging || panels.slots.library.length > 0);
	const topped = $derived(panels.arranging || panels.slots.sidebar.length > 0);

	const pins = $derived(arranged(library.pins));
	const rest = $derived(
		full
			? arranged(
					[
						...playlists.map((one) => pinOf('Playlist', one.id)),
						...albums.map((one) => pinOf('Album', one.id)),
						...artists.map((one) => pinOf('Artist', one.id))
					].filter((pin): pin is Pin => !!pin && !library.pinned(pin.id))
				)
			: []
	);

	/** The pins in the chosen order, or as they were pinned without one. */
	function arranged(list: Pin[]): Pin[] {
		if (!sort) return list;
		const byKind = sort === 'kind';
		const laid = list.toSorted(
			(one, other) =>
				(byKind ? RANKS.indexOf(one.kind) - RANKS.indexOf(other.kind) : 0) ||
				one.title.localeCompare(other.title)
		);
		return reversed ? laid.reverse() : laid;
	}

	/** Steps an order along: down, then up, then off again. */
	function choose(id: string) {
		if (sort !== id) [sort, reversed] = [id, false];
		else if (!reversed) reversed = true;
		else [sort, reversed] = [null, false];
	}

	const sortSheet = (): Sheet => ({
		width: 170,
		items: [
			...SORTS.map(({ id, label }) => ({
				id,
				label,
				selected: sort === id,
				icon: sort === id ? (reversed ? 'chevron-down' : 'chevron-up') : undefined,
				stays: true,
				onclick: () => choose(id)
			})),
			{ id: 'sidebar-pins-scope', separator: true },
			{
				id: 'sidebar-full-library',
				label: 'Show full library',
				checked: full,
				stays: true,
				onclick: () => (full = !full)
			}
		]
	});

	const here = (entry: Pin) => at.screen === entry.to.screen && at.id === entry.to.id;

	const context = (event: MouseEvent, entry: Pin) =>
		menu.at(event, `pin-${entry.id}`, () =>
			entry.kind === 'Song' && catalogue.has(entry.id)
				? trackMenu(catalogue.get(entry.id)!)
				: entry.kind === 'Album'
					? albumMenu(entry.id)
					: entry.kind === 'Artist'
						? artistMenu(entry.id)
						: playlistMenu(entry.id)
		);

	let scrolled = $state(0);
	let viewport = $state(0);
	let content = $state(0);
	let awake = $state(false);
	let sleep = 0;
	const floor = $derived(content - viewport);

	function moved(event: Event) {
		scrolled = (event.currentTarget as HTMLElement).scrollTop;
		awake = true;
		clearTimeout(sleep);
		sleep = window.setTimeout(() => (awake = false), LINGER);
	}

	$effect(() => () => clearTimeout(sleep));
</script>

{#snippet items(slot: Slot)}
	{#if panels.arranging}
		<Arranged {slot} {rail} />
	{:else}
		{#each keyed(panels.slots[slot]) as { item, key } (key)}
			<PanelItem {item} {slot} {rail} />
		{/each}
	{/if}
{/snippet}

{#snippet pin(entry: Pin)}
	{#if rail}
		<button
			type="button"
			class="pin glance"
			class:here={here(entry)}
			class:round={entry.round}
			style:--glance="calc({coverGround(GLANCE, GLANCE_PAD)}px * var(--m-smooth, 1))"
			aria-label={entry.title}
			use:press
			use:tip={{ text: entry.title, perch: 'trailing' }}
			onclick={() => route.go(entry.to)}
			oncontextmenu={(event) => context(event, entry)}
		>
			<Cover src={entry.cover} size={GLANCE} fallback={entry.icon} circle={entry.round ?? false} />
		</button>
	{:else}
		<span class="pin" class:here={here(entry)}>
			<Card
				flat
				title={entry.title}
				meta={entry.kind}
				cover={entry.cover}
				fallback={entry.icon}
				tint={here(entry) ? 'var(--m-foreground)' : 'var(--m-muted-foreground)'}
				circle={entry.round ?? false}
				onplay={() => route.go(entry.to)}
				onpress={() => route.go(entry.to)}
				oncontext={(event: MouseEvent) => context(event, entry)}
			/>
		</span>
	{/if}
{/snippet}

<nav class="sidebar" aria-label="Sidebar" style:width="{width}px">
	<div
		class="rows"
		class:rail
		style:padding-inline={rail ? `${RAIL_PAD + (width - RAIL) / 2}px` : undefined}
		style:--passed="{Math.min(scrolled, 24)}px"
		style:--foot="{floats() ? FOOT_FADE : 0}px"
		class:passed={scrolled > 0 || floats()}
		bind:clientHeight={viewport}
		onscroll={moved}
	>
		<div
			class="column"
			style:opacity={opacity < 1 ? opacity : undefined}
			bind:clientHeight={content}
		>
			{@render items('sidebar')}

			{#if !rail && shelved}
				<span class="heading">Library</span>
			{:else if topped && shelved}
				<span class="divider"></span>
			{/if}
			{@render items('library')}
			{#if !rail && shelved}<span class="gap"></span>{/if}

			{#if rail}
				<div class="group">
					<button
						type="button"
						class="row"
						class:lit={open}
						aria-label="Pinned"
						aria-expanded={open}
						use:press
						use:tip={{ text: 'Pinned', perch: 'trailing' }}
						onclick={() => (open = !open)}
					>
						<Icon name="pin" />
					</button>
				</div>
			{:else}
				<div class="group">
					<button type="button" class="fold" aria-expanded={open} onclick={() => (open = !open)}>
						<Icon name={open ? 'chevron-down' : 'chevron-right'} size={12} />
						<span class="eyebrow">Pinned</span>
					</button>
					{#if open}
						<Control
							icon="arrow-up-down"
							title="Sort"
							small
							tint={sort ? 'primary' : 'muted'}
							selected={menu.owner === 'pins-sort'}
							expanded={menu.owner === 'pins-sort'}
							onclick={(event) =>
								menu.from(event.currentTarget as Element, 'pins-sort', sortSheet, { align: 'end' })}
						/>
					{/if}
				</div>
			{/if}

			{#if open}
				{#if pins.length || rest.length}
					<div class="pins">
						{#each [...pins, ...rest] as entry (entry.id)}
							{@render pin(entry)}
						{/each}
					</div>
				{:else if !rail}
					<div class="vacancy"><Icon name="pin" size={31} /><span>Nothing here</span></div>
				{/if}
			{/if}
		</div>
	</div>
	{#if floor > 0}
		<div class="track" class:awake aria-hidden="true">
			<span style:height="{(viewport / content) * 100}%" style:top="{(scrolled / content) * 100}%"
			></span>
		</div>
	{/if}
</nav>

<style>
	/* the last pixel is the panel's own edge, which the sheet draws over */
	.sidebar {
		position: relative;
		display: flex;
		flex: none;
		height: 100%;
		padding-right: 1px;
		background: var(--m-sidebar);
	}

	.rows {
		flex: 1;
		min-width: 0;
		padding-inline: 10.5px;
		overflow-x: hidden;
		overflow-y: auto;
		scrollbar-width: none;
	}

	.rows::-webkit-scrollbar {
		display: none;
	}

	/* the rows start right under the title bar, so they fade out there as they scroll away, and at
	   the foot while the player bar floats */
	.rows.passed {
		mask-image:
			linear-gradient(transparent, #000 var(--passed)),
			linear-gradient(to top, transparent, #000 var(--foot));
		mask-composite: intersect;
	}

	/* the rows start a pad under the title bar and keep a quarter rem apart */
	.column {
		display: flex;
		flex-direction: column;
		gap: 3.5px;
		padding: 8px 0 calc(10.5px + var(--m-bottom, 0px));
	}

	/* a ghost button with its label at the start, lit with the accent while its page shows */
	.row {
		display: flex;
		flex: none;
		align-items: center;
		gap: 8.75px;
		height: 32px;
		padding: 0 12px;
		border: 0;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
		background: none;
		color: var(--m-muted-foreground);
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.rail .row {
		align-self: center;
	}

	.row:hover {
		background: var(--m-table-hover);
		transition-duration: 0s;
	}

	.row:active {
		background: var(--m-sidebar-accent);
	}

	.row.lit {
		color: var(--m-foreground);
	}

	/* the heading over the library rows, starting where their glyphs start */
	.heading {
		display: flex;
		flex: none;
		align-items: center;
		height: 26px;
		margin-top: 8px;
		padding-left: 12px;
		color: var(--m-muted-foreground);
		font-size: 12px;
		font-weight: 500;
	}

	.divider {
		flex: none;
		height: 1px;
		margin: 3.5px 7px;
		background: var(--m-sidebar-border);
	}

	.gap {
		flex: none;
		height: 8px;
	}

	/* the sort button's glyph lines up with a trailing glyph of the rows above */
	.group {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		height: 26px;
		margin: 8px 0 2px;
		padding: 0 3.5px 0 7px;
	}

	.rail .group {
		justify-content: center;
		height: auto;
		padding: 0;
	}

	.fold {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: 3.5px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--m-muted-foreground);
		font: inherit;
		font-size: 12px;
		font-weight: 600;
		cursor: pointer;
	}

	.eyebrow {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	/* the pinned entries stand a little further apart than the rows above them */
	.pins {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 4px;
	}

	.pin {
		display: flex;
		flex: none;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		color: var(--m-muted-foreground);
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	/* a cover alone, on a ground that hugs it */
	.pin.glance {
		align-self: center;
		width: 44px;
		height: 44px;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		border-radius: var(--glance);
		background: none;
		cursor: pointer;
	}

	.pin.glance.round {
		border-radius: 50%;
		corner-shape: round;
	}

	.pin:hover {
		background: var(--m-table-hover);
		transition-duration: 0s;
	}

	.pin.here {
		background: var(--m-sidebar-accent);
		color: var(--m-foreground);
	}

	.vacancy {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 16px;
		height: 88px;
		padding: 0 7px;
		color: var(--m-muted-foreground);
		font-size: 13px;
	}

	.vacancy > :global(svg) {
		opacity: 0.35;
	}

	/* it only marks where the rows are while they scroll */
	.track {
		position: absolute;
		top: 4px;
		right: 3px;
		bottom: calc(4px + var(--m-bottom, 0px));
		width: 6px;
		opacity: 0;
		pointer-events: none;
		transition: opacity 250ms var(--m-ease-out-quad);
	}

	.track.awake {
		opacity: 1;
	}

	.track span {
		position: absolute;
		right: 0;
		width: 6px;
		border-radius: 999px;
		background: color-mix(in srgb, var(--m-muted-foreground) 35%, transparent);
	}
</style>
