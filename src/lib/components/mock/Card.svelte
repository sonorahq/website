<script lang="ts">
	import type { Snippet } from 'svelte';
	import { PRESS_SCALE, PRESS_SCALE_CARD, press } from '$lib/mock/motion';
	import { coverGround, coverRadius, settings } from '$lib/mock/settings.svelte';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import Runout from './Runout.svelte';

	let {
		title = '',
		eyebrow = '',
		meta = '',
		trailing = '',
		cover = '',
		number = '',
		fallback = 'music',
		accent = false,
		circle = false,
		tile = 0,
		art = 0,
		size = 14,
		weight = 400,
		tint = '',
		flat = false,
		filled = false,
		surface = false,
		playing = false,
		underline = false,
		hue = null,
		glyph = '',
		centered = false,
		chosen = false,
		collapsed = false,
		marquee = false,
		onplay = undefined,
		onpress = undefined,
		oncontext = undefined,
		action = undefined
	}: {
		title?: string;
		eyebrow?: string;
		meta?: string;
		trailing?: string;
		cover?: string;
		/** Stands where the cover would, as an album's own list numbers its songs. */
		number?: string;
		fallback?: string;
		accent?: boolean;
		circle?: boolean;
		/** Stands the card as a tile this wide, its cover over its text. */
		tile?: number;
		art?: number;
		size?: number;
		weight?: number;
		tint?: string;
		/** Leaves the card without a hover fill, as a tile in a rail or a grid. */
		flat?: boolean;
		filled?: boolean;
		surface?: boolean;
		playing?: boolean;
		underline?: boolean;
		/** The cover's own hue, which a tile's play button wears in place of the accent's. */
		hue?: { hue: number; saturation: number } | null;
		/** A glyph laid over the cover under a veil, as a folder marks the picture of a playlist inside it. */
		glyph?: string;
		/** Centres a tile's text under its cover, as a rail of artists alone does. */
		centered?: boolean;
		/** Marks the card the keyboard or a page picked: a ring round a tile's cover, a fill under a listed card. */
		chosen?: boolean;
		/** Gives the action no room until the pointer comes, so the text has all of it before. */
		collapsed?: boolean;
		/** Runs a title without room for its end on its own, for a card that stands alone. */
		marquee?: boolean;
		onplay?: (event: Event) => void;
		onpress?: (event: Event) => void;
		oncontext?: (event: MouseEvent) => void;
		action?: Snippet;
	} = $props();

	/** The desktop's `list_row` and `pad`, which a listed card stands in. */
	const ROW = 52;
	const PAD = 8;
	/** The room a filled card keeps around its cover, whose corners its own run in parallel with. */
	const FILLED_PAD = 10;
	/** The tile's play button: its share of the cover, its bounds and how far in from the cover's corner it sits. */
	const PLAY_RATIO = 0.24;
	const PLAY_MIN = 20;
	const PLAY_MAX = 40;
	const PLAY_INSET = 8;
	const PLAY_FILL = 0.55;
	/** The play glyph over a listed card's cover, as a share of the cover. */
	const SCRIM_RATIO = 0.45;
	const SCRIM_MIN = 14;
	const VEIL_GLYPH_RATIO = 0.34;
	const VEIL_GLYPH_MIN = 12;

	const listed = $derived(!art && !tile);
	const edge = $derived(tile || art || ROW - PAD * 2);
	const radius = $derived(circle ? '50%' : `calc(${coverRadius(edge)}px * var(--m-smooth, 1))`);
	const knob = $derived(Math.min(Math.max(Math.round(edge * PLAY_RATIO), PLAY_MIN), PLAY_MAX));
	const scrim = $derived(Math.max(Math.round(edge * SCRIM_RATIO), SCRIM_MIN));
	const mark = $derived(Math.max(Math.round(edge * VEIL_GLYPH_RATIO), VEIL_GLYPH_MIN));
	/** The desktop's `cover_fill`: the cover's hue at the accent's own strength, against the page's shade. */
	const worn = $derived.by(() => {
		if (!hue)
			return {
				fill: `color-mix(in srgb, var(--m-primary) ${PLAY_FILL * 100}%, transparent)`,
				hover: 'var(--m-primary-hover)',
				ink: 'var(--m-primary-foreground)'
			};
		const tone = `${hue.hue} ${Math.min(Math.max(hue.saturation, 0.6), 0.85) * 100}%`;
		const quiet = `${hue.hue} ${Math.min(hue.saturation, 0.25) * 100}%`;
		return {
			fill: `light-dark(hsl(${tone} 42% / ${PLAY_FILL}), hsl(${tone} 72% / ${PLAY_FILL}))`,
			hover: `light-dark(hsl(${tone} 34% / 0.7), hsl(${tone} 82% / 0.7))`,
			ink: `light-dark(hsl(${quiet} 98%), hsl(${quiet} 8%))`
		};
	});
</script>

<div
	class="card"
	class:tile={!!tile}
	class:listed
	class:flat
	class:filled
	class:round={filled && circle}
	class:surface
	class:centered
	class:chosen
	class:collapsed
	style:width={tile ? `${tile}px` : undefined}
	style:--ground={filled
		? `calc(${coverGround(edge, FILLED_PAD)}px * var(--m-smooth, 1))`
		: undefined}
	role="button"
	tabindex="0"
	use:press={{ depth: PRESS_SCALE_CARD }}
	onclick={onpress}
	oncontextmenu={oncontext}
	onkeydown={(event) => {
		if (!onpress) return;
		if (event.key === 'Enter' || event.key === ' ') {
			event.preventDefault();
			onpress(event);
		}
	}}
>
	<span class="art" class:circle style:width="{edge}px" style:height="{edge}px">
		{#if number}
			<span class="number">{number}</span>
		{:else}
			<Cover src={cover} size={edge} {fallback} {circle} {accent} />
		{/if}
		{#if glyph && cover}
			<span class="veil" style:border-radius={radius}>
				<Icon name={glyph} size={mark} />
			</span>
		{/if}
		{#if onplay}
			{#if tile}
				<button
					type="button"
					class="knob"
					class:shown={playing}
					class:frosted={settings.blur}
					style:width="{knob}px"
					style:height="{knob}px"
					style:right="{PLAY_INSET}px"
					style:bottom="{PLAY_INSET}px"
					style:--fill={worn.fill}
					style:--lit={worn.hover}
					style:--ink={worn.ink}
					aria-label={playing ? 'Pause' : 'Play'}
					onpointerdown={(event) => event.stopPropagation()}
					onclick={(event) => {
						event.stopPropagation();
						onplay(event);
					}}
				>
					<Icon name={playing ? 'pause-filled' : 'play-filled'} size={Math.round(knob * 0.45)} />
				</button>
			{:else}
				<!-- the scrim fills the cover, so the cover takes the press and shrinks as a whole -->
				<button
					type="button"
					class="scrim"
					class:bare={!!number}
					class:shown={playing}
					style:border-radius={radius}
					aria-label={playing ? 'Pause' : 'Play'}
					use:press={{ depth: PRESS_SCALE }}
					onpointerdown={(event) => event.stopPropagation()}
					onclick={(event) => {
						event.stopPropagation();
						onplay(event);
					}}
				>
					<Icon name={playing ? 'pause-filled' : 'play-filled'} size={scrim} />
				</button>
			{/if}
		{/if}
		{#if chosen && tile}
			<span class="ring" style:border-radius={radius} aria-hidden="true"></span>
		{/if}
	</span>

	<span class="text" class:eyebrowed={!!eyebrow}>
		{#if eyebrow}
			<span class="eyebrow">{eyebrow}</span>
		{/if}
		<span class="stack">
			<span
				class="title"
				class:underline
				style:font-size="{size}px"
				style:font-weight={weight}
				style:color={tint || undefined}><Runout text={title} {marquee} /></span
			>
			{#if meta}<span class="meta"><Runout text={meta} {marquee} /></span>{/if}
		</span>
	</span>

	{#if trailing}<span class="trailing">{trailing}</span>{/if}
	{#if action}<span class="action">{@render action()}</span>{/if}
</div>

<style>
	.card {
		display: flex;
		align-items: center;
		gap: 10.5px;
		min-width: 0;
		padding: 0 8px;
		border-radius: var(--card-round, var(--ground, var(--m-round, var(--m-radius))));
		corner-shape: var(--m-corner, round);
		cursor: pointer;
		/* the hover fill comes on at once and fades out over the desktop's DIM */
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.card.listed {
		flex: none;
		width: 100%;
		height: 52px;
		box-sizing: border-box;
		padding: 8px;
	}

	.card.tile {
		flex: none;
		flex-direction: column;
		align-items: stretch;
		gap: 7px;
		padding: 0;
	}

	.card:not(.flat):hover {
		background-color: var(--m-table-hover);
		transition-duration: 0s;
	}

	.card.surface {
		background: var(--m-secondary);
	}

	.card.surface:hover {
		background: color-mix(in srgb, var(--m-table-hover), var(--m-secondary));
	}

	.card.filled {
		background: var(--m-control-wide);
		gap: 14px;
		padding: 10px;
	}

	.card.filled.round {
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
	}

	.card.chosen:not(.tile) {
		background: var(--m-table-active);
	}

	.art {
		position: relative;
		display: flex;
		flex: none;
	}

	/* a line of the page parts the ring from a cover of its own colour */
	.ring {
		position: absolute;
		inset: 0;
		corner-shape: var(--m-corner, round);
		box-shadow:
			inset 0 0 0 2px var(--m-foreground),
			inset 0 0 0 4px var(--m-background);
		pointer-events: none;
	}

	.veil,
	.scrim {
		corner-shape: var(--m-corner, round);
	}

	.circle > * {
		corner-shape: round;
	}

	.veil {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		background: var(--m-overlay);
		color: var(--m-overlay-foreground);
	}

	.knob,
	.scrim {
		position: absolute;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		visibility: hidden;
		cursor: pointer;
	}

	.knob {
		border-radius: 50%;
		background: var(--fill);
		color: var(--ink);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.knob:hover {
		background: var(--lit);
		transition-duration: 0s;
	}

	.knob.frosted {
		backdrop-filter: blur(8px);
	}

	.scrim {
		inset: 0;
		background: var(--m-overlay);
		color: var(--m-overlay-foreground);
	}

	/* over a number there is no picture to veil, and the glyph takes the number's place */
	.scrim.bare {
		background: none;
		color: inherit;
	}

	.number {
		display: flex;
		width: 100%;
		align-items: center;
		justify-content: center;
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		color: var(--m-muted-foreground);
	}

	.card:hover .number:not(:last-child),
	.number:has(+ .shown) {
		visibility: hidden;
	}

	.card:hover .knob,
	.card:hover .scrim,
	.knob.shown,
	.scrim.shown {
		visibility: visible;
	}

	.text {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 5.25px;
		line-height: 1.1;
	}

	.card.tile .text {
		width: 100%;
		flex: none;
	}

	.card.tile .text.eyebrowed {
		gap: 3.5px;
	}

	.stack {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 5.25px;
	}

	.card.centered .text,
	.card.centered .stack {
		align-items: center;
	}

	.eyebrow {
		font-size: 12px;
		font-weight: 600;
		color: var(--m-muted-foreground);
	}

	.title,
	.meta {
		min-width: 0;
		max-width: 100%;
	}

	.title.underline:hover {
		text-decoration: underline;
	}

	.meta {
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.action {
		display: flex;
		flex: none;
		visibility: hidden;
	}

	.card:hover .action {
		visibility: visible;
	}

	.card.collapsed .action {
		width: 0;
		margin-left: -10.5px;
		overflow: hidden;
	}

	.card.collapsed:hover .action {
		width: auto;
		margin-left: 0;
	}

	.card.tile.collapsed .action {
		width: auto;
		height: 0;
		margin: -7px 0 0;
	}

	.card.tile.collapsed:hover .action {
		height: auto;
		margin-top: 0;
	}

	.trailing {
		flex: none;
		font-size: 12px;
		font-variant-numeric: tabular-nums;
		color: var(--m-muted-foreground);
	}
</style>
