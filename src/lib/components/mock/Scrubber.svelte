<script module lang="ts">
	/** How large a swelling bar stands: `slim` among other controls, `large` for a line of its own. */
	export type Swell = 'slim' | 'large';

	/** How thick a swelling bar is at rest, how much it gains held, and how far its ends go out. */
	const SIZES: Record<Swell, { rest: number; growth: number; reach: number }> = {
		slim: { rest: 4, growth: 5, reach: 2 },
		large: { rest: 6, growth: 6, reach: 4 }
	};
	const TRACK = 4;
	/** How tall the slider stands under the pointer. */
	const HIT = 24;
	/** The Classic thumb's size, which also sets where the line starts and ends. */
	const THUMB = 12;
	/** How far the bubble floats over the line. */
	const LIFT = 12;
	/** How far one key press moves the slider. */
	const STEP = 0.05;
	/** How far towards its held size a bar swells under a pointer that has not pressed it. */
	const HOVERED = 0.4;
	const GRIP_REST = 8e-3;
	/** How solid the fill of a swelling bar is at rest. Held, it is all there. */
	const DIM = 0.74;
</script>

<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { pace, springs, Sprung, still } from '$lib/mock/motion';
	import { settings } from '$lib/mock/settings.svelte';

	/**
	 * The desktop's `Scrubber`. Classic is a thin track with a thumb. Fluid is a bar with no thumb
	 * that swells under the pointer and whose fill glides to a press. A seek line and a volume slider
	 * follow the listener's "Seek bar style", and every other slider stays Classic.
	 */
	let {
		fraction,
		label,
		onseek,
		onscrub = undefined,
		bubble = undefined,
		level = false,
		empty = 'color-mix(in srgb, var(--m-muted-foreground) 30%, transparent)',
		swell = undefined,
		subject = undefined,
		vertical = false,
		snug = false,
		thickness = 1,
		dot = 1,
		knob = 'var(--m-foreground)',
		above = HIT / 2,
		swollen = $bindable(0)
	}: {
		fraction: number;
		label: string;
		onseek: (to: number) => void;
		/**
		 * Hears where the held slider stands, and `null` once a hold ends without a release. With it
		 * `onseek` waits for the release, as the seek bar does while the song plays on.
		 */
		onscrub?: (at: number | null, dragged: boolean) => void;
		/** What the bubble over the line says for a point along it, shown where the pointer hovers or drags, as the seek bar shows a time. */
		bubble?: (at: number) => string;
		/** Marks a slider of a level such as the volume, which swells and glides to a level set elsewhere. */
		level?: boolean;
		empty?: string;
		/**
		 * How large the bar stands in the Fluid style, or `false` to stay Classic whatever the
		 * listener picked. A slider with a `bubble` or a `level` is `slim` without it.
		 */
		swell?: Swell | false;
		/** What the line shows, such as the song's id. A new one ends a glide at once. */
		subject?: string;
		/** Stands the slider upright, filling the height of its place. */
		vertical?: boolean;
		/** Rests the bubble on the line, for a row with no room over it. */
		snug?: boolean;
		/** How thick the line draws at rest, as a multiple of its own thickness. */
		thickness?: number;
		/** The size of the Classic thumb as a share of its own, and its colour. */
		dot?: number;
		knob?: string;
		/** How far above the middle of the line the pointer still finds it, in pixels. */
		above?: number;
		/** How far the bar has swollen, from 0 to 1 held, for what brightens along with it. */
		swollen?: number;
	} = $props();

	const size = $derived(swell || (swell === undefined && (bubble || level) ? 'slim' : undefined));
	const fluid = $derived(!!size && settings.seekBarStyle === 'Fluid');
	const sizes = $derived(SIZES[size ?? 'slim']);
	const pin = $derived(fluid ? 0 : THUMB);

	let bar = $state<HTMLElement | null>(null);
	let held = $state(false);
	let hovered = $state(false);
	let over = $state<number | null>(null);

	/** Whether the fill stands where a spring or the pointer has it rather than at `fraction`. */
	let led = $state(false);
	let filled = $state(0);
	const shownFill = $derived(fluid && led ? filled : fraction);

	const grip = new Sprung(0);
	const fill = new Sprung(untrack(() => fraction));
	/** Whether the pointer moved since it pressed, so catching up locks the fill onto it. */
	let dragged = false;
	/** Whether the fill has caught up with the pointer and follows it with no lag. */
	let locked = false;
	let aim = 0;
	let frame = 0;

	function at(event: PointerEvent) {
		if (!bar) return 0;
		const box = bar.getBoundingClientRect();
		const length = vertical ? box.height : box.width;
		const scale = length / (vertical ? bar.offsetHeight : bar.offsetWidth) || 1;
		const travel = length - pin * scale;
		const along = vertical ? box.bottom - event.clientY : event.clientX - box.left;
		return travel <= 0 ? 0 : Math.min(Math.max((along - (pin * scale) / 2) / travel, 0), 1);
	}

	/** The line's length in device pixels, which sets how close to a point counts as there. */
	function length() {
		const box = bar?.getBoundingClientRect();
		return Math.max((vertical ? box?.height : box?.width) ?? 1, 1) * devicePixelRatio;
	}

	const caughtUp = () => Math.min(Math.max(1.5 / length(), 1e-3), 1.5e-2);

	/** Keeps the fill from overshooting its target while it moves towards it. */
	function cap(target: number) {
		const most = ((target - fill.position) * 2 * Math.PI) / (springs.scrubber.duration * pace());
		if ((most > 0 && fill.velocity > most) || (most < 0 && fill.velocity < most))
			fill.velocity = most;
	}

	function lock(target: number) {
		fill.jump(target);
		filled = target;
		locked = held;
	}

	function step(now: number) {
		frame = 0;
		const goal = held ? 1 : hovered ? HOVERED : 0;
		swollen = grip.follow(fluid ? goal : 0, springs.grip, GRIP_REST, now);
		if (led && !locked) {
			const target = held ? aim : fraction;
			cap(target);
			const epsilon = Math.min(Math.max(0.25 / length(), 1e-4), 2e-3);
			filled = Math.min(Math.max(fill.follow(target, springs.scrubber, epsilon, now), 0), 1);
			if (fill.resting) {
				if (held) locked = true;
				else led = false;
			} else if (held && dragged && Math.abs(filled - target) <= caughtUp()) lock(target);
		}
		if (!grip.resting || (led && !locked)) wake();
	}

	function wake() {
		if (!frame && typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(step);
	}

	function grab(event: PointerEvent) {
		if (event.button !== 0) return;
		if (event.currentTarget instanceof Element)
			event.currentTarget.setPointerCapture(event.pointerId);
		const target = at(event);
		if (!led) fill.jump(fraction);
		held = true;
		dragged = false;
		locked = false;
		led = true;
		filled = fill.position;
		aim = target;
		if (still() || Math.abs(target - fill.position) <= caughtUp()) lock(target);
		over = target;
		if (onscrub) onscrub(target, false);
		else onseek(target);
		wake();
	}

	function drag(event: PointerEvent) {
		if (!held && event.buttons) return;
		over = at(event);
		if (!hovered) hovered = true;
		if (held) {
			const previous = aim;
			aim = over;
			dragged = true;
			const crossed = (previous - fill.position) * (aim - fill.position) <= 0;
			if (still() || locked || crossed || Math.abs(aim - fill.position) <= caughtUp()) lock(aim);
			if (onscrub) onscrub(over, true);
			else onseek(over);
		}
		wake();
	}

	function release(event: PointerEvent) {
		if (!held) return;
		held = false;
		dragged = false;
		locked = false;
		const box = (event.currentTarget as Element).getBoundingClientRect();
		hovered =
			event.type === 'pointerup' &&
			event.clientX >= box.left &&
			event.clientX <= box.right &&
			event.clientY >= box.top &&
			event.clientY <= box.bottom;
		if (!hovered) over = null;
		if (onscrub) {
			if (event.type === 'pointerup') onseek(aim);
			else onscrub(null, false);
		}
		wake();
	}

	function leave() {
		if (held) return;
		over = null;
		hovered = false;
		wake();
	}

	function key(event: KeyboardEvent) {
		const by = { ArrowRight: STEP, ArrowUp: STEP, ArrowLeft: -STEP, ArrowDown: -STEP }[event.key];
		const to = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : by ? fraction + by : undefined;
		if (to === undefined) return;
		event.preventDefault();
		event.stopPropagation();
		onseek(Math.min(Math.max(to, 0), 1));
	}

	let last = untrack(() => fraction);
	let shownSubject = untrack(() => subject);

	// a value set from elsewhere glides the fill there, unless the line now shows something else
	$effect(() => {
		const next = fraction;
		const what = subject;
		untrack(() => {
			if (what !== shownSubject) {
				shownSubject = what;
				if (!held) {
					led = false;
					fill.jump(next);
				}
			} else if (level && fluid && !led && next !== last && !still()) {
				fill.jump(last);
				filled = last;
				led = true;
				wake();
			}
			last = next;
		});
	});

	onDestroy(() => {
		if (frame) cancelAnimationFrame(frame);
		if (held) onscrub?.(null, false);
	});

	const rest = $derived(fluid ? sizes.rest : TRACK);
	const thick = $derived(rest * thickness + (fluid ? sizes.growth * swollen : 0));
	const reach = $derived(fluid ? sizes.reach * swollen : 0);
	const lift = $derived.by(() => {
		if (!fluid) return snug ? (TRACK + THUMB) / 2 : LIFT;
		return snug ? sizes.rest + sizes.growth / 2 : LIFT + sizes.growth / 2;
	});
	/** Where the bubble stands along the line, while the pointer is on the slider. */
	const named = $derived(bubble && (over !== null || held) ? (over ?? fraction) : null);
</script>

<div
	class="scrub"
	class:vertical
	role="slider"
	tabindex={0}
	style:height={vertical ? undefined : `${above + HIT / 2}px`}
	style:padding-top={vertical || above === HIT / 2 ? undefined : `${above - rest / 2}px`}
	style:align-items={vertical || above === HIT / 2 ? undefined : 'flex-start'}
	aria-label={label}
	aria-orientation={vertical ? 'vertical' : 'horizontal'}
	aria-valuemin="0"
	aria-valuemax="100"
	aria-valuenow={Math.round(fraction * 100)}
	aria-valuetext={bubble?.(fraction)}
	onpointerdown={grab}
	onpointermove={drag}
	onpointerleave={leave}
	onpointerup={release}
	onpointercancel={release}
	onlostpointercapture={release}
	onkeydown={key}
>
	<div
		bind:this={bar}
		class="line"
		style:--rest="{rest}px"
		style:--thick="{thick}px"
		style:--pin="{pin}px"
		style:--at={shownFill}
	>
		{#if fluid}
			<div class="swell" style:background={empty} style:--reach="{-reach}px">
				<div class="cut" style:opacity={DIM + (1 - DIM) * Math.min(Math.max(swollen, 0), 1)}></div>
			</div>
		{:else}
			<div class="track" style:background={empty}></div>
			<div class="filled"></div>
			<div class="thumb" style:background={knob} style:scale={dot === 1 ? undefined : dot}></div>
		{/if}
		{#if named !== null && bubble}
			<div class="bubble" style:--named={named} style:bottom="{lift}px">
				<span>{bubble(named)}</span>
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

	.scrub.vertical {
		width: 24px;
		height: 100%;
		justify-content: center;
	}

	.line {
		position: relative;
		width: 100%;
		height: var(--rest);
	}

	.vertical .line {
		width: var(--rest);
		height: 100%;
	}

	.track,
	.filled {
		position: absolute;
		inset: calc((var(--rest) - var(--thick)) / 2) 0;
		border-radius: 999px;
	}

	.vertical .track,
	.vertical .filled {
		inset: 0 calc((var(--rest) - var(--thick)) / 2);
	}

	.filled {
		right: auto;
		width: calc(var(--pin) / 2 + (100% - var(--pin)) * var(--at));
		background: var(--m-progress-bar);
	}

	.vertical .filled {
		top: auto;
		width: auto;
		height: calc(var(--pin) / 2 + (100% - var(--pin)) * var(--at));
	}

	.thumb {
		position: absolute;
		top: calc((var(--rest) - var(--pin)) / 2);
		left: calc((100% - var(--pin)) * var(--at));
		width: var(--pin);
		height: var(--pin);
		border-radius: 50%;
	}

	.vertical .thumb {
		top: auto;
		bottom: calc((100% - var(--pin)) * var(--at));
		left: calc((var(--rest) - var(--pin)) / 2);
	}

	/* the bar grows out from the middle of its line, so nothing around it moves */
	.swell {
		position: absolute;
		top: calc((var(--rest) - var(--thick)) / 2);
		right: var(--reach);
		left: var(--reach);
		height: var(--thick);
		overflow: hidden;
		border-radius: 999px;
	}

	.vertical .swell {
		top: var(--reach);
		right: auto;
		bottom: var(--reach);
		left: calc((var(--rest) - var(--thick)) / 2);
		width: var(--thick);
		height: auto;
	}

	.cut {
		width: calc(100% * var(--at));
		height: 100%;
		background: var(--m-progress-bar);
	}

	.vertical .cut {
		position: absolute;
		bottom: 0;
		width: 100%;
		height: calc(100% * var(--at));
	}

	/* the desktop's bubble, a small popover over the line that names the point it stands at */
	.bubble {
		position: absolute;
		left: calc(var(--pin) / 2 + (100% - var(--pin)) * var(--named));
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
		font-size: 11px;
		font-variant-numeric: tabular-nums;
		line-height: 1.618;
		white-space: nowrap;
	}
</style>
