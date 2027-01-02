<script module lang="ts">
	import { contrast, parse, type Rgba } from '$lib/color';

	/** How much of the accent an accent band mixes into the page, and the most contrast it keeps against it. */
	const ACCENT_MIX = 0.35;
	const ACCENT_CONTRAST = 1.2;
	/** How much of the page colour lies over the whole band. */
	const DIM = 0.3;

	let canvas: CanvasRenderingContext2D | null = null;

	/** Any CSS colour as RGBA, read back through a canvas so `hsl()` tokens parse too. */
	function rgba(value: string): Rgba | null {
		canvas ??= document.createElement('canvas').getContext('2d');
		if (!canvas) return null;
		canvas.fillStyle = '#000';
		canvas.fillStyle = value.trim();
		return parse(String(canvas.fillStyle));
	}

	const blend = (under: Rgba, top: Rgba, amount: number): Rgba => ({
		r: under.r + (top.r - under.r) * amount,
		g: under.g + (top.g - under.g) * amount,
		b: under.b + (top.b - under.b) * amount,
		a: 1
	});

	/**
	 * The desktop's accent band fill: the accent mixed into the page by `ACCENT_MIX`, or by as much
	 * less as keeps it within `ACCENT_CONTRAST` of the page, then dimmed by `DIM` of the page.
	 */
	export function accentFill(page: string, accent: string): string | null {
		const ground = rgba(page);
		const tone = rgba(accent);
		if (!ground || !tone) return null;
		const opaque = { ...ground, a: 1 };
		const quiet = (amount: number) =>
			contrast(blend(opaque, tone, amount), opaque) <= ACCENT_CONTRAST;
		let amount = ACCENT_MIX;
		if (!quiet(amount)) {
			let [low, high] = [0, ACCENT_MIX];
			for (let step = 0; step < 12; step++) {
				const middle = (low + high) / 2;
				if (quiet(middle)) low = middle;
				else high = middle;
			}
			amount = low;
		}
		const fill = blend(blend(opaque, tone, amount), opaque, DIM);
		return `rgb(${Math.round(fill.r)} ${Math.round(fill.g)} ${Math.round(fill.b)})`;
	}
</script>

<script lang="ts">
	import { onDestroy, type Snippet } from 'svelte';
	import { site } from '$lib/tint.svelte';
	import { coverRadius, settings } from '$lib/mock/settings.svelte';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';
	import { Page, smoothstep, usePage } from './page.svelte';
	import Runout from './Runout.svelte';

	/**
	 * The head of an album, a playlist, an artist or a library page. In a `PageScroll` it folds into
	 * a compact header as the page scrolls on, and its buttons move to the right edge in reverse, so
	 * Play ends the row there.
	 */
	let {
		title = '',
		eyebrow = '',
		cover = '',
		fallback = 'music',
		accent = false,
		circle = false,
		meta = [],
		band = null,
		banner = '',
		glyph = '',
		led = undefined,
		onlead = undefined,
		links = {},
		actions = undefined
	}: {
		title?: string;
		eyebrow?: string;
		cover?: string;
		fallback?: string;
		accent?: boolean;
		circle?: boolean;
		meta?: string[];
		/**
		 * What lies behind the hero, the desktop's `Stage`: the cover washed down to its colours, the
		 * darkened accent, or the artist's portrait washed the same way. The hero stands lower to
		 * leave it room, and keeps its place without one.
		 */
		band?: 'cover' | 'accent' | 'portrait' | null;
		/** The picture a washed band blurs, the cover unless given. */
		banner?: string;
		/** A glyph laid over the cover under a veil, as a folder marks the picture it borrows. */
		glyph?: string;
		/** Whether the first of `meta` names who made it and stands out. It does when it opens a page. */
		led?: boolean;
		/** Opens the page of whoever the first of `meta` names. */
		onlead?: () => void;
		/** Opens the page of another of `meta`, by its place in it, such as a song's album. */
		links?: Record<number, () => void>;
		actions?: Snippet;
	} = $props();

	/** The cover's share of the page and its bounds, the desktop's `metrics.hero_small` and `metrics.hero`. */
	const COVER_SHARE = 0.24;
	const COVER_MIN = 140;
	const COVER_MAX = 192;
	const INSET = 24;
	/** The room between the cover and the text, and under the cover. */
	const COVER_GAP = 24.5;
	const COVER_FOOT = 24.5;
	/** The room a band adds over the cover, as a share of it. */
	const RISE = 0.45;
	/** How far down the hero the accent band has faded into the page, as a share of the hero's height. */
	const ACCENT_FADE_TO = 0.5;
	/** Where the shade over a washed band starts, as a share of the way to the hero's top, and how much of the page it reaches at the bottom. */
	const SHADE_FROM = 0.5;
	const SHADE = 0.85;

	/** The heights of the text's lines at rest, the room between two and the row of buttons. */
	const EYEBROW_LINE = 15;
	const META_LINE = 16;
	const LINE_GAP = 5.25;
	const CONTROL = 32;
	/** The extra room above the buttons, and how far off the cover's foot they stand. */
	const LIFT = 14;
	const RAISE = 7;

	/** The compact header: its padding, its cover, the room after that and what the text keeps from the buttons. */
	const PAD = 10;
	const THUMB = 36;
	const THUMB_GAP = 12;
	const ASIDE = 16;

	/** When in the fold the buttons under the text are gone, and when those at the edge come and for how long. */
	const ACTIONS_OUT = 0.42;
	const ACTIONS_IN = 0.48;
	const ACTIONS_IN_SPAN = 0.46;
	/** How much of the lift the leaving buttons close, how far they drift up and how far they slide in. */
	const ACTIONS_CLOSE = 0.5;
	const ACTIONS_DRIFT = 6;
	const ACTIONS_SLIDE = 8;
	const EYEBROW_FADE = 0.35;
	const EYEBROW_DRIFT = 6;
	const SHADOW_FADE = 0.6;

	const page = usePage() ?? new Page();
	const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

	/** How wide the buttons stand together. */
	let taken = $state(0);

	const large = $derived(
		Math.round(Math.min(Math.max((page.width || 720) * COVER_SHARE, COVER_MIN), COVER_MAX))
	);
	const lines = $derived({ meta: meta.length > 0, actions: !!actions });
	const drawn = $derived(
		band !== null && settings.blur && (band === 'accent' || !!(banner || cover))
	);
	/** An artist keeps the band's room with blurs off and only loses the picture, as the desktop does, while a stage drops both. */
	const roomy = $derived(band === 'portrait' || (band !== null && settings.blur));
	const lift = $derived(Math.round(large * RISE));
	const rise = $derived(roomy ? lift : 0);
	const column = $derived(
		(eyebrow ? EYEBROW_LINE + LINE_GAP : 0) +
			37 +
			(lines.meta ? LINE_GAP + META_LINE : 0) +
			(lines.actions ? LINE_GAP + LIFT + CONTROL + RAISE : 0)
	);
	const rest = $derived(Math.max(large, column));
	const inner = $derived(Math.max(THUMB, CONTROL));
	const above = $derived(Math.min(PAD, page.lead + rise));

	/** Where the hero stands at rest in the page, and the heights it folds between. */
	const start = $derived(page.lead + rise - above);
	const expanded = $derived(above + rest + COVER_FOOT);
	const compact = $derived(inner + PAD * 2);

	/**
	 * The hero at one point of its fold. The sizes that make its height follow the scroll, so its
	 * foot stays on the content below, while the text and the places it settles into ease.
	 */
	const pose = $derived.by(() => {
		const linear = page.progress;
		const eased = smoothstep(linear);
		const size = [30, lines.meta ? 16 : 19];
		const line = [37, lines.meta ? 20 : 24];
		const under = lines.actions ? RAISE + CONTROL + LIFT + LINE_GAP : 0;
		const resting = rest - under - (lines.meta ? META_LINE + LINE_GAP : 0) - line[0];
		const middle = (inner - line[1] - (lines.meta ? META_LINE : 0)) / 2;
		const box = lerp(rest, inner, linear);
		const cover = lerp(large, THUMB, linear);
		const titleTop = lerp(resting, middle, eased);
		const titleLine = lerp(line[0], line[1], eased);
		const metaTop = titleTop + titleLine + lerp(LINE_GAP, 0, eased);
		const bottom = lines.meta ? metaTop + META_LINE : titleTop + titleLine;
		const leaving = smoothstep(linear / ACTIONS_OUT);
		const coming = smoothstep((linear - ACTIONS_IN) / ACTIONS_IN_SPAN);
		const gone = smoothstep(linear / EYEBROW_FADE);
		return {
			height: lerp(above, PAD, linear) + box + lerp(COVER_FOOT, PAD, linear),
			top: lerp(above, PAD, linear),
			box,
			cover,
			coverTop: lerp(rest - large, (inner - THUMB) / 2, linear),
			gap: lerp(COVER_GAP, THUMB_GAP, linear),
			titleSize: lerp(size[0], size[1], eased),
			titleTop,
			titleLine,
			metaTop,
			eyebrow: 1 - gone,
			eyebrowFoot: box - titleTop + LINE_GAP + EYEBROW_DRIFT * gone,
			edged: coming > 0,
			actions: coming > 0 ? coming : 1 - leaving,
			actionsTop:
				coming > 0
					? (box - CONTROL) / 2
					: bottom + LINE_GAP + LIFT * (1 - ACTIONS_CLOSE * leaving) - ACTIONS_DRIFT * leaving,
			slide: ACTIONS_SLIDE * (1 - coming),
			beside:
				(lines.actions ? taken + ASIDE : 0) *
				smoothstep((linear - ACTIONS_OUT) / (ACTIONS_IN - ACTIONS_OUT)),
			shadow: 1 - smoothstep(linear / SHADOW_FADE),
			sunk: eased
		};
	});

	$effect.pre(() => {
		page.hero = { draw: hero, start, expanded, compact };
	});
	onDestroy(() => (page.hero = null));

	const height = $derived(INSET + lift + large);
	const top = $derived(INSET + lift);

	let stage = $state<HTMLElement>();
	let fill = $state<string | null>(null);

	$effect(() => {
		void site.cover;
		void settings.theme;
		void settings.adaptive;
		if (band !== 'accent' || !stage) return;
		const node = stage;
		const read = () => {
			const style = getComputedStyle(node);
			fill = accentFill(
				style.getPropertyValue('--m-background'),
				style.getPropertyValue('--m-primary')
			);
		};
		read();
		const frame = requestAnimationFrame(read);
		return () => cancelAnimationFrame(frame);
	});
</script>

<!-- the room the hero takes at rest, which the page keeps while the hero itself is pinned over it -->
<div class="stage" bind:this={stage} style:height="{rise + rest + COVER_FOOT}px">
	{#if drawn}
		<div
			class="band"
			class:washed={band !== 'accent'}
			aria-hidden="true"
			style:top="{-INSET}px"
			style:height="{height}px"
			style:--below="{height - top}px"
			style:--shade-from="{((top / height) * SHADE_FROM * 100).toFixed(2)}%"
			style:--shade={SHADE}
			style:background={band === 'accent' && fill
				? `linear-gradient(180deg, ${fill} 0%, var(--m-background) ${(((top + (height - top) * ACCENT_FADE_TO) / height) * 100).toFixed(2)}%)`
				: undefined}
		>
			{#if band !== 'accent'}
				{#key banner || cover}
					<img src={banner || cover} alt="" />
				{/key}
				<span class="dim"></span>
			{/if}
		</div>
	{/if}
</div>

{#snippet hero()}
	{@const corner = circle ? '50%' : `calc(${coverRadius(pose.cover)}px * var(--m-smooth, 1))`}
	<header
		class="hero"
		class:shadowed={drawn}
		style:height="{pose.height}px"
		style:padding-top="{pose.top}px"
		style:gap="{pose.gap}px"
		style:--shadow="{pose.shadow * 50}%"
	>
		<div class="art" class:circle style:margin-top="{pose.coverTop}px" style:border-radius={corner}>
			<Cover src={cover} size={pose.cover} {fallback} {circle} {accent} />
			{#if glyph && cover}
				<span class="veil" style:border-radius={corner}>
					<Icon name={glyph} size={Math.max(Math.round(pose.cover * 0.34), 12)} />
				</span>
			{/if}
		</div>
		<div class="text" style:height="{pose.box}px">
			{#if eyebrow}
				<span
					class="eyebrow"
					style:bottom="{pose.eyebrowFoot}px"
					style:opacity={pose.eyebrow}
					style:visibility={pose.eyebrow > 0 ? undefined : 'hidden'}>{eyebrow}</span
				>
			{/if}
			<h1
				style:top="{pose.titleTop}px"
				style:right="{pose.beside}px"
				style:font-size="{pose.titleSize}px"
				style:line-height="{pose.titleLine}px"
			>
				<Runout text={title} />
			</h1>
			{#if meta.length}
				<p class="meta" style:top="{pose.metaTop}px" style:right="{pose.beside}px">
					{#each meta as item, at (at)}
						<span class="part">
							{#if at > 0}<span aria-hidden="true">·</span>{/if}
							{#if at === 0 && (led ?? !!onlead)}
								{#if onlead}
									<button
										type="button"
										class="maker"
										style:--sunk="{pose.sunk * 100}%"
										onclick={onlead}>{item}</button
									>
								{:else}
									<span class="maker" style:--sunk="{pose.sunk * 100}%">{item}</span>
								{/if}
							{:else if links[at]}
								<button type="button" class="link" onclick={links[at]}>{item}</button>
							{:else}
								<span>{item}</span>
							{/if}
						</span>
					{/each}
				</p>
			{/if}
			{#if actions}
				<div
					class="actions"
					class:edged={pose.edged}
					bind:clientWidth={taken}
					style:top="{pose.actionsTop}px"
					style:right={pose.edged ? `${-pose.slide}px` : undefined}
					style:opacity={pose.actions}
					style:visibility={pose.actions > 0 ? undefined : 'hidden'}
				>
					{@render actions()}
				</div>
			{/if}
		</div>
	</header>
{/snippet}

<style>
	.stage {
		position: relative;
		flex: none;
	}

	/* the band bleeds over the page's top padding to its edges and fades out under the hero */
	.band {
		position: absolute;
		left: 0;
		right: 0;
		overflow: hidden;
		pointer-events: none;
	}

	.band.washed {
		mask-image: linear-gradient(180deg, #000 calc(100% - var(--below)), transparent 100%);
	}

	.band img {
		position: absolute;
		inset: -96px;
		width: calc(100% + 192px);
		height: calc(100% + 192px);
		object-fit: cover;
		filter: blur(48px);
	}

	.dim {
		position: absolute;
		inset: 0;
		background:
			linear-gradient(
				180deg,
				transparent var(--shade-from),
				color-mix(in srgb, var(--m-background) calc(var(--shade) * 100%), transparent) 100%
			),
			color-mix(in srgb, var(--m-background) 30%, transparent);
	}

	.hero {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		display: flex;
		align-items: flex-start;
		padding-inline: 24px;
		box-sizing: border-box;
	}

	.art {
		position: relative;
		display: flex;
		flex: none;
		corner-shape: var(--m-corner, round);
	}

	.veil {
		position: absolute;
		inset: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		corner-shape: var(--m-corner, round);
		background: var(--m-overlay);
		color: var(--m-overlay-foreground);
	}

	.art.circle,
	.circle .veil {
		corner-shape: round;
	}

	/* a see-through placeholder keeps the band from showing through */
	.shadowed .art {
		background: var(--m-background);
	}

	.text {
		position: relative;
		flex: 1;
		min-width: 0;
		line-height: 1.25;
	}

	/* over a band the text carries two shadows in the page colour, a tight core and a soft edge */
	.shadowed .eyebrow,
	.shadowed h1,
	.shadowed .meta {
		filter: drop-shadow(0 0 1px color-mix(in srgb, var(--m-background) var(--shadow), transparent))
			drop-shadow(0 0 4px color-mix(in srgb, var(--m-background) var(--shadow), transparent));
	}

	.eyebrow {
		position: absolute;
		left: 0;
		font-size: 12px;
		font-weight: 600;
		color: var(--m-muted-foreground);
	}

	h1 {
		position: absolute;
		left: 0;
		margin: 0;
		font-weight: 600;
		letter-spacing: normal;
	}

	/* a fact without room drops whole to a line that the height cuts off */
	.meta {
		position: absolute;
		left: 0;
		display: flex;
		flex-wrap: wrap;
		height: 16px;
		margin: 0;
		overflow: hidden;
		gap: 3.5px;
		font-size: 13px;
		line-height: 16px;
		white-space: nowrap;
		color: var(--m-muted-foreground);
	}

	.part {
		display: flex;
		flex: none;
		gap: 3.5px;
	}

	.maker {
		padding: 0;
		border: 0;
		background: none;
		color: color-mix(in srgb, var(--m-muted-foreground) var(--sunk), var(--m-foreground));
		font: inherit;
	}

	.link {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
	}

	button.maker,
	.link {
		cursor: pointer;
	}

	button.maker:hover,
	.link:hover {
		text-decoration: underline;
	}

	.actions {
		position: absolute;
		left: 0;
		display: flex;
		align-items: center;
		width: max-content;
		gap: 7px;
	}

	/* at the edge the row stands in reverse, so the first button ends it */
	.actions.edged {
		left: auto;
		flex-direction: row-reverse;
	}
</style>
