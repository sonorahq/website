<script lang="ts">
	import type { Snippet } from 'svelte';
	import { PRESS_SCALE, PRESS_SCALE_CARD, press } from '$lib/mock/motion';
	import { settings } from '$lib/mock/settings.svelte';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';

	let {
		title = '',
		eyebrow = '',
		meta = '',
		trailing = '',
		cover = '',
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
		onplay?: (event: Event) => void;
		onpress?: (event: Event) => void;
		oncontext?: (event: MouseEvent) => void;
		action?: Snippet;
	} = $props();

	/** The desktop's `list_row` and `pad`, which a listed card stands in. */
	const ROW = 52;
	const PAD = 8;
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
	const radius = $derived(circle ? '50%' : tile ? 'var(--m-radius)' : 'min(var(--m-radius), 4px)');
	const knob = $derived(Math.min(Math.max(Math.round(edge * PLAY_RATIO), PLAY_MIN), PLAY_MAX));
	const scrim = $derived(Math.max(Math.round(edge * SCRIM_RATIO), SCRIM_MIN));
	const mark = $derived(Math.max(Math.round(edge * VEIL_GLYPH_RATIO), VEIL_GLYPH_MIN));
	const fill = $derived(
		hue
			? `hsl(from var(--m-primary) ${hue.hue} s l / ${PLAY_FILL})`
			: `color-mix(in srgb, var(--m-primary) ${PLAY_FILL * 100}%, transparent)`
	);
	const ink = $derived(
		hue ? `hsl(from var(--m-primary) ${hue.hue} min(s, 25) 8)` : 'var(--m-primary-foreground)'
	);
</script>

<div
	class="card"
	class:tile={!!tile}
	class:listed
	class:flat
	class:filled
	class:surface
	style:width={tile ? `${tile}px` : undefined}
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
	<span class="art" style:width="{edge}px" style:height="{edge}px">
		<Cover src={cover} size={edge} {radius} {fallback} {circle} {accent} />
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
					style:--fill={fill}
					style:--ink={ink}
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
				style:color={tint || undefined}>{title}</span
			>
			{#if meta}<span class="meta">{meta}</span>{/if}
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
		border-radius: var(--m-radius);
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
		background: var(--m-secondary);
		gap: 14px;
		padding: 10.5px;
	}

	.art {
		position: relative;
		display: flex;
		flex: none;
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
	}

	.knob.frosted {
		backdrop-filter: blur(8px);
	}

	.scrim {
		inset: 0;
		background: var(--m-overlay);
		color: var(--m-overlay-foreground);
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
		overflow: hidden;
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

	.eyebrow {
		font-size: 12px;
		font-weight: 600;
		color: var(--m-muted-foreground);
	}

	.title,
	.meta {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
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

	.trailing {
		flex: none;
		font-size: 12px;
		color: var(--m-muted-foreground);
	}
</style>
