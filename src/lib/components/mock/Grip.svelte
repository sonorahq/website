<script lang="ts">
	/**
	 * The resize grip on a sidebar's inner edge, as the desktop's panel draws it: an unseen strip
	 * along the border that asks for a new width while it is dragged. It lies clear of a scrollbar
	 * on either side of the border.
	 */
	let {
		side,
		width,
		stops,
		max,
		clear = true,
		label,
		onresize,
		onsettle
	}: {
		side: 'left' | 'right';
		/** How wide the sidebar stands now. */
		width: number;
		/** The widths the sidebar snaps to, narrowest first. Past the last one it takes any width. */
		stops: number[];
		max: number;
		/** Whether the grip keeps off the border, where a scrollbar runs. */
		clear?: boolean;
		label: string;
		/** Hears the width the pointer asks for, before any snapping. */
		onresize: (width: number) => void;
		/** Called once the grip is let go of. */
		onsettle: () => void;
	} = $props();

	/** The breadth of a grip over the border and of one beside it, and the scrollbar's reach past it. */
	const GRIP = 12;
	const CLEAR = 8;
	const REACH = 2;
	const STEP = 16;

	let held = $state(false);
	let origin = 0;
	let start = 0;
	let scale = 1;

	const breadth = $derived(clear ? CLEAR : GRIP);
	/** Both sidebars keep the grip on the page's side of a scrollbar, or centred without one. */
	const offset = $derived(
		!clear ? width - GRIP / 2 : side === 'left' ? width + REACH : width - REACH - CLEAR
	);

	function grab(event: PointerEvent) {
		if (event.button !== 0) return;
		const target = event.currentTarget as HTMLElement;
		const host = target.offsetParent as HTMLElement | null;
		scale = host ? host.getBoundingClientRect().width / host.offsetWidth || 1 : 1;
		held = true;
		origin = event.clientX;
		start = width;
		target.setPointerCapture(event.pointerId);
		event.preventDefault();
	}

	function drag(event: PointerEvent) {
		if (!held) return;
		const travel = (event.clientX - origin) / scale;
		if (!travel) return;
		const next = side === 'left' ? start + travel : start - travel;
		onresize(Math.round(Math.min(Math.max(next, 0), max)));
	}

	function release() {
		if (!held) return;
		held = false;
		onsettle();
	}

	/** An arrow steps the width, or goes on to the next stop where the sidebar takes no width between. */
	function key(event: KeyboardEvent) {
		const grow = side === 'left' ? 'ArrowRight' : 'ArrowLeft';
		const shrink = side === 'left' ? 'ArrowLeft' : 'ArrowRight';
		if (event.key !== grow && event.key !== shrink) return;
		event.preventDefault();
		const least = stops[stops.length - 1];
		const next =
			event.key === grow
				? (stops.find((stop) => stop > width) ?? width + STEP)
				: width > least
					? Math.max(width - STEP, least)
					: (stops.findLast((stop) => stop < width) ?? 0);
		onresize(Math.min(next, max));
		onsettle();
	}
</script>

<!-- a focusable separator is a widget that takes the arrow keys, which the lint does not know -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	class="grip"
	role="separator"
	tabindex="0"
	aria-orientation="vertical"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={max}
	aria-valuenow={Math.round(width)}
	style:left={side === 'left' ? `${offset}px` : undefined}
	style:right={side === 'right' ? `${offset}px` : undefined}
	style:width="{breadth}px"
	onpointerdown={grab}
	onpointermove={drag}
	onpointerup={release}
	onpointercancel={release}
	onkeydown={key}
></div>

<style>
	.grip {
		position: absolute;
		top: 0;
		bottom: var(--m-bottom, 0px);
		z-index: 4;
		cursor: col-resize;
		touch-action: none;
		outline: none;
	}

	/* the pointer needs no mark, but the keyboard has to see what it holds */
	.grip:focus-visible::after {
		content: '';
		position: absolute;
		inset: 0 calc(50% - 1px);
		background: var(--m-border);
	}
</style>
