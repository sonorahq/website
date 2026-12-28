<script module lang="ts">
	import { SvelteMap } from 'svelte/reactivity';

	/** What a row that is no song stands for: whether it plays, what opens and plays it, and its menu. */
	export type Subject = {
		current: boolean;
		play?: () => void;
		open: () => void;
		menu: (event: MouseEvent) => void;
		/** Whether its menu is up. */
		held: boolean;
		fallback: string;
		circle?: boolean;
	};

	/** Which columns the listener turned on or off, by the set of columns a table offers. */
	const chosen = new SvelteMap<string, boolean>();

	/** The desktop's `table_stack` at each row size. A row at the first one has no room for two lines. */
	const heights: Record<string, number> = { Compact: 47, Regular: 52, Spacious: 56 };
	/** How wide one digit of a row's number stands and what the column keeps beside them. */
	const DIGIT = 12 * 0.64;
	const NUMBER_ROOM = 14;
</script>

<script lang="ts">
	import { catalogue, shelf } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { downloads } from '$lib/mock/downloads.svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { trackMenu } from '$lib/mock/menus';
	import { settings } from '$lib/mock/settings.svelte';
	import { PADDING, resolve, SORT_ROOM, THUMB, type Spec } from '$lib/mock/table';
	import {
		arranged,
		blankIn,
		textOf,
		tools,
		trackAxes,
		trackWords,
		type Axis,
		type Listing,
		type Row
	} from '$lib/mock/tools.svelte';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Like from './Like.svelte';
	import { usePage } from './page.svelte';
	import Ring from './Ring.svelte';
	import Runout from './Runout.svelte';

	/**
	 * A list of songs in columns, or of the albums, artists or playlists its `subject` tells of. Its text lines up with the rest of a page that gives it the whole
	 * width, and its head sticks to the page's top, or under the compact hero. A right click on the
	 * head picks the columns, and one that no row has a value for is left out.
	 * The title bar's search, order and filters work on every table but a framed one.
	 */
	let {
		columns = [],
		rows = [],
		framed = false,
		headless = framed,
		album = '',
		playlist = '',
		history = false,
		artist = '',
		origin = null,
		subject = undefined,
		axes = undefined,
		words = trackWords,
		random = false,
		leads = undefined
	}: {
		columns?: Spec[];
		rows?: Row[];
		/** Whether the table stands among other content of the page, inside its side padding. */
		framed?: boolean;
		/** Leaves the head out, as the songs on an artist's page do. A framed table has none unless told. */
		headless?: boolean;
		/** The album, playlist or history page the rows belong to, which the menu adapts to. */
		album?: string;
		playlist?: string;
		history?: boolean;
		/** The artist whose page lists the rows, whose name the rows then leave out. */
		artist?: string;
		/** What a row started from the table plays from, for the queue to name. */
		origin?: { name: string; kind: string } | null;
		/** Tells what a row stands for when it is no song. */
		subject?: (row: Row) => Subject;
		/** What the Filters menu offers, a song's own without any. */
		axes?: Axis[];
		/** What the search looks for its words in. */
		words?: (row: Row) => string[];
		/** Whether the rows can be put in a random order. */
		random?: boolean;
		/** The rows that stay in front in every order and take no number. */
		leads?: (row: Row) => boolean;
	} = $props();

	const HEAD = 32;
	const SORT_ARROW = 12;
	const GLYPH = 10;
	const HIT = 18;

	let room = $state(0);
	let heads = $state(new Map<string, number>());
	let selected = $state<string | null>(null);
	let element = $state<HTMLDivElement>();

	const page = usePage();
	const height = $derived(heights[settings.rowSize] ?? heights.Regular);
	/** How far in from its parent the table stands, so what its outer cells hold lines up with the page. */
	const gutter = $derived(framed ? -PADDING : 24 - PADDING);

	const listing = $derived<Listing>({
		columns,
		rows,
		axes: axes ?? (history ? [] : trackAxes()),
		words,
		random,
		leads
	});
	/** The visitor's choices for this page, which a table among other content does not follow. */
	const choices = $derived(framed ? null : tools.here);
	const sorting = $derived(choices?.sorting ?? null);
	const ordered = $derived(
		choices ? arranged(listing, choices, tools.query) : rows.map((row, at) => ({ row, at }))
	);
	const led = $derived(leads ? ordered.filter(({ row }) => leads(row)).length : 0);

	$effect(() => {
		if (!framed) return tools.offer(listing);
	});

	/** A column with no value in any row stays out, as the desktop drops a blank one. */
	const blank = $derived(blankIn(listing));
	const set = $derived(columns.map((spec) => spec.key).join());
	const on = (spec: Spec) => chosen.get(`${set} ${spec.key}`) ?? !spec.optional;

	/** The columns as the listener set them, with the numbers only as wide as the longest of them. */
	const specs = $derived.by(() => {
		const digits = Math.max(String(rows.length).length, 2);
		return columns
			.filter((spec) => spec.folds || on(spec))
			.map((spec): Spec => {
				if (spec.key === 'index')
					return { ...spec, align: 'left', fixed: Math.ceil(DIGIT * digits) + NUMBER_ROOM };
				if (spec.folds) return { ...spec, optional: !on(spec) };
				return { ...spec, optional: false };
			})
			.map((spec) => (height === heights.Compact ? { ...spec, folds: false } : spec));
	});
	const laid = $derived(room > 0 ? resolve(specs, room, heads, blank) : []);
	/** The rule under a row starts where the text of the first column past the anchored ones does. */
	const ruled = $derived(
		laid.reduce((sum, column) => sum + (column.spec.anchored ? column.width : 0), PADDING)
	);

	$effect(() => {
		if (!page || !element || headless) return;
		page.table = element;
		page.head = HEAD;
		return () => {
			page.table = null;
			page.head = 0;
		};
	});

	/** The columns a table offers, checked while they show. The title always does. */
	function columnMenu() {
		return {
			items: columns
				.filter((spec) => spec.key !== 'title' && !blank.has(spec.key))
				.map((spec) => ({
					id: spec.key,
					label: spec.label || 'Cover',
					checked: on(spec),
					stays: true,
					onclick: () => chosen.set(`${set} ${spec.key}`, !on(spec))
				}))
		};
	}

	$effect(() => {
		if (!element) return;
		const font = getComputedStyle(element).font;
		const context = document.createElement('canvas').getContext('2d');
		if (!context) return;
		context.font = font.replace(/\d+(\.\d+)?px/, '14px');
		heads = new Map(
			columns.map((spec) => [spec.key, spec.icon ? 14 : context.measureText(spec.label).width])
		);
	});

	function cycle(spec: Spec) {
		if (spec.sortable !== false) choices?.cycle(spec.key, spec.first);
	}

	const inner = (at: number) =>
		Math.max(
			laid[at].spec.key === 'index'
				? Math.ceil(heads.get('index') ?? 0) + SORT_ROOM
				: laid[at].width - PADDING * 2,
			24
		);

	/** Where a head's sort arrow starts: at the far end of a left label, before a right one and after a centred one. */
	function arrow(at: number) {
		const column = laid[at];
		const width = inner(at);
		const head = Math.min(heads.get(column.spec.key) ?? 0, width);
		const gap = SORT_ROOM - SORT_ARROW;
		if (column.spec.align === 'right')
			return PADDING + width - Math.min(head, width - SORT_ROOM) - gap - SORT_ARROW;
		if (column.spec.align === 'center')
			return Math.min(PADDING + width / 2 + head / 2 + gap, column.width - SORT_ARROW);
		return PADDING + width - SORT_ARROW;
	}

	function start(row: Row, at: number) {
		if (subject) return subject(row).play?.();
		if (row.id === player.id) {
			player.toggle();
			return;
		}
		if (!origin) {
			player.select(row.id);
			return;
		}
		const ids = ordered.map((entry) => entry.row.id);
		player.play(
			ids.slice(ids.indexOf(row.id) >= 0 ? ids.indexOf(row.id) : at),
			origin.name,
			origin.kind
		);
	}

	/** Opens the menu of what the row stands for. */
	function context(event: MouseEvent, row: Row) {
		if (subject) return subject(row).menu(event);
		const track = catalogue.get(row.id);
		if (track)
			menu.at(event, `track-${row.id}`, () => trackMenu(track, { album, playlist, history }));
	}

	/** Whether the row names its artists under the title, which an album page does only for a guest. */
	function under(row: Row, carries: Spec | null) {
		if (!row.artist) return false;
		if (album) return row.artist !== shelf.get(album)?.artist;
		return carries?.key === 'artist' && row.artist !== artist;
	}
</script>

<div
	class="table"
	bind:this={element}
	bind:clientWidth={room}
	style:margin-inline="{gutter}px"
	style:width="calc(100% - {gutter * 2}px)"
	style:--rule="{ruled}px"
	role="grid"
	aria-rowcount={ordered.length + (headless ? 0 : 1)}
>
	{#if !headless}
		<div
			class="head"
			style:height="{HEAD}px"
			style:top="{page?.stick ?? 0}px"
			style:opacity={page?.lit ?? 1}
			role="row"
			tabindex="-1"
			oncontextmenu={(event) => menu.at(event, 'table-columns', columnMenu)}
		>
			{#each laid as column, at (column.spec.key)}
				{@const spec = column.spec}
				{@const direction = sorting?.key === spec.key ? sorting.order : null}
				<div
					class="heading {spec.align ?? 'left'}"
					class:sortable={spec.sortable !== false}
					role="columnheader"
					tabindex={spec.sortable !== false ? 0 : undefined}
					aria-label={spec.label}
					aria-sort={direction ?? undefined}
					style:width="{column.width}px"
					onclick={() => cycle(spec)}
					onkeydown={(event) => {
						if (event.key === 'Enter' || event.key === ' ') {
							event.preventDefault();
							cycle(spec);
						}
					}}
				>
					<span
						class="label"
						style:width="{inner(at)}px"
						style:padding-left={spec.sortable !== false && spec.align === 'right'
							? `${SORT_ROOM}px`
							: undefined}
						style:padding-right={spec.sortable !== false && (spec.align ?? 'left') === 'left'
							? `${SORT_ROOM}px`
							: undefined}
					>
						{#if spec.icon}<Icon name={spec.icon} size={14} />{:else}{spec.label}{/if}
					</span>
					{#if spec.sortable !== false}
						<span class="arrow" class:sorted={direction !== null} style:left="{arrow(at)}px">
							<Icon
								name={direction === 'ascending'
									? 'chevron-up'
									: direction === 'descending'
										? 'chevron-down'
										: 'chevrons-up-down'}
								size={SORT_ARROW}
							/>
						</span>
					{/if}
				</div>
			{/each}
		</div>
	{/if}

	{#each ordered as { row, at }, place (row.id)}
		{@const thing = subject?.(row)}
		{@const current = thing ? thing.current : row.id === player.id}
		{@const held = thing ? thing.held : menu.owner === `track-${row.id}`}
		<div
			class="row"
			class:playing={current}
			class:selected={selected === row.id || held}
			data-current={current || undefined}
			style:height="{height}px"
			role="row"
			tabindex="-1"
			aria-selected={selected === row.id}
			onpointerdown={(event) => {
				if (event.button === 0 || (event.button === 2 && selected !== row.id)) selected = row.id;
			}}
			ondblclick={() => (thing ? thing.open() : start(row, at))}
			oncontextmenu={(event) => context(event, row)}
			onkeydown={(event) => {
				if (event.key !== 'Enter' || event.target !== event.currentTarget) return;
				if (thing) thing.open();
				else start(row, at);
			}}
		>
			<span class="ground" aria-hidden="true"></span>
			{#each laid as column (column.spec.key)}
				{@const key = column.spec.key}
				<span
					class="cell {column.spec.align ?? 'left'}"
					role="gridcell"
					style:width="{column.width}px"
				>
					{#if key === 'index'}
						<span class="transport">
							<span class="resting" class:sounding={current && player.playing}>
								{#if current}
									<Icon name={player.playing ? 'music-2' : 'pause'} size={GLYPH} />
								{:else if place >= led}
									{album ? at + 1 : place - led + 1}
								{/if}
							</span>
							{#if !thing || thing.play}<button
									type="button"
									class="hit"
									style:width="{HIT}px"
									style:height="{HIT}px"
									aria-label={current && player.playing ? 'Pause' : current ? 'Resume' : 'Play'}
									onpointerdown={(event) => event.stopPropagation()}
									onclick={() => start(row, at)}
								>
									<Icon name={current && player.playing ? 'pause' : 'play'} size={GLYPH} />
								</button>{/if}
						</span>
					{:else if key === 'cover'}
						<Cover
							src={row.cover}
							size={THUMB}
							fallback={thing?.fallback ?? 'music'}
							circle={thing?.circle ?? false}
						/>
					{:else if key === 'title' && thing}
						<span class="title"><span class="top"><Runout text={row.title} /></span></span>
					{:else if key === 'title'}
						{@const saving = downloads.state(row.id)}
						{@const named = under(row, column.carries)}
						<span class="title" class:stacked={named}>
							<span class="top">
								<Runout text={row.title} />
								{#if saving && saving !== 'waiting'}
									<span class="saving" title={saving === 'done' ? 'Downloaded' : undefined}>
										<Ring done={saving === 'done' ? 1 : (downloads.of(row.id) ?? 0)} backdrop />
									</span>
								{/if}
								<span class="like" class:kept={player.likes(row.id)}>
									<Like id={row.id} small />
								</span>
							</span>
							{#if named}
								<span class="under"><Runout text={textOf(row, 'artist')} /></span>
							{/if}
						</span>
					{:else}
						<span class="text" class:tabular={key === 'length'}>
							<Runout text={textOf(row, key)} />
						</span>
					{/if}
				</span>
			{/each}
		</div>
	{:else}
		{#if rows.length}<p role="status">No matches</p>{/if}
	{/each}
</div>

<style>
	.table {
		display: flex;
		flex: none;
		flex-direction: column;
		min-width: 0;
		box-sizing: border-box;
		font-size: 14px;
		line-height: 1.25;
	}

	/* the head has no ground of its own. The page shades what passes under it */
	.head {
		position: sticky;
		z-index: 3;
		display: flex;
		flex: none;
		color: var(--m-table-head-foreground);
	}

	.head:focus {
		outline: none;
	}

	.heading {
		position: relative;
		display: flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		padding: 0 8px;
		transition: color var(--m-dim) var(--m-ease-out-quad);
	}

	.heading.sortable {
		cursor: pointer;
	}

	.heading.sortable:hover {
		color: var(--m-foreground);
		transition-duration: 0s;
	}

	.label {
		display: flex;
		flex: none;
		box-sizing: border-box;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
	}

	.heading.center .label {
		justify-content: center;
	}

	.heading.right .label {
		justify-content: flex-end;
	}

	.arrow {
		position: absolute;
		top: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		color: var(--m-table-head-foreground);
		visibility: hidden;
	}

	.arrow.sorted {
		color: var(--m-foreground);
		visibility: visible;
	}

	.heading:hover .arrow {
		visibility: visible;
	}

	.row {
		position: relative;
		display: flex;
		flex: none;
		width: 100%;
		box-sizing: border-box;
		padding-bottom: 1px;
		cursor: default;
	}

	.row:focus {
		outline: none;
	}

	/* a row's fill reaches past its outer cells and covers the rule over it */
	.ground {
		position: absolute;
		inset: -1px -10px 0;
		border-radius: var(--m-round-row, var(--m-radius));
		corner-shape: var(--m-corner-row, round);
		/* a hover lights the row at once and lets it go over the desktop's DIM */
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.row:hover .ground {
		background: var(--m-table-hover);
		transition-duration: 0s;
	}

	.row.playing .ground {
		background: var(--m-muted);
	}

	.row.selected .ground {
		background: var(--m-table-active);
	}

	.row:is(.playing, .selected) + .row .ground {
		top: 0;
	}

	.row::after {
		content: '';
		position: absolute;
		right: 8px;
		bottom: 0;
		left: var(--rule);
		height: 1px;
		background: var(--m-table-row-border);
		transition: opacity var(--m-dim) var(--m-ease-out-quad);
	}

	/* a fill hides the rules on both its sides */
	.row:is(:hover, .playing, .selected)::after,
	.row:has(+ .row:is(:hover, .playing, .selected))::after,
	.row:last-child::after {
		opacity: 0;
		transition-duration: 0s;
	}

	.cell {
		position: relative;
		display: flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		min-width: 0;
		padding: 0 8px;
		white-space: nowrap;
	}

	.cell.center {
		justify-content: center;
	}

	.cell.right {
		justify-content: flex-end;
	}

	.text {
		min-width: 0;
		font-size: 13px;
		color: var(--m-muted-foreground);
	}

	.tabular {
		font-variant-numeric: tabular-nums;
	}

	.transport {
		position: relative;
		display: flex;
		align-items: center;
		height: 18px;
	}

	.resting {
		display: flex;
		align-items: center;
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		color: var(--m-muted-foreground);
	}

	.resting.sounding {
		color: var(--m-foreground);
	}

	.hit {
		position: absolute;
		left: 0;
		display: flex;
		align-items: center;
		padding: 0;
		border: 0;
		background: none;
		color: var(--m-foreground);
		cursor: pointer;
		visibility: hidden;
	}

	.row:hover .resting {
		visibility: hidden;
	}

	.row:hover .hit {
		visibility: visible;
	}

	.title {
		display: flex;
		min-width: 0;
		flex: 1;
		flex-direction: column;
		justify-content: center;
	}

	.title.stacked {
		gap: 5.25px;
	}

	.top {
		display: flex;
		align-items: center;
		gap: 5.25px;
		min-width: 0;
		line-height: 1.1;
		height: 1.1em;
	}

	.under {
		min-width: 0;
		font-size: 12px;
		line-height: 1.1;
		color: var(--m-muted-foreground);
	}

	p {
		margin: 0;
		padding: 28px 0;
		color: var(--m-muted-foreground);
		text-align: center;
	}

	.saving,
	.like {
		display: flex;
		flex: none;
	}

	.like {
		visibility: hidden;
	}

	.row:hover .like,
	.row.selected .like,
	.like.kept {
		visibility: visible;
	}
</style>
