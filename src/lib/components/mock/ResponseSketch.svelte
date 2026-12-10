<script lang="ts" module>
	import { response, type Filter } from '$lib/mock/equalizer.svelte';

	/** The band a sketch spans in hertz, from the lowest graphic band to the highest. */
	const BAND: [number, number] = [31.25, 16000];
	/** How far either side of 0 dB every sketch reaches, the same for all so their shapes compare. */
	const SPAN = 8;
	/** How many points a sketch samples across the band. */
	const POINTS = 15;
	const WIDTH = 28;
	const HEIGHT = 14;
	const STROKE = 1.5;

	/**
	 * The polyline of `filters`' response in a sketch's box, the stroke kept inside it so a curve
	 * at the axis's edge is not cut.
	 */
	export function sketchPoints(filters: Filter[]): string {
		const at = response(filters);
		const [low, high] = BAND;
		const inner = HEIGHT - STROKE;
		return Array.from({ length: POINTS }, (_, point) => {
			const hz = low * Math.pow(high / low, point / (POINTS - 1));
			const db = Math.min(Math.max(at(hz), -SPAN), SPAN);
			const x = (point / (POINTS - 1)) * WIDTH;
			const y = STROKE / 2 + ((SPAN - db) / (SPAN * 2)) * inner;
			return `${x.toFixed(2)},${y.toFixed(2)}`;
		}).join(' ');
	}

	/**
	 * The sketch as an SVG data URI in `color`, framed square in `size` pixels, for a menu row
	 * that shows an image before its label.
	 */
	export function sketchImage(filters: Filter[], color: string, size = 20): string {
		const pad = (WIDTH - HEIGHT) / 2;
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 ${-pad} ${WIDTH} ${WIDTH}"><polyline points="${sketchPoints(filters)}" fill="none" stroke="${color}" stroke-width="${STROKE}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
		return `data:image/svg+xml,${encodeURIComponent(svg)}`;
	}
</script>

<script lang="ts">
	import { equalizer } from '$lib/mock/equalizer.svelte';

	/**
	 * The desktop's `ResponseSketch`: a tiny read-only drawing of a sound's response, 28 by 14
	 * pixels, as a sound picker shows before each name. It draws `sound`, or the curve playing now
	 * when no sound is named, in the muted foreground unless `color` says otherwise.
	 */
	let { sound = undefined, color = '' }: { sound?: string; color?: string } = $props();

	const filters = $derived(
		sound === undefined ? equalizer.curve.filters : (equalizer.curveOf(sound) ?? [])
	);
	const points = $derived(sketchPoints(filters));
</script>

<svg
	class="sketch"
	width={WIDTH}
	height={HEIGHT}
	viewBox="0 0 {WIDTH} {HEIGHT}"
	aria-hidden="true"
	style:color={color || undefined}
>
	<polyline {points} />
</svg>

<style>
	.sketch {
		flex: none;
		color: var(--m-muted-foreground);
	}

	polyline {
		fill: none;
		stroke: currentColor;
		stroke-width: 1.5;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
</style>
