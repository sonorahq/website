<script lang="ts">
	let {
		fraction,
		label,
		onseek,
		bubble = undefined,
		level = false,
		empty = 'color-mix(in srgb, var(--m-muted-foreground) 30%, transparent)'
	}: {
		fraction: number;
		label: string;
		onseek: (to: number) => void;
		/** What the bubble over the line says for a point along it, shown where the pointer hovers or drags, as the seek bar shows a time. */
		bubble?: (at: number) => string;
		/** Shows the current level over the thumb while the pointer is on the slider, as the volume does. */
		level?: boolean;
		empty?: string;
	} = $props();

	/** The thumb's size, which also sets where the line starts and ends. */
	const THUMB = 12;
	/** How far the bubble floats over the line, the seek bar's and the volume's. */
	const LIFT = 12;
	const LEVEL_LIFT = 18;

	let bar = $state<HTMLElement | null>(null);
	let held = $state(false);
	let over = $state<number | null>(null);

	function at(x: number) {
		if (!bar) return 0;
		const box = bar.getBoundingClientRect();
		const scale = box.width / bar.offsetWidth || 1;
		const travel = bar.offsetWidth - THUMB;
		const along = (x - box.left) / scale - THUMB / 2;
		return travel <= 0 ? 0 : Math.min(Math.max(along / travel, 0), 1);
	}

	function grab(event: PointerEvent) {
		held = true;
		if (event.currentTarget instanceof Element)
			event.currentTarget.setPointerCapture(event.pointerId);
		over = at(event.clientX);
		onseek(over);
	}

	function drag(event: PointerEvent) {
		over = at(event.clientX);
		if (held) onseek(over);
	}

	function release(event: PointerEvent) {
		held = false;
		if (event.currentTarget instanceof Element)
			event.currentTarget.releasePointerCapture(event.pointerId);
	}

	/** Where the bubble stands and what it says, while the pointer is on the slider. */
	const shown = $derived.by(() => {
		if (over === null && !held) return null;
		if (level) return { at: fraction, text: `${Math.round(fraction * 100)}%`, lift: LEVEL_LIFT };
		if (bubble) return { at: over ?? fraction, text: bubble(over ?? fraction), lift: LIFT };
		return null;
	});
</script>

<div
	class="scrub"
	role="slider"
	tabindex="-1"
	aria-label={label}
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow={Math.round(fraction * 100)}
	onpointerdown={grab}
	onpointermove={drag}
	onpointerleave={() => !held && (over = null)}
	onpointerup={release}
	onpointercancel={release}
>
	<div bind:this={bar} class="bar" style:background={empty}>
		<div class="filled" style:width="calc(6px + (100% - 12px) * {fraction})"></div>
		<div class="thumb" style:left="calc((100% - 12px) * {fraction})"></div>
		{#if shown}
			<div
				class="bubble"
				style:left="calc(6px + (100% - 12px) * {shown.at})"
				style:bottom="{shown.lift}px"
			>
				<span>{shown.text}</span>
			</div>
		{/if}
	</div>
</div>

<style>
	.scrub {
		position: relative;
		display: flex;
		width: 100%;
		height: 24px;
		align-items: center;
		cursor: pointer;
		touch-action: none;
	}

	.bar {
		position: relative;
		width: 100%;
		height: 4px;
		border-radius: 999px;
	}

	.filled {
		height: 100%;
		border-radius: 999px;
		background: var(--m-progress-bar);
	}

	.thumb {
		position: absolute;
		top: -4px;
		width: 12px;
		height: 12px;
		border-radius: 999px;
		background: var(--m-foreground);
	}

	/* the desktop's bubble, a small popover over the line that names the point it stands at */
	.bubble {
		position: absolute;
		z-index: 1;
		display: flex;
		width: 56px;
		margin-left: -28px;
		justify-content: center;
		pointer-events: none;
	}

	.bubble span {
		padding: 0 5.25px;
		border: 1px solid var(--m-border);
		border-radius: 5.25px;
		background: var(--m-popover);
		color: var(--m-popover-foreground);
		font-size: 10.78px;
		font-variant-numeric: tabular-nums;
		line-height: 1.618;
		white-space: nowrap;
	}
</style>
