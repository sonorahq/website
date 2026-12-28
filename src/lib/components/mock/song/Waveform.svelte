<script lang="ts">
	import { clock, type Track } from '$lib/mock/album';
	import { paced, still } from '$lib/mock/motion';
	import { player } from '$lib/mock/player.svelte';
	import { startRadio } from '$lib/mock/song';

	/**
	 * How loud a song is along its length as bars that fill as it plays, which SoundCloud alone
	 * gives. A press or a drag over them plays the song from there.
	 */
	let { track }: { track: Track } = $props();

	const HEIGHT = 56;
	const BAR = 2;
	const GAP = 2;
	/** How much of the height the quietest bar keeps, and what the quiet end of the song's range keeps. */
	const FLOOR = 0.04;
	const QUIET = 0.2;
	const REST = 0.28;
	const OVER = 0.55;
	const STEP = 0.05;
	/** Over how many bars the played colour runs out, and how it dims behind the playhead. */
	const EDGE = 3;
	const TAIL = 48;
	const WAKE = 0.7;
	const RISE = 450;
	const STAGGER = 400;
	const LEVELS = 240;

	let width = $state(0);
	let over = $state<number | null>(null);
	let held = $state<number | null>(null);
	let risen = $state(1);

	const current = $derived(player.id === track.id);
	const played = $derived(held ?? (current ? player.progress : null));

	/** A made-up but steady loudness for a song: phrases that swell and fall under a finer grain. */
	const levels = $derived.by(() => {
		let seed = [...track.id].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), track.length);
		const chance = () => {
			seed = (Math.imul(seed, 1_103_515_245) + 12_345) >>> 0;
			return seed / 2 ** 32;
		};
		const phrases = Array.from({ length: 14 }, () => 0.3 + 0.6 * chance());
		return Array.from({ length: LEVELS }, (_, at) => {
			const place = (at / (LEVELS - 1)) * (phrases.length - 1);
			const from = Math.min(Math.floor(place), phrases.length - 2);
			const swell = phrases[from] + (phrases[from + 1] - phrases[from]) * (place - from);
			const ends = Math.min(at / 6, (LEVELS - 1 - at) / 12, 1);
			return swell * (0.55 + 0.45 * chance()) * ends;
		});
	});

	const bars = $derived.by(() => {
		const count = Math.max(Math.floor((width + GAP) / (BAR + GAP)), 0);
		const sorted = [...levels].sort((one, other) => one - other);
		const [low, high] = [sorted[Math.floor(LEVELS / 10)], sorted[LEVELS - 1]];
		return Array.from({ length: count }, (_, bar) => {
			const from = Math.floor((bar * LEVELS) / count);
			const to = Math.max(Math.floor(((bar + 1) * LEVELS) / count), from + 1);
			const level = Math.max(...levels.slice(from, to));
			return level < low
				? (QUIET * level) / low
				: QUIET + ((1 - QUIET) * (level - low)) / (high - low);
		});
	});

	const cubic = (t: number) => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3;

	/** Raises the bars one after another whenever the page shows another song. */
	$effect(() => {
		void track.id;
		if (still()) {
			risen = 1;
			return;
		}
		const start = performance.now();
		const span = paced(RISE + STAGGER);
		let frame = requestAnimationFrame(function grow(now) {
			risen = Math.min((now - start) / span, 1);
			if (risen < 1) frame = requestAnimationFrame(grow);
		});
		return () => cancelAnimationFrame(frame);
	});

	const grown = (share: number) =>
		risen >= 1 ? 1 : cubic((risen * (RISE + STAGGER) - share * STAGGER) / RISE);

	function look(bar: number) {
		const share = (bar + 0.5) / bars.length;
		const base = `color-mix(in srgb, var(--m-foreground) ${(over !== null && share <= over ? OVER : REST) * 100}%, transparent)`;
		if (played === null) return base;
		const head = played * bars.length;
		const lit = Math.min(Math.max((head - bar - 0.5) / EDGE + 0.5, 0), 1);
		if (!lit) return base;
		const glow = 1 - (1 - WAKE) * cubic((head - bar) / TAIL);
		return `color-mix(in srgb, color-mix(in srgb, var(--m-progress-bar) ${(glow * 100).toFixed(0)}%, transparent) ${(lit * 100).toFixed(0)}%, ${base})`;
	}

	function shareAt(event: PointerEvent) {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		return Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
	}

	function playFrom(share: number) {
		if (!current) startRadio(track.title, [track]);
		player.seek(Math.min(Math.max(share, 0), 1));
		player.resume();
	}

	function key(event: KeyboardEvent) {
		const way = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
		if (!way) return;
		event.preventDefault();
		playFrom((played ?? 0) + way * STEP);
	}
</script>

<div
	class="waveform"
	bind:clientWidth={width}
	style:height="{HEIGHT}px"
	style:gap="{GAP}px"
	role="slider"
	tabindex="0"
	aria-label="Waveform"
	aria-valuemin={0}
	aria-valuemax={1}
	aria-valuenow={Number((played ?? 0).toFixed(3))}
	aria-valuetext={clock(track.length * (played ?? 0))}
	onpointerdown={(event) => {
		if (event.button !== 0) return;
		event.currentTarget.setPointerCapture(event.pointerId);
		held = over = shareAt(event);
	}}
	onpointermove={(event) => {
		over = shareAt(event);
		if (held !== null) held = over;
	}}
	onpointerup={(event) => {
		if (held === null) return;
		held = null;
		playFrom(shareAt(event));
	}}
	onpointercancel={() => (held = null)}
	onpointerleave={() => (over = null)}
	onkeydown={key}
>
	{#each bars as level, bar (bar)}
		<span
			style:height="{Math.max(level * grown((bar + 0.5) / bars.length), FLOOR) * HEIGHT}px"
			style:background={look(bar)}
		></span>
	{/each}
</div>

<style>
	.waveform {
		display: flex;
		flex: none;
		align-items: center;
		overflow: hidden;
		cursor: pointer;
		touch-action: none;
	}

	span {
		flex: none;
		width: 2px;
		border-radius: 1px;
	}
</style>
