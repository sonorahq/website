<script lang="ts">
	import type { Snippet } from 'svelte';
	import { curve, pace, still } from '$lib/mock/motion';
	import { glide } from '$lib/mock/glide';
	import { settings } from '$lib/mock/settings.svelte';
	import { Page, providePage } from './page.svelte';
	import Shade from './Shade.svelte';

	/**
	 * A page that scrolls between the sidebars. A `PageHero` in it folds into a compact header that
	 * stays at the top, a `Table` keeps its head under that, and what passes under both is shaded.
	 */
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
	/** How long the page stands still inside the hero's fold before it glides on to one of its ends. */
	const SETTLE = 90;
	/** How close to an end of the fold the page counts as resting there. */
	const SNAP_SLACK = 1;

	const page = new Page();
	providePage(page);

	$effect.pre(() => {
		page.lead = lead;
		void settings.motion;
		page.still = still();
	});

	let viewport = $state(0);
	let content = $state(0);
	let awake = $state(false);
	let hovered = $state(false);
	let dragging = $state(false);
	let column = $state<HTMLDivElement>();
	/** Where in the content the middle of the row playing now sits, a table row marked `data-current`. */
	let tick = $state<number | null>(null);
	/** How far the player bar floats over the foot of the page. */
	let floor = $state(0);
	/** The room kept under the last child so a page that reaches the hero's fold can scroll through it. */
	let slack = $state(0);
	let spacer = $state<HTMLDivElement>();
	let sleep = 0;
	let settling = 0;
	let down = true;

	const hidden = $derived(Math.max(content - viewport, 0));
	/** The bar starts below the compact hero and the table's head, the same at every step of the fold. */
	const start = $derived(TRACK_INSET + Math.max(page.stick + page.head, corner()));
	const track = $derived(
		Math.max(viewport - start - TRACK_INSET - (floor > 0 ? floor : corner()), 0)
	);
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
		const top = page.hero ? page.covered + page.head : page.head;
		if (tick >= scrolled + top && tick <= scrolled + viewport - floor) return null;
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
		floor = parseFloat(getComputedStyle(region).getPropertyValue('--m-bottom')) || 0;
		width = Math.max(column.clientWidth - side * 2, 0);
		page.width = region.clientWidth;
		const row = region.querySelector<HTMLElement>('[data-current]');
		const at = row ? place(row) : null;
		tick = at && (at.top + at.bottom) / 2;
		page.rows = page.table ? place(page.table) : null;

		const natural = content - viewport - (spacer?.offsetHeight ?? 0);
		const band = page.band;
		slack =
			band && natural > band.start + SNAP_SLACK && natural < band.end
				? Math.ceil(band.end - natural)
				: 0;
	}

	/** Where `node` starts and ends in the page's content, whatever the window is scaled to. */
	function place(node: HTMLElement) {
		const frame = region!.getBoundingClientRect();
		const scale = frame.width / region!.offsetWidth || 1;
		const box = node.getBoundingClientRect();
		const top = (box.top - frame.top) / scale + region!.scrollTop;
		return { top, bottom: top + box.height / scale };
	}

	/**
	 * Carries a page left standing inside the hero's fold on to the end it was scrolling to, so the
	 * hero never rests half folded.
	 */
	function settle() {
		const band = page.band;
		if (!region || !band || dragging) return;
		const at = region.scrollTop;
		const end = Math.min(band.end, region.scrollHeight - region.clientHeight);
		if (at <= band.start + SNAP_SLACK || at >= end - SNAP_SLACK) return;
		glide(region, 'y', down ? Math.ceil(end) : Math.floor(band.start));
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
			clearTimeout(settling);
		};
	});

	$effect(() => {
		void page.hero;
		void page.table;
		measure();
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
			settle();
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
		down = tick - viewport / 2 > region.scrollTop;
		rouse();
	}
</script>

<div class="paper">
	<div
		class="region"
		bind:this={region}
		onscroll={() => {
			if (!region) return;
			if (region.scrollTop !== scrolled) down = region.scrollTop > scrolled;
			scrolled = region.scrollTop;
			page.scrolled = scrolled;
			measure();
			rouse();
			clearTimeout(settling);
			settling = window.setTimeout(settle, SETTLE);
		}}
	>
		<div
			class="column"
			bind:this={column}
			style:max-width="{PAGE}px"
			style:padding="{lead}px {side}px calc({trail}px + var(--m-bottom, 0px))"
			style:--lead="{lead}px"
			style:--side="{side}px"
		>
			{#if page.passed > 0}
				<div class="over"><Shade {page} /></div>
			{/if}
			{#if page.hero}
				<div
					class="pin"
					class:loose={page.still && page.progress < 1}
					style:--start="{page.hero.start}px"
				>
					{@render page.hero.draw()}
				</div>
			{/if}
			{@render children()}
			{#if page.hero}
				<div class="spacer" bind:this={spacer} style:height="{slack}px"></div>
			{/if}
		</div>
	</div>
	{#if hidden > 0}
		<div
			class="bar"
			class:shown={awake || hovered || dragging}
			style:top="{start}px"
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

	/* what is pinned takes no room of its own, so it never moves the content under it */
	.over,
	.pin {
		position: sticky;
		top: 0;
		flex: none;
		height: 0;
		margin-inline: calc(var(--side) * -1);
	}

	.over {
		z-index: 2;
		margin-block: calc(var(--lead) * -1) var(--lead);
	}

	/* the hero starts where it rests and stays at the top once the page has scrolled that far */
	.pin {
		z-index: 4;
		margin-block: calc(var(--start) - var(--lead)) calc(var(--lead) - var(--start));
	}

	.pin.loose {
		position: relative;
	}

	.spacer {
		flex: none;
	}

	.bar {
		position: absolute;
		right: 0;
		z-index: 5;
		width: 12px;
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
