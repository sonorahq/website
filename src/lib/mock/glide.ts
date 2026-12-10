import { still } from './motion';

/** The desktop's `Glide` easing: each 1/180 s closes this share of what is left. */
const EASE = 0.12;
const HERTZ = 180;
/** How close a glide comes to its goal before it lands on it. */
const REST = 0.5;
/** The longest frame a glide steps over at once, so a stalled tab does not jump. */
const STALL = 64;

type Drift = { goal: number; frame: number; beat: number; at: number };

const drifts = new WeakMap<HTMLElement, Map<'x' | 'y', Drift>>();

const read = (node: HTMLElement, axis: 'x' | 'y') =>
	axis === 'x' ? node.scrollLeft : node.scrollTop;

const reach = (node: HTMLElement, axis: 'x' | 'y') =>
	axis === 'x' ? node.scrollWidth - node.clientWidth : node.scrollHeight - node.clientHeight;

function write(node: HTMLElement, axis: 'x' | 'y', value: number) {
	if (axis === 'x') node.scrollLeft = value;
	else node.scrollTop = value;
}

/** Where a glide under way on `node` is headed, or where it stands when nothing is moving it. */
export function goal(node: HTMLElement, axis: 'x' | 'y'): number {
	return drifts.get(node)?.get(axis)?.goal ?? read(node, axis);
}

/**
 * Scrolls `node` along `axis` to `to` the way the desktop glides a rail or a page: an exponential
 * ease that lands within half a pixel. A second call while one is under way takes over its goal.
 */
export function glide(node: HTMLElement, axis: 'x' | 'y', to: number) {
	const target = Math.max(0, Math.min(to, reach(node, axis)));
	let lanes = drifts.get(node);
	if (!lanes) drifts.set(node, (lanes = new Map()));
	const running = lanes.get(axis);
	if (still()) {
		if (running) cancelAnimationFrame(running.frame);
		lanes.delete(axis);
		write(node, axis, target);
		return;
	}
	if (running) {
		running.goal = target;
		return;
	}
	const drift: Drift = { goal: target, frame: 0, beat: performance.now(), at: read(node, axis) };
	lanes.set(axis, drift);
	const step = (now: number) => {
		const elapsed = Math.min(now - drift.beat, STALL) / 1000;
		drift.beat = now;
		// the browser rounds what it is given, so the glide keeps its own place and only takes
		// the element's when something else moved it
		if (Math.abs(read(node, axis) - drift.at) > 1) drift.at = read(node, axis);
		const left = drift.goal - drift.at;
		if (Math.abs(left) <= REST) {
			write(node, axis, drift.goal);
			lanes.delete(axis);
			return;
		}
		drift.at += left * (1 - Math.pow(1 - EASE, elapsed * HERTZ));
		write(node, axis, drift.at);
		drift.frame = requestAnimationFrame(step);
	};
	drift.frame = requestAnimationFrame(step);
}
