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
	import type { Snippet } from 'svelte';
	import { site } from '$lib/tint.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import Cover from './Cover.svelte';
	import Icon from './Icon.svelte';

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
		actions?: Snippet;
	} = $props();

	/** The desktop's `metrics.cover`, `metrics.inset` and the room a band adds over the cover, as a share of it. */
	const COVER = 140;
	const INSET = 24;
	const RISE = 0.6;
	/** How far down the hero the accent band has faded into the page, as a share of the hero's height. */
	const ACCENT_FADE_TO = 0.5;
	/** Where the shade over a washed band starts, as a share of the way to the hero's top, and how much of the page it reaches at the bottom. */
	const SHADE_FROM = 0.5;
	const SHADE = 0.85;

	const rise = Math.round(COVER * RISE);
	const height = INSET + rise + COVER;
	const top = INSET + rise;

	/** An artist keeps the band's room with blurs off and only loses the picture, as the desktop does, while a stage drops both. */
	const roomy = $derived(band === 'portrait' || (band !== null && settings.blur));
	const drawn = $derived(
		band !== null && settings.blur && (band === 'accent' || !!(banner || cover))
	);
	const shadowed = $derived(drawn);

	let stage = $state<HTMLElement>();
	let fill = $state<string | null>(null);

	$effect(() => {
		void site.tint;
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

<div class="stage" bind:this={stage} style:padding-top={roomy ? `${rise}px` : undefined}>
	{#if drawn}
		<div
			class="band"
			class:washed={band !== 'accent'}
			aria-hidden="true"
			style:top="{-INSET}px"
			style:height="{height}px"
			style:--hero="{top}px"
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
	<header class="hero" class:shadowed>
		<div class="art" class:circle>
			<Cover
				src={cover}
				size={COVER}
				radius="calc(var(--m-radius) * 1.5)"
				{fallback}
				{circle}
				{accent}
			/>
			{#if glyph && cover}
				<span class="veil"><Icon name={glyph} size={Math.round(COVER * 0.34)} /></span>
			{/if}
		</div>
		<div class="text">
			{#if eyebrow}<span class="eyebrow">{eyebrow}</span>{/if}
			<h1>{title}</h1>
			{#if meta.length}
				<p class="meta">
					{#each meta as item, at (item)}
						<span class="part">
							{#if at > 0}<span>&bull;</span>{/if}
							<span>{item}</span>
						</span>
					{/each}
				</p>
			{/if}
			{#if actions}
				<div class="actions">{@render actions()}</div>
			{/if}
		</div>
	</header>
</div>

<style>
	.stage {
		position: relative;
		flex: none;
		padding-inline: 24px;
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
		position: relative;
		display: flex;
		flex: none;
		align-items: flex-end;
		gap: 17.5px;
		padding-bottom: 21px;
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
		border-radius: calc(var(--m-radius) * 1.5);
		background: var(--m-overlay);
		color: var(--m-overlay-foreground);
	}

	.shadowed .art {
		border-radius: calc(var(--m-radius) * 1.5);
		background: var(--m-background);
	}

	.shadowed .art.circle {
		border-radius: 50%;
	}

	.text {
		display: flex;
		flex: 1;
		min-width: 0;
		height: 140px;
		flex-direction: column;
		justify-content: flex-end;
		gap: 7px;
		line-height: 1.25;
	}

	/* over a band the text carries two shadows in the page colour, a tight core and a soft edge */
	.shadowed .eyebrow,
	.shadowed h1,
	.shadowed .meta {
		text-shadow:
			0 0 2px color-mix(in srgb, var(--m-background) 50%, transparent),
			0 0 8px color-mix(in srgb, var(--m-background) 50%, transparent);
	}

	.eyebrow {
		font-size: 12px;
		font-weight: 600;
		color: var(--m-muted-foreground);
	}

	h1 {
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 30px;
		font-weight: 700;
		letter-spacing: normal;
	}

	.shadowed h1 {
		margin: -16px;
		padding: 16px;
	}

	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		min-width: 0;
		gap: 3.5px;
		margin: 0;
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.part {
		display: flex;
		flex: none;
		align-items: center;
		gap: 3.5px;
	}

	.actions {
		display: flex;
		align-items: center;
		gap: 7px;
		padding-top: 3.5px;
	}
</style>
