<script lang="ts">
	import { settings } from '$lib/mock/settings.svelte';
	import { smoothstep, TAIL, type Page } from './page.svelte';

	/**
	 * What keeps the rows passing under a page's compact header out of its text, the desktop's
	 * `Shade`. With blurs it blurs them and tints them with the page's colour, and without them it
	 * covers them. It has no edge, so it lies at the top of a sticky box without a height.
	 */
	let { page }: { page: Page } = $props();

	/** How far below the pinned text the blur ends, and how far up from its foot it takes to come in whole. */
	const BLUR_TAIL = 18;
	const BLUR_RISE = 44;
	/** How much of the page's colour lies over the blur at most, and how far up it takes to get there. */
	const TINT = 0.65;
	const TINT_RISE = 76;
	const TINT_EASE = 2.2;
	const PIECES = 8;

	const depth = $derived(page.covered + page.head * page.lit);
	const tail = $derived(Math.min(page.passed, TAIL));
	const strength = $derived(smoothstep(page.passed / TAIL));
	const foot = $derived(depth + (settings.blur ? Math.min(tail, BLUR_TAIL) : tail));

	/** The page's colour from `whole` down to the foot, thinning out in short straight pieces. */
	const haze = $derived.by(() => {
		const whole = settings.blur ? Math.max(foot - TINT_RISE, 0) : depth;
		const stops = Array.from({ length: PIECES + 1 }, (_, piece) => {
			const at = whole + ((foot - whole) * piece) / PIECES;
			const across = foot > whole ? (foot - at) / (foot - whole) : 1;
			const share = settings.blur ? TINT * (1 - (1 - across) ** TINT_EASE) : smoothstep(across);
			return `color-mix(in srgb, var(--m-background) ${(share * 100).toFixed(1)}%, transparent) ${at.toFixed(1)}px`;
		});
		return `linear-gradient(180deg, ${stops.join(', ')})`;
	});
	const ramp = (from: number, to: number) =>
		`linear-gradient(180deg, #000 ${Math.max(foot - from, 0)}px, rgb(0 0 0 / 0.5) ${foot - (from + to) / 2}px, transparent ${foot - to}px)`;
</script>

<div class="shade" style:height="{foot}px" aria-hidden="true">
	{#if settings.blur}
		<span
			style:opacity={strength}
			style:backdrop-filter="blur(6.67px)"
			style:mask-image={ramp(BLUR_RISE / 2, 0)}
		></span>
		<span
			style:opacity={strength}
			style:backdrop-filter="blur(20px)"
			style:mask-image={ramp(BLUR_RISE, BLUR_RISE / 4)}
		></span>
	{/if}
	<span style:opacity={strength} style:background={haze}></span>
</div>

<style>
	.shade {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		pointer-events: none;
	}

	span {
		position: absolute;
		inset: 0;
	}
</style>
