<script module lang="ts">
	/** The desktop's column ranks: the lower a column ranks, the sooner a narrow table drops it. */
	export const rank = { spare: 10, nice: 30, handy: 50, useful: 70, essential: 90 } as const;

	/**
	 * One column of a track table, the desktop's `ColumnSpec`. It is `fixed` pixels wide, takes a
	 * `fill` share of the room the fixed ones leave, or is the `thumb` of the row's cover.
	 */
	export type Spec = {
		key: string;
		label: string;
		/** An icon the head draws in place of its label. */
		icon?: string;
		align?: 'left' | 'center' | 'right';
		fixed?: number;
		fill?: number;
		thumb?: boolean;
		/** Whether the column keeps its place and size at the row's start, as the number does. */
		anchored?: boolean;
		sortable?: boolean;
		/** The order the first click sorts in. */
		first?: 'ascending' | 'descending';
		rank: number;
		/** Whether the column stays out until the listener turns it on. */
		optional?: boolean;
		/** Whether the column draws under the title once it is off or the table runs short of room. */
		folds?: boolean;
		/** Whether the column keeps its width as the table widens or narrows. */
		rigid?: boolean;
	};

	/** A column as the table lays it out, with the folding column it carries under its value. */
	export type Resolved = { spec: Spec; width: number; floor: number; carries: Spec | null };

	const SLACK = 2;
	const MIN_FLEX = 96;
	const MIN_RIGID = 48;
	const MIN_TABLE = 160;
	const COMFORT = 164;
	/** How many times its usual room the title wants once a column folds under it. */
	const STACKED_COMFORT = 2;
	export const PADDING = 8;
	export const TRAIL = 4;
	const SORT_ROOM = 16;
	const CUSHION = 1;
	/** The cover in a row and the room its column keeps, the desktop's `table_thumb` with padding. */
	export const THUMB = 36;

	const fills = (spec: Spec) => spec.fill !== undefined;
	const natural = (spec: Spec) => (spec.thumb ? THUMB + PADDING * 2 : (spec.fixed ?? 0));
	const chrome = (spec: Spec) =>
		PADDING * 2 + (spec.sortable !== false ? SORT_ROOM : 0) + TRAIL + CUSHION;

	function floor(spec: Spec, head: number) {
		const bare =
			spec.anchored || spec.thumb
				? natural(spec)
				: fills(spec)
					? MIN_FLEX
					: Math.min(spec.fixed ?? 0, MIN_RIGID);
		return spec.anchored ? bare : Math.max(bare, head + chrome(spec));
	}

	function comfort(spec: Spec, head: number) {
		const wish = fills(spec) ? COMFORT : natural(spec);
		return Math.max(wish, floor(spec, head));
	}

	/** The highest ranked filling column left, which a folded column draws under. */
	function hostOf(visible: Spec[]) {
		let host: Spec | null = null;
		for (const spec of visible) if (fills(spec) && (!host || spec.rank >= host.rank)) host = spec;
		return host;
	}

	/**
	 * The desktop's `resolve`: drops the lowest ranked columns until the rest fit `room`, folding the
	 * artist column under the title first, then spreads the room by each filling column's share.
	 */
	export function resolve(
		specs: Spec[],
		room: number,
		heads: Map<string, number>,
		blank: Set<string>
	): Resolved[] {
		const available = Math.max(room - SLACK, MIN_TABLE);
		const head = (spec: Spec) => heads.get(spec.key) ?? 0;
		const visible = specs.filter((spec) => !spec.optional && !blank.has(spec.key));
		let folded = specs.find((spec) => spec.folds && spec.optional && !blank.has(spec.key)) ?? null;

		while (visible.filter((spec) => !spec.anchored).length > 1) {
			const host = folded ? hostOf(visible) : null;
			const wanted = (boost: number) =>
				visible.reduce(
					(total, spec) => total + comfort(spec, head(spec)) * (spec === host ? boost : 1),
					0
				);
			const lowest = (eligible: (spec: Spec) => boolean) => {
				let found = -1;
				visible.forEach((spec, at) => {
					if (spec.anchored || !eligible(spec)) return;
					if (found < 0 || spec.rank <= visible[found].rank) found = at;
				});
				return found < 0 ? null : found;
			};
			const crowded =
				host && wanted(STACKED_COMFORT) > available
					? lowest((spec) => fills(spec) && spec !== host)
					: null;
			let evicted = crowded ?? (wanted(1) > available ? lowest(() => true) : null);
			if (evicted === null) break;
			const folding = visible.findIndex((spec) => spec.folds);
			if (folding >= 0 && fills(visible[evicted])) {
				folded = visible[folding];
				evicted = folding;
			}
			visible.splice(evicted, 1);
		}
		const host = folded ? hostOf(visible) : null;

		const settled = visible
			.filter((spec) => !fills(spec))
			.reduce((sum, spec) => sum + natural(spec), 0);
		const free = visible.filter(fills).reduce((sum, spec) => sum + (spec.fill ?? 0), 0);
		const spare = Math.max(available - settled, 0);
		const tracks = visible.map((spec) => {
			const least = floor(spec, head(spec));
			const width = fills(spec) && free > 0 ? spare * ((spec.fill ?? 0) / free) : natural(spec);
			return { spec, width: Math.max(width, least), floor: least };
		});

		const elastic = (spec: Spec) => !spec.anchored && !spec.thumb;
		const flexes = (spec: Spec) => elastic(spec) && !spec.rigid;
		const total = () => tracks.reduce((sum, track) => sum + track.width, 0);
		let excess = total() - available;
		for (const stage of [flexes, elastic]) {
			if (excess <= 0) break;
			const slack = tracks
				.filter((track) => stage(track.spec))
				.reduce((sum, track) => sum + Math.max(track.width - track.floor, 0), 0);
			if (slack <= 0) continue;
			const take = Math.min(excess, slack);
			for (const track of tracks.filter((track) => stage(track.spec))) {
				const share = Math.max(track.width - track.floor, 0) / slack;
				track.width = Math.max(track.width - take * share, track.floor);
			}
			excess -= take;
		}
		const residual = available - total();
		if (Math.abs(residual) >= 0.01) {
			const takes = (track: (typeof tracks)[number]) =>
				elastic(track.spec) && track.width + residual >= track.floor;
			let last = tracks.findLastIndex((track) => takes(track) && flexes(track.spec));
			if (last < 0) last = tracks.findLastIndex(takes);
			if (last >= 0) tracks[last].width += residual;
		}

		return tracks.map((track) => ({ ...track, carries: track.spec === host ? folded : null }));
	}
</script>

<script lang="ts">
	import { clock, shelf, type Track } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { downloads } from '$lib/mock/downloads.svelte';
	import { menu } from '$lib/mock/menu.svelte';
	import { trackMenu } from '$lib/mock/menus';
	import { settings } from '$lib/mock/settings.svelte';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Like from './Like.svelte';
	import Ring from './Ring.svelte';

	type Row = Track & Record<string, unknown>;

	let {
		columns = [],
		rows = [],
		framed = false,
		album = '',
		playlist = '',
		history = false,
		artist = '',
		origin = null
	}: {
		columns?: Spec[];
		rows?: Row[];
		/** Whether the table stands inset with rounded corners and a border, its head not sticking. */
		framed?: boolean;
		/** The album, playlist or history page the rows belong to, which the menu adapts to. */
		album?: string;
		playlist?: string;
		history?: boolean;
		/** The artist whose page lists the rows, whose name the rows then leave out. */
		artist?: string;
		/** What a row started from the table plays from, for the queue to name. */
		origin?: { name: string; kind: string } | null;
	} = $props();

	/** The desktop's `table_stack` and `header` at the regular row size. */
	const ROW = 52;
	const HEAD = 32;
	const SORT_ARROW = 12;
	const GLYPH = 10;
	const HIT = 18;

	let room = $state(0);
	let heads = $state(new Map<string, number>());
	let sorting = $state<{ key: string; order: 'ascending' | 'descending' } | null>(null);
	let selected = $state<string | null>(null);
	let element = $state<HTMLDivElement>();

	/** A column with no value in any row stays out, as the desktop drops a blank one. */
	const blank = $derived(
		new Set(
			columns
				.filter((spec) => !spec.anchored && !spec.thumb && spec.key !== 'title')
				.filter((spec) => rows.every((row) => !value(row, spec.key)))
				.map((spec) => spec.key)
		)
	);
	const laid = $derived(room > 0 ? resolve(columns, room, heads, blank) : []);

	const ordered = $derived.by(() => {
		const indexed = rows.map((row, at) => ({ row, at }));
		if (!sorting) return indexed;
		const { key, order } = sorting;
		const sign = order === 'ascending' ? 1 : -1;
		return [...indexed].sort((one, other) => {
			if (key === 'index') return (one.at - other.at) * sign;
			const [a, b] = [sortable(one.row, key), sortable(other.row, key)];
			return (a < b ? -1 : a > b ? 1 : one.at - other.at) * sign;
		});
	});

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

	function value(row: Row, key: string): string {
		if (key === 'album') return shelf.get(row.album)?.title ?? '';
		if (key === 'artist') return row.artist;
		if (key === 'length') return clock(row.length);
		const raw = row[key];
		return raw === undefined || raw === null ? '' : String(raw);
	}

	function sortable(row: Row, key: string): string | number {
		if (key === 'length') return row.length;
		if (key === 'plays') return Number(String(row.plays).replaceAll(',', '')) || 0;
		if (key === 'added' || key === 'at') return Date.parse(value(row, key)) || 0;
		return value(row, key).toLocaleLowerCase();
	}

	/** The desktop's `cycle`: the first click sorts the column its usual way, the next reverses it, the third lets go. */
	function cycle(spec: Spec) {
		if (spec.sortable === false) return;
		const first = spec.first ?? 'ascending';
		if (sorting?.key !== spec.key) sorting = { key: spec.key, order: first };
		else if (sorting.order === first)
			sorting = { key: spec.key, order: first === 'ascending' ? 'descending' : 'ascending' };
		else sorting = null;
	}

	const inner = (at: number) =>
		Math.max(laid[at].width - PADDING * 2 - (at + 1 === laid.length ? TRAIL : 0), 24);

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

	/** Whether the row names its artists under the title, which an album page does only for a guest. */
	function under(row: Row, carries: Spec | null) {
		if (!row.artist) return false;
		if (album) return row.artist !== shelf.get(album)?.artist;
		return carries?.key === 'artist' && row.artist !== artist;
	}
</script>

<div
	class="table"
	class:framed
	class:frosted={settings.blur && !framed}
	bind:this={element}
	bind:clientWidth={room}
	role="grid"
>
	<div class="head" style:height="{HEAD}px" role="row">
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

	{#each ordered as { row, at }, place (row.id)}
		{@const current = row.id === player.id}
		{@const held = menu.owner === `track-${row.id}`}
		<div
			class="row"
			class:playing={current}
			class:selected={selected === row.id || held}
			data-current={current || undefined}
			style:height="{ROW}px"
			role="row"
			tabindex="-1"
			aria-selected={selected === row.id}
			onpointerdown={(event) => {
				if (event.button === 0 || (event.button === 2 && selected !== row.id)) selected = row.id;
			}}
			ondblclick={() => start(row, at)}
			oncontextmenu={(event) =>
				menu.at(event, `track-${row.id}`, () => trackMenu(row, { album, playlist, history }))}
			onkeydown={(event) => {
				if (event.key === 'Enter') start(row, at);
			}}
		>
			{#each laid as column, index (column.spec.key)}
				{@const key = column.spec.key}
				{@const last = index + 1 === laid.length}
				<span
					class="cell {column.spec.align ?? 'left'}"
					style:width="{column.width}px"
					style:padding-right={last ? `${PADDING + TRAIL}px` : undefined}
				>
					{#if key === 'index'}
						<span class="transport">
							<span class="resting">
								{#if current}
									<Icon name={player.playing ? 'music-2' : 'pause'} size={GLYPH} />
								{:else}
									{album ? at + 1 : place + 1}
								{/if}
							</span>
							<button
								type="button"
								class="hit"
								style:width="{HIT}px"
								style:height="{HIT}px"
								aria-label={current && player.playing ? 'Pause' : current ? 'Resume' : 'Play'}
								onpointerdown={(event) => event.stopPropagation()}
								onclick={() => start(row, at)}
							>
								<Icon name={current && player.playing ? 'pause' : 'play'} size={GLYPH} />
							</button>
						</span>
					{:else if key === 'cover'}
						<Cover src={row.cover} size={THUMB} />
					{:else if key === 'title'}
						{@const saving = downloads.state(row.id)}
						{@const named = under(row, column.carries)}
						<span class="title" class:stacked={named}>
							<span class="top">
								<span class="name">{row.title}</span>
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
								<span class="under">{row.artist}</span>
							{/if}
						</span>
					{:else}
						<span class="text" class:tabular={key === 'length'}>{value(row, key)}</span>
					{/if}
				</span>
			{/each}
		</div>
	{/each}
</div>

<style>
	.table {
		display: flex;
		flex: none;
		flex-direction: column;
		width: 100%;
		min-width: 0;
		font-size: 14px;
	}

	.table.framed {
		box-sizing: border-box;
		border: 1px solid var(--m-border);
		border-radius: var(--m-radius);
		overflow: hidden;
	}

	.head,
	.row {
		display: flex;
		align-items: stretch;
		width: 100%;
		box-sizing: border-box;
		border-bottom: 1px solid var(--m-table-row-border);
	}

	/* the head sticks to the top of the page, frosted like a menu while blurs are on */
	.head {
		position: sticky;
		top: 0;
		z-index: 2;
		flex: none;
		background: var(--m-table-head);
		color: var(--m-table-head-foreground);
	}

	.frosted .head {
		background: color-mix(in srgb, var(--m-popover) 82%, transparent);
		backdrop-filter: blur(8px);
	}

	.framed .head {
		position: static;
	}

	.framed .row:last-child {
		border-bottom: 0;
	}

	.heading {
		position: relative;
		display: flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		padding: 0 8px;
		overflow: hidden;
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
		text-overflow: ellipsis;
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

	/* a hover lights the row at once and lets it go over the desktop's DIM */
	.row {
		flex: none;
		cursor: default;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.row:hover {
		background: var(--m-table-hover);
		transition-duration: 0s;
	}

	.row.playing {
		background: var(--m-muted);
	}

	.row.selected {
		background: var(--m-table-active);
	}

	.row:focus {
		outline: none;
	}

	.cell {
		display: flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		min-width: 0;
		padding: 0 8px;
		overflow: hidden;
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
		overflow: hidden;
		text-overflow: ellipsis;
		color: var(--m-muted-foreground);
	}

	.tabular {
		font-variant-numeric: tabular-nums;
	}

	.transport {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 18px;
		height: 18px;
	}

	.resting {
		display: flex;
		align-items: center;
		justify-content: center;
		color: var(--m-muted-foreground);
	}

	.playing .resting {
		color: var(--m-foreground);
	}

	.hit {
		position: absolute;
		display: flex;
		align-items: center;
		justify-content: center;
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

	.name {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
	}

	.under {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		font-size: 12px;
		line-height: 1.1;
		color: var(--m-muted-foreground);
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
