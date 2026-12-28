/** The desktop's tooltip, a small bubble that names a control once the pointer rests on it. */
import type { Action } from 'svelte/action';

/** Which side of its element a tooltip prefers. It takes the other one where the window has no room. */
export type Perch = 'below' | 'above' | 'trailing';

/** `delay` replaces the usual rest before the bubble shows, in milliseconds. */
export type Tip = { text: string; perch?: Perch; delay?: number };

/** How long the pointer rests on an element before its tooltip shows, in milliseconds. */
const DELAY = 800;
/** How far the bubble stands from its element, and the least it keeps from the window's edges. */
const OFFSET = 6;
const MARGIN = 8;

let shown: (() => void) | undefined;

/**
 * Names the element in a tooltip under the pointer. The bubble hangs in the mock's window, wears
 * its tokens and hides on a press. It is drawn only, so the element carries its own `aria-label`.
 */
export const tip: Action<HTMLElement, Tip | string | undefined> = (node, options) => {
	let given = options;
	let timer = 0;
	let bubble: HTMLElement | undefined;

	const hide = () => {
		clearTimeout(timer);
		bubble?.remove();
		bubble = undefined;
		if (shown === hide) shown = undefined;
	};

	const show = () => {
		const { text, perch = 'below' } = typeof given === 'string' ? { text: given } : (given ?? {});
		const app = node.closest<HTMLElement>('.app[style*="--m-radius"]');
		const root = app ?? node.closest<HTMLElement>('[style*="--m-radius"]');
		if (!text || !root || !node.isConnected) return;
		shown?.();
		bubble = document.createElement('div');
		bubble.className = 'mock-tip';
		bubble.setAttribute('aria-hidden', 'true');
		bubble.textContent = text;
		if (!app) bubble.style.position = 'fixed';
		root.append(bubble);
		shown = hide;

		const window = app ? app.getBoundingClientRect() : new DOMRect(0, 0, innerWidth, innerHeight);
		const scale = app ? window.width / app.offsetWidth || 1 : 1;
		const host = node.getBoundingClientRect();
		const at = spot(
			perch,
			{
				left: (host.left - window.left) / scale,
				top: (host.top - window.top) / scale,
				width: host.width / scale,
				height: host.height / scale
			},
			{ width: bubble.offsetWidth, height: bubble.offsetHeight },
			{ width: window.width / scale, height: window.height / scale }
		);
		bubble.style.left = `${at.x}px`;
		bubble.style.top = `${at.y}px`;
	};

	const enter = (event: PointerEvent) => {
		if (event.pointerType === 'touch') return;
		clearTimeout(timer);
		const rest = typeof given === 'object' ? given.delay : undefined;
		timer = window.setTimeout(show, rest ?? DELAY);
	};

	node.addEventListener('pointerenter', enter);
	node.addEventListener('pointerleave', hide);
	node.addEventListener('pointerdown', hide);
	node.addEventListener('wheel', hide, { passive: true });

	return {
		update(next) {
			given = next;
			if (!next) hide();
			else if (bubble) show();
		},
		destroy() {
			hide();
			node.removeEventListener('pointerenter', enter);
			node.removeEventListener('pointerleave', hide);
			node.removeEventListener('pointerdown', hide);
			node.removeEventListener('wheel', hide);
		}
	};
};

type Size = { width: number; height: number };

/** Where a bubble of `size` goes against `host` in a window as large as `room`. */
function spot(perch: Perch, host: Size & { left: number; top: number }, size: Size, room: Size) {
	const middle = host.left + host.width / 2;
	let x = middle - size.width / 2;
	let y: number;
	if (perch === 'trailing') {
		const right = host.left + host.width + OFFSET;
		const left = host.left - OFFSET - size.width;
		x = right + size.width <= room.width - MARGIN || left < MARGIN ? right : left;
		y = host.top + (host.height - size.height) / 2;
	} else {
		const below = host.top + host.height + OFFSET;
		const above = host.top - OFFSET - size.height;
		const fitsBelow = below + size.height <= room.height - MARGIN;
		const fitsAbove = above >= MARGIN;
		const up = perch === 'above' ? fitsAbove || !fitsBelow : fitsAbove && !fitsBelow;
		y = up ? above : below;
	}
	return { x: inside(x, size.width, room.width), y: inside(y, size.height, room.height) };
}

const inside = (start: number, length: number, limit: number) =>
	Math.max(Math.min(Math.round(start), Math.floor(limit - MARGIN - length)), MARGIN);
