<script lang="ts">
	import { clock } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import Scrubber, { type Swell } from './Scrubber.svelte';

	/**
	 * The seek bar of the playing song with its two clocks, the desktop's `Timeline`. While the bar
	 * is held the clocks and the lyrics follow it and the song plays on until it is let go.
	 */
	let {
		swell = 'slim',
		low = false,
		spread = null,
		onover = undefined
	}: {
		/** How large the bar swells under the pointer. */
		swell?: Swell;
		/** Rests the bubble on the line, for a bar with no room over it. */
		low?: boolean;
		/** How far a slim line has opened, from 0 for a thin bare one to 1 with its clocks over it. Without it the full bar draws, with the clocks at its ends. */
		spread?: number | null;
		/** Hears the pointer come onto the line and leave it, a held line keeping it until let go. */
		onover?: (over: boolean) => void;
	} = $props();

	/** How thick a slim line draws at rest and open, against the usual line. */
	const THIN = 0.6;
	const THICK = 1.5;
	/** How much of the Classic thumb its line takes up. */
	const TRACK = 1 / 3;
	/** How far above its middle a slim line still answers the pointer. */
	const DROP = 4;

	let swollen = $state(0);

	const slim = $derived(spread !== null);
	const open = $derived(spread ?? 1);
	const shown = $derived(Math.min(Math.max(open, 0), 1));
	const classic = $derived(settings.seekBarStyle === 'Classic');
	const thickness = $derived(slim ? THIN + ((classic ? THICK : 1) - THIN) * open : 1);
	const flush = $derived(thickness * TRACK);

	const total = $derived(player.track.length);
	const end = $derived(
		settings.playerBarTimeLeft
			? `-${clock(Math.max(total - Math.floor(player.elapsed), 0))}`
			: clock(total)
	);
	const ink = $derived(
		`color-mix(in srgb, var(--m-foreground) ${(Math.min(Math.max(swollen, 0), 1) * 100).toFixed(1)}%, ${slim ? 'color-mix(in srgb, var(--m-foreground) 70%, transparent)' : 'var(--m-muted-foreground)'})`
	);
</script>

<div
	class="seek"
	class:slim
	class:left={settings.playerBarTimeLeft}
	style:--ink={ink}
	role="group"
	aria-label="Song position"
>
	{#if slim}
		<span class="over" style:opacity={shown}>
			<span class="clock">{clock(player.elapsed)}</span>
			<span class="clock end">{end}</span>
		</span>
	{:else}
		<span class="clock end">{clock(player.elapsed)}</span>
	{/if}
	<div
		class="rail"
		role="presentation"
		onpointerenter={() => onover?.(true)}
		onpointerleave={() => onover?.(false)}
	>
		<Scrubber
			fraction={player.progress}
			label="Song position"
			subject={player.id}
			{swell}
			snug={low}
			{thickness}
			dot={slim ? flush + (1 - flush) * open : 1}
			knob={slim
				? `color-mix(in srgb, var(--m-foreground) ${(shown * 100).toFixed(1)}%, var(--m-progress-bar))`
				: undefined}
			above={slim ? DROP : undefined}
			bubble={(at: number) => clock(total * at)}
			onscrub={(at, dragged) => player.scrub(at, dragged)}
			onseek={(to: number) => player.seek(to)}
			bind:swollen
		/>
	</div>
	{#if !slim}<span class="clock">{end}</span>{/if}
</div>

<style>
	.seek {
		position: relative;
		display: flex;
		width: 100%;
		flex: none;
		align-items: center;
		gap: 7px;
	}

	/* the slim line reaches further down than up, and that reach overlaps the inset under it */
	.seek.slim {
		margin-bottom: -8px;
	}

	.rail {
		flex: 1;
		min-width: 0;
	}

	.clock {
		flex: none;
		width: 3.4em;
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		line-height: 1.618;
		color: var(--ink);
		white-space: nowrap;
	}

	.left .clock {
		width: 4em;
	}

	.clock.end {
		text-align: right;
	}

	.over {
		position: absolute;
		right: 0;
		bottom: 18px;
		left: 0;
		display: flex;
		justify-content: space-between;
		pointer-events: none;
	}

	.over .clock {
		font-size: 12px;
	}
</style>
