<script lang="ts">
	import type { Range } from '$lib/mock/menu.svelte';

	/**
	 * A menu row with a name, the range it stands at and a slider with a thumb at each end of it,
	 * the desktop's `RangeScrubber`. With stops, the thumbs rest on those alone, evenly spread.
	 */
	let { label, range }: { label: string; range: Range } = $props();

	const PIN = 12;
	/** How far an arrow key moves a thumb on a slider without stops. */
	const STEP = 0.05;

	let line = $state<HTMLElement>();
	/** The thumb the pointer moves. */
	let taken = 0;
	let held = $state(false);

	const last = $derived((range.stops?.length ?? 1) - 1);

	/** Where a value stands along the slider, from 0 to 1. */
	function seat(value: number): number {
		const { stops, bounds } = range;
		if (stops) {
			const near = stops.reduce(
				(best, stop, at) => (Math.abs(stop - value) < Math.abs(stops[best] - value) ? at : best),
				0
			);
			return near / last;
		}
		return Math.min(Math.max((value - bounds[0]) / (bounds[1] - bounds[0]), 0), 1);
	}

	const shares = $derived(range.value.map(seat) as [number, number]);

	/** Moves one thumb, which stops at the other. */
	function move(thumb: number, share: number) {
		const { stops, bounds } = range;
		const free = Math.min(Math.max(share, thumb ? shares[0] : 0), thumb ? 1 : shares[1]);
		const next: [number, number] = [...range.value];
		next[thumb] = stops
			? stops[Math.round(free * last)]
			: bounds[0] + free * (bounds[1] - bounds[0]);
		range.onchange(next);
	}

	function shareAt(event: PointerEvent) {
		const rect = line!.getBoundingClientRect();
		const pin = (PIN * rect.width) / line!.offsetWidth;
		return (event.clientX - rect.left - pin / 2) / (rect.width - pin);
	}

	function seize(event: PointerEvent) {
		if (event.button !== 0) return;
		(event.currentTarget as Element).setPointerCapture(event.pointerId);
		held = true;
		const share = shareAt(event);
		// two thumbs on one spot part towards the side the press is on
		const [low, high] = shares.map((one) => Math.abs(share - one));
		taken = low < high || (low === high && share < shares[0]) ? 0 : 1;
		move(taken, share);
	}

	function step(event: KeyboardEvent, thumb: number) {
		const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
		if (!way) return;
		event.preventDefault();
		move(thumb, shares[thumb] + way * (range.stops ? 1 / last : STEP));
	}
</script>

<div class="range" role="group" aria-label={label}>
	<div class="head">
		<span class="name">{label}</span>
		<span class="value">{range.say(range.value[0])} - {range.say(range.value[1])}</span>
	</div>
	<div
		class="slider"
		role="presentation"
		onpointerdown={seize}
		onpointermove={(event) => held && move(taken, shareAt(event))}
		onpointerup={() => (held = false)}
		onpointercancel={() => (held = false)}
	>
		<div class="line" bind:this={line}>
			<div class="run">
				<span class="fill" style:left="{shares[0] * 100}%" style:right="{(1 - shares[1]) * 100}%"
				></span>
				{#each ['From', 'To'] as name, thumb (name)}
					<span
						class="pin"
						style:left="{shares[thumb] * 100}%"
						role="slider"
						tabindex="0"
						aria-label={name}
						aria-valuemin={range.bounds[0]}
						aria-valuemax={range.bounds[1]}
						aria-valuenow={range.value[thumb]}
						aria-valuetext={range.say(range.value[thumb])}
						onkeydown={(event) => step(event, thumb)}
					></span>
				{/each}
			</div>
		</div>
	</div>
</div>

<style>
	.range {
		display: flex;
		flex-direction: column;
		gap: 3.5px;
		padding: 7px 10.5px;
	}

	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 7px;
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.name {
		font-weight: 600;
	}

	.value {
		font-variant-numeric: tabular-nums;
	}

	.slider {
		display: flex;
		align-items: center;
		height: 16px;
		cursor: pointer;
		touch-action: none;
	}

	.line {
		position: relative;
		flex: 1;
		height: 4px;
		border-radius: 999px;
		background: var(--m-muted);
	}

	/* the thumbs' middles run from half a thumb in at either end */
	.run {
		position: absolute;
		inset: 0 6px;
	}

	.fill {
		position: absolute;
		top: 0;
		bottom: 0;
		background: var(--m-progress-bar);
	}

	.pin {
		position: absolute;
		top: -4px;
		width: 12px;
		height: 12px;
		margin-left: -6px;
		border-radius: 50%;
		background: var(--m-foreground);
	}

	.pin:focus-visible {
		outline: 2px solid color-mix(in srgb, var(--m-primary) 60%, transparent);
		outline-offset: 1px;
	}
</style>
