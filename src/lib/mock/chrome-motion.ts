/**
 * The motion of the mock window's chrome: icons swapping inside a button, the belt of the skip
 * buttons, controls growing into a row and folding out of it, sidebars sliding and the refresh
 * icon's spin. Each is ported from `crates/ui/src/button.rs`, `slots.rs`, `spinner.rs` and
 * `crates/views/src/shells/workspace.rs`, and stands still under reduced motion.
 */
import type { TransitionConfig } from 'svelte/transition';
import { curve, pace, sampler, springs, still, type Spring } from './motion';

/** How small a swapped icon starts as it pops in, the desktop's `POP_FROM`. */
const POP_FROM = 0.6;
/** How far an icon on the skip buttons' belt travels as the next one takes its place. */
const BELT_TRAVEL = 14;
/** A belt of icons moving on by one icon, the desktop's `Springs::BELT`. */
const BELT: Spring = { duration: 0.4, bounce: 0 };
/** How far a slot opens before its control starts to show, the desktop's `CLEAR`. */
const CLEAR = 0.4;
/** The spring a sidebar slides out and back on, quick and without overshoot. */
export const SLIDE: Spring = { duration: 0.2, bounce: 0 };
/** The fullscreen player zooming in, `Springs::shell` at the listener's pace. */
export const shell = (): Spring => ({ duration: 0.3 * pace(), bounce: 0 });
/** How much smaller the fullscreen player starts as it zooms in, the desktop's `SHELL_ZOOM`. */
export const SHELL_ZOOM = 0.03;

const popped = (presence: number) => POP_FROM + (1 - POP_FROM) * presence;
const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** A spring as a transition's duration and easing. */
function sprung(spring: Spring) {
	const made = sampler(spring);
	return { duration: made.duration, easing: made.at };
}

/** A new icon growing in from small as it fades in, on `Springs::SWAP_IN`. */
export function popIn(_node: Element): TransitionConfig {
	if (still()) return { duration: 0 };
	return {
		...sprung(springs.swapIn),
		css: (t) => `opacity: ${clamp(t)}; scale: ${popped(t)}`
	};
}

/** The icon a swap replaced shrinking away over the new one, on `Springs::SWAP_OUT`. */
export function popOut(_node: Element): TransitionConfig {
	if (still()) return { duration: 0 };
	return {
		...sprung(springs.swapOut),
		css: (t) => `opacity: ${clamp(t)}; scale: ${popped(t)}`
	};
}

/**
 * A swap that fades the new icon in over the first half and the old one out over the second, so
 * one of the two is always whole, as the repeat button blends its two glyphs.
 */
export function blend(_node: Element): TransitionConfig {
	if (still()) return { duration: 0 };
	return { ...sprung(springs.swapIn), css: (t) => `opacity: ${clamp(t * 2)}` };
}

/**
 * The skip buttons' belt: the icon in view moves off towards `side` as the next one comes in
 * behind it, each shrinking towards its far end and fading on the square of what is left of it.
 */
export function belt(_node: Element, { side }: { side: 'left' | 'right' }): TransitionConfig {
	if (still()) return { duration: 0 };
	const travel = side === 'left' ? -BELT_TRAVEL : BELT_TRAVEL;
	return {
		...sprung(BELT),
		css: (t, u) => `opacity: ${t * t}; scale: ${popped(t)}; translate: ${travel * -u}px 0`
	};
}

/** The other half of the belt, the icon leaving on the far side. */
export function beltOut(_node: Element, { side }: { side: 'left' | 'right' }): TransitionConfig {
	if (still()) return { duration: 0 };
	const travel = side === 'left' ? -BELT_TRAVEL : BELT_TRAVEL;
	return {
		...sprung(BELT),
		css: (t, u) => `opacity: ${t * t}; scale: ${popped(t)}; translate: ${travel * u}px 0`
	};
}

/**
 * A control growing its place in a row out of nothing while it fades in, or fading out while
 * its place folds up, so its neighbours slide rather than jump. `gap` is the room the row leaves
 * between two controls, which the slot takes along as it folds. Ported from `ui::Slots`.
 */
export function slot(node: Element, { gap = 3 }: { gap?: number } = {}): TransitionConfig {
	if (still()) return { duration: 0 };
	const width = (node as HTMLElement).offsetWidth;
	return {
		...sprung(springs.resize),
		css: (t) => {
			const drawn = Math.max(0, width * t);
			const room = (width + gap) * t;
			const shown = clamp((t - CLEAR) / (1 - CLEAR));
			return `width: ${drawn}px; margin-left: ${room - drawn - gap}px; opacity: ${shown}; overflow: ${t <= CLEAR ? 'hidden' : 'visible'}; flex: none`;
		}
	};
}

/** A field opening out of the button beside it on `Springs::UNFOLD`, springing past its place. */
export function unfoldSlot(
	node: Element,
	{ width, gap = 3 }: { width: number; gap?: number }
): TransitionConfig {
	if (still()) return { duration: 0 };
	void node;
	return {
		...sprung(springs.unfold),
		css: (t) => {
			const drawn = Math.max(0, width * t);
			const room = (width + gap) * t;
			const shown = clamp((t - CLEAR) / (1 - CLEAR));
			return `width: ${drawn}px; margin-left: ${room - drawn - gap}px; opacity: ${shown}; flex: none`;
		}
	};
}

/** A spring as a CSS `transition` timing for the sidebars' slide, or none under reduced motion. */
export function slideTiming(...properties: string[]): string {
	if (still()) return 'none';
	const made = curve(SLIDE);
	return properties
		.map((name) => `${name} ${Math.round(made.duration)}ms ${made.easing}`)
		.join(', ');
}

/** How long one turn of the refresh icon takes, quicker than a spinner's. */
const SPIN = 0.6;
/** How far short of the whole turn a stopping icon hands over to its spring. */
const LEAD = 0.15;
/** The desktop's `Springs::SETTLE`: soft, overshooting a little and swinging back. */
const SETTLE = { stiffness: 160, damping: 17 };

/**
 * The angle of an icon that turns while work runs and springs to rest when it ends, the
 * desktop's `Spin`. `start` and `stop` follow the work, and `onturn` hears every angle in turns.
 */
export function spin(onturn: (turn: number) => void) {
	let origin = 0;
	let settle: { to: number; at: number; settled: number[] } | null = null;
	let frame = 0;
	let turning = false;

	const turns = (now: number) => (now - origin) / 1000 / SPIN;

	/** Samples the settling spring from `LEAD` short of rest at the turning speed. */
	function settling(): number[] {
		const step = 1 / 240;
		let x = -LEAD;
		let v = 1 / SPIN;
		const out: number[] = [x];
		for (let t = 0; t < 3; t += step) {
			const a = -SETTLE.stiffness * x - SETTLE.damping * v;
			v += a * step;
			x += v * step;
			out.push(x);
			if (Math.abs(x) < 0.002 && Math.abs(v) < 0.01) break;
		}
		out.push(0);
		return out;
	}

	function angle(now: number): number | null {
		if (turning) return turns(now);
		if (!settle) return null;
		const coasting = turns(now) - (settle.to - LEAD);
		if (coasting < 0) return turns(now);
		const index = Math.floor(coasting * SPIN * 240);
		if (index >= settle.settled.length) return null;
		return settle.to + settle.settled[index];
	}

	function tick(now: number) {
		const at = angle(now);
		if (at === null) {
			settle = null;
			frame = 0;
			onturn(0);
			return;
		}
		onturn(at);
		frame = requestAnimationFrame(tick);
	}

	return {
		start() {
			if (still() || turning) return;
			const now = performance.now();
			const turned = settle ? (angle(now) ?? 0) % 1 : 0;
			origin = now - turned * SPIN * 1000;
			settle = null;
			turning = true;
			if (!frame) frame = requestAnimationFrame(tick);
		},
		stop() {
			if (!turning) return;
			turning = false;
			settle = { to: Math.ceil(turns(performance.now()) + LEAD), at: 0, settled: settling() };
		},
		destroy() {
			if (frame) cancelAnimationFrame(frame);
			frame = 0;
		}
	};
}
