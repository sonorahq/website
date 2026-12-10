<script lang="ts">
	import type { Snippet } from 'svelte';
	import { curve, pace } from '$lib/mock/motion';
	import { glide } from '$lib/mock/glide';

	let {
		children,
		lead = 24,
		trail = 24,
		side = 24,
		scrolled = $bindable(0),
		width = $bindable(0),
		region = $bindable()
	}: {
		children: Snippet;
		/** The padding above the first child and under the last one. */
		lead?: number;
		trail?: number;
		/** The padding either side of the content, which the page bleeds past for a full-width table. */
		side?: number;
		/** How far the page has scrolled, for a banner or a head that follows it. */
		scrolled?: number;
		/** The width the content has inside the side padding. */
		width?: number;
		region?: HTMLDivElement;
	} = $props();

	/** The desktop's `metrics.page`: the widest a page grows, its side insets included. */
	const PAGE = 1280;
	/** The bar's thickness and how far it stands in from the page's edge and from its ends. */
	const BAR = 6;
	const THUMB_INSET = 4;
	const TRACK_INSET = 4;
	const MIN_THUMB = 24;
	/** How faint the thumb rests and how strong it grows under the pointer. */
	const RESTING = 0.35;
	const ACTIVE = 0.55;
	/** How long the bar stays after the page stops moving. */
	const LINGER = 2000;
	/** The bar fades in and out on a spring this long. */
	const FADE = 0.25;
	/** The current row's tick: its height, how far it reaches past the bar and its hit area. */
	const TICK = 2;
	const TICK_OVERHANG = 2;
	const TICK_HIT = 20;
	/** A page shorter than this many screens shows no tick. */
	const TICK_SCREENS = 3;

	let viewport = $state(0);
	let content = $state(0);
	let awake = $state(false);
	let hovered = $state(false);
	let dragging = $state(false);
	let column = $state<HTMLDivElement>();
	/** Where in the content the middle of the row playing now sits, a table row marked `data-current`. */
	let tick = $state<number | null>(null);
	let sleep = 0;

	const hidden = $derived(Math.max(content - viewport, 0));
	const track = $derived(Math.max(viewport - TRACK_INSET * 2 - corner() * 2, 0));
	const thumb = $derived(
		hidden > 0 ? Math.min(Math.max(track * (viewport / content), MIN_THUMB), track) : 0
	);
	const travel = $derived(track - thumb);
	const progress = $derived(hidden > 0 ? Math.min(Math.max(scrolled / hidden, 0), 1) : 0);
	const fade = $derived.by(() => {
		void pace();
		return curve({ duration: FADE * pace(), bounce: 0 });
	});

	/** The tick sits where the thumb's middle would be with the row centred, and only while the row is out of view. */
	const marker = $derived.by(() => {
		if (tick === null || hidden <= 0 || content < viewport * TICK_SCREENS) return null;
		if (tick >= scrolled && tick <= scrolled + viewport) return null;
		const centred = Math.min(Math.max((tick - viewport / 2) / hidden, 0), 1);
		return Math.min(
			Math.max(travel * centred + thumb / 2 - TICK_HIT / 2, 0),
			Math.max(track - TICK_HIT, 0)
		);
	});

	/** The sheet's rounded corner, the desktop's `sheet_corners`, which the track starts below. */
	function corner() {
		if (!region) return 9;
		const radius = parseFloat(getComputedStyle(region).getPropertyValue('--m-radius'));
		return Number.isFinite(radius) ? Math.min(radius, 10) * 1.5 : 9;
	}

	function rouse() {
		awake = true;
		clearTimeout(sleep);
		sleep = window.setTimeout(() => {
			if (!hovered && !dragging) awake = false;
		}, LINGER);
	}

	function measure() {
		if (!region || !column) return;
		viewport = region.clientHeight;
		content = region.scrollHeight;
		width = Math.max(column.clientWidth - side * 2, 0);
		const row = region.querySelector<HTMLElement>('[data-current]');
		if (!row) tick = null;
		else {
			const box = row.getBoundingClientRect();
			tick = box.top - region.getBoundingClientRect().top + region.scrollTop + box.height / 2;
		}
	}

	$effect(() => {
		if (!region || !column) return;
		const watch = new ResizeObserver(measure);
		watch.observe(region);
		watch.observe(column);
		measure();
		const rows = new MutationObserver(measure);
		rows.observe(column, { subtree: true, attributeFilter: ['data-current'] });
		return () => {
			watch.disconnect();
			rows.disconnect();
			clearTimeout(sleep);
		};
	});

	function jump(event: PointerEvent) {
		if (!region || event.button !== 0) return;
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const local = event.clientY - box.top - thumb / 2;
		region.scrollTop = hidden * Math.min(Math.max(local / Math.max(travel, 1), 0), 1);
		rouse();
	}

	function grab(event: PointerEvent) {
		if (!region || event.button !== 0) return;
		event.stopPropagation();
		event.preventDefault();
		const start = event.clientY;
		const base = region.scrollTop;
		const handle = event.currentTarget as HTMLElement;
		handle.setPointerCapture(event.pointerId);
		dragging = true;
		const move = (next: PointerEvent) => {
			if (!region) return;
			region.scrollTop = base + (next.clientY - start) * (hidden / Math.max(travel, 1));
		};
		const done = () => {
			dragging = false;
			handle.removeEventListener('pointermove', move);
			handle.removeEventListener('pointerup', done);
			handle.removeEventListener('pointercancel', done);
			rouse();
		};
		handle.addEventListener('pointermove', move);
		handle.addEventListener('pointerup', done);
		handle.addEventListener('pointercancel', done);
	}

	/** Brings the marked row to the middle of the page. */
	function seek() {
		if (!region || tick === null) return;
		glide(region, 'y', tick - viewport / 2);
		rouse();
	}
</script>

<div class="paper">
	<div
		class="region"
		bind:this={region}
		onscroll={() => {
			if (!region) return;
			scrolled = region.scrollTop;
			measure();
			rouse();
		}}
	>
		<div
			class="column"
			bind:this={column}
			style:max-width="{PAGE}px"
			style:padding="{lead}px {side}px {trail}px"
		>
			{@render children()}
		</div>
	</div>
	{#if hidden > 0}
		<div
			class="bar"
			class:shown={awake || hovered || dragging}
			style:top="{TRACK_INSET + corner()}px"
			style:height="{track}px"
			style:--fade={fade.easing}
			style:--fade-span="{fade.duration}ms"
			role="presentation"
			onpointerenter={() => {
				hovered = true;
				rouse();
			}}
			onpointerleave={() => {
				hovered = false;
				rouse();
			}}
			onpointerdown={jump}
		>
			<div
				class="thumb"
				class:held={dragging}
				role="presentation"
				style:top="{travel * progress}px"
				style:height="{thumb}px"
				style:width="{BAR}px"
				style:right="{THUMB_INSET}px"
				style:--resting={RESTING}
				style:--active={ACTIVE}
				onpointerdown={grab}
			></div>
			{#if marker !== null}
				<button
					type="button"
					class="tick"
					aria-label="Now playing"
					title="Now playing"
					style:top="{marker}px"
					style:height="{TICK_HIT}px"
					style:padding-right="{Math.max(THUMB_INSET - TICK_OVERHANG, 0)}px"
					onpointerdown={(event) => {
						event.stopPropagation();
						event.preventDefault();
						seek();
					}}
				>
					<span style:width="{BAR + TICK_OVERHANG * 2}px" style:height="{TICK}px"></span>
				</button>
			{/if}
		</div>
	{/if}
</div>

<style>
	.paper {
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
	}

	.region {
		flex: 1;
		min-width: 0;
		overflow-x: hidden;
		overflow-y: auto;
		scrollbar-width: none;
		background: var(--m-background);
	}

	.region::-webkit-scrollbar {
		display: none;
	}

	.column {
		position: relative;
		display: flex;
		flex-direction: column;
		margin: 0 auto;
		box-sizing: border-box;
	}

	.bar {
		position: absolute;
		right: 0;
		z-index: 3;
		width: 14px;
		opacity: 0;
		pointer-events: none;
		transition: opacity var(--fade-span) var(--fade);
	}

	.bar.shown {
		opacity: 1;
		pointer-events: auto;
	}

	.thumb {
		position: absolute;
		border-radius: 999px;
		background: color-mix(
			in srgb,
			var(--m-muted-foreground) calc(var(--resting) * 100%),
			transparent
		);
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.thumb:hover,
	.thumb.held {
		background: color-mix(
			in srgb,
			var(--m-muted-foreground) calc(var(--active) * 100%),
			transparent
		);
		transition-duration: 0s;
	}

	.tick {
		position: absolute;
		right: 0;
		display: flex;
		width: 24px;
		align-items: center;
		justify-content: flex-end;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	.tick span {
		border-radius: 1px;
		background: var(--m-primary);
	}

	.tick:hover span {
		background: var(--m-primary-hover);
	}
</style>
