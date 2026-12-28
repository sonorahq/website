/** The item the visitor drags between the bars and the page of tiles, the desktop's `Arranging`. */
import { Sprung, type Spring } from '$lib/mock/motion';
import { fits, panels, toolOf, type Place, type Slot } from '$lib/mock/panels.svelte';

/** Where the held item draws and how: its middle, its size, and how far it is a card with an edge. */
type Pose = { x: number; y: number; width: number; height: number; solid: number; named: number };

/** The size of an item in a bar, of a row of the sidebar, and of the search field in the bar's middle. */
export const BUTTON = { width: 32, height: 26 };
export const ROW = 32;
export const FIELD = { width: 432, height: 26 };
/** The rule a separator draws, with its room. */
const RULE = 8;
/** What the search field asks for. */
export const HINT = 'What do you want to listen to?';
/** The room between two items. */
export const GAP = 3.5;
/** A tile of the page, and the card a held item shrinks into away from the bars. */
export const TILE = { width: 120, height: 88 };
const CHIP = 48;

/** How far outside a slot an item is still taken, and how far it goes before the slot lets it go. */
const TAKES = 4;
const KEEPS = 8;
const STACK_KEEPS = 6;
/** How far the pointer moves before a press becomes a drag. */
const THRESHOLD = 2;

const HOLD: Spring = { duration: 0.38, bounce: 0 };
const LAND: Spring = { duration: 0.34, bounce: 0 };
const REST = 0.3;

/** What a landing item flies to: the tile it becomes in a slot, or the one it is on the page. */
type Landing = { item: string; place: Place | null };

let held = $state<{ item: string; from: Place | null } | null>(null);
let aim = $state<{ slot: Slot; gap: number } | null>(null);
let landing = $state.raw<Landing | null>(null);
let pose = $state.raw<Pose | null>(null);
/** Whether the slots take their new sizes at once, as they do for the frame an item is dropped in. */
let snapping = $state(false);

let app: HTMLElement | null = null;
let pointer = { x: 0, y: 0 };
let grabbed = { x: 0, y: 0 };
let frame = 0;
let springs: Record<keyof Pose, Sprung> | null = null;
let release = () => {};

export const stacks = (slot: Slot) => slot === 'sidebar' || slot === 'library';

/** Whether an item draws as a field where it stands, as the search does in the middle of the title bar. */
const fields = (item: string, slot: Slot) => slot === 'titleCenter' && item === 'search';

/** How long an item stands along its slot. */
export function spanOf(item: string, slot: Slot): number {
	if (item === 'separator') return RULE;
	if (stacks(slot)) return ROW;
	return fields(item, slot) ? FIELD.width : BUTTON.width;
}

/** A point of the page inside the app, which is scaled down to fit. */
function inside(x: number, y: number) {
	const rect = app!.getBoundingClientRect();
	const scale = rect.width / app!.offsetWidth || 1;
	return { x: (x - rect.left) / scale, y: (y - rect.top) / scale };
}

function boxOf(node: Element) {
	const rect = node.getBoundingClientRect();
	const from = inside(rect.left, rect.top);
	const to = inside(rect.right, rect.bottom);
	return { left: from.x, top: from.y, right: to.x, bottom: to.y };
}

type Box = ReturnType<typeof boxOf>;

const covers = (box: Box, by: number) =>
	pointer.x >= box.left - by &&
	pointer.x <= box.right + by &&
	pointer.y >= box.top - by &&
	pointer.y <= box.bottom + by;

const middle = (box: Box) => ({
	x: (box.left + box.right) / 2,
	y: (box.top + box.bottom) / 2
});

/** The tiles of a slot, without the one the held item left. */
function tilesOf(frame: Element, slot: Slot) {
	return [...frame.querySelectorAll<HTMLElement>('[data-panel-at]')]
		.map((node) => ({ node, at: Number(node.dataset.panelAt) }))
		.filter(({ at }) => !(held?.from?.slot === slot && held.from.at === at));
}

const frameOf = (slot: Slot) => app?.querySelector(`[data-panel-slot="${slot}"]`) ?? null;

/** Finds the slot and the gap in it the pointer aims at. It enters a slot at its end. */
function target(item: string): typeof aim {
	for (const frame of app!.querySelectorAll<HTMLElement>('[data-panel-slot]')) {
		const slot = frame.dataset.panelSlot as Slot;
		if (!fits(item, slot)) continue;
		const here = aim?.slot === slot;
		const reach = stacks(slot) ? (here ? STACK_KEEPS : 0) : here ? KEEPS : TAKES;
		if (!covers(boxOf(frame), reach)) continue;
		for (const { node, at } of tilesOf(frame, slot)) {
			const box = boxOf(node);
			if (!covers(box, GAP)) continue;
			const centre = middle(box);
			const past = stacks(slot) ? pointer.y > centre.y : pointer.x > centre.x;
			return { slot, gap: past ? at + 1 : at };
		}
		return here ? aim : { slot, gap: panels.slots[slot].length };
	}
	return null;
}

/** The middle of the hole the slot keeps open, read as it stands while its tiles still slide. */
function hole(slot: Slot, gap: number) {
	const frame = frameOf(slot);
	if (!frame) return pointer;
	const tiles = tilesOf(frame, slot);
	const next = tiles.find(({ at }) => at >= gap);
	const last = tiles.at(-1);
	if (!last) return middle(boxOf(frame));
	const box = boxOf((next ?? last).node);
	const { x, y } = middle(box);
	const past = GAP + spanOf(held!.item, slot) / 2;
	if (stacks(slot)) return { x, y: next ? box.top - past : box.bottom + past };
	return { x: next ? box.left - past : box.right + past, y };
}

/** How the item draws where it is held: as what it would be in the slot it aims at, or as a card. */
function holding(item: string): Pose {
	if (!aim) return { ...pointer, width: CHIP, height: CHIP, solid: 1, named: 0 };
	const frame = frameOf(aim.slot);
	if (stacks(aim.slot) && frame) {
		const box = boxOf(frame);
		const width = box.right - box.left;
		const named = width > ROW * 2 && item !== 'separator' ? 1 : 0;
		return { x: middle(box).x, y: pointer.y, width, height: ROW, solid: 0, named };
	}
	const at = hole(aim.slot, aim.gap);
	return {
		...at,
		width: spanOf(item, aim.slot),
		height: BUTTON.height,
		solid: 0,
		named: fields(item, aim.slot) ? 1 : 0
	};
}

function tileOf({ item, place }: Landing) {
	return place
		? frameOf(place.slot)?.querySelector(`[data-panel-at="${place.at}"]`)
		: app?.querySelector(`[data-panel-item="${item}"]`);
}

/** How the item draws in the tile it lands on, or `null` when the page has none for it. */
function landed(to: Landing): Pose | null {
	const node = tileOf(to);
	if (!node) return null;
	const box = boxOf(node);
	const width = box.right - box.left;
	const row = !!to.place && width > ROW * 2;
	return {
		...middle(box),
		width,
		height: box.bottom - box.top,
		solid: to.place ? 0 : 1,
		named: row && to.item !== 'separator' ? 1 : 0
	};
}

function step(now: number) {
	frame = 0;
	const item = held?.item ?? landing?.item;
	const to = held ? holding(held.item) : landing ? landed(landing) : null;
	if (!item || !to) return finish();
	springs ??= {
		x: new Sprung(grabbed.x),
		y: new Sprung(grabbed.y),
		width: new Sprung(to.width),
		height: new Sprung(to.height),
		solid: new Sprung(to.solid),
		named: new Sprung(to.named)
	};
	const made = springs;
	const spring = held ? HOLD : LAND;
	const drawn = { ...to };
	for (const key of Object.keys(to) as (keyof Pose)[]) {
		const rest = key === 'solid' || key === 'named' ? 0.01 : REST;
		drawn[key] = made[key].follow(to[key], spring, rest, now);
	}
	pose = drawn;
	if (!held && Object.values(made).every((one) => one.resting)) return finish();
	frame = requestAnimationFrame(step);
}

function wake() {
	if (!frame) frame = requestAnimationFrame(step);
}

function finish() {
	if (frame) cancelAnimationFrame(frame);
	frame = 0;
	springs = null;
	held = null;
	aim = null;
	landing = null;
	pose = null;
}

/** Lets the item go where it is aimed. Aimed at no slot, it leaves the one it came from. */
function drop(cancelled: boolean) {
	if (!held) return;
	const { item, from } = held;
	const to = cancelled ? null : aim;
	let place: Place | null = null;
	if (to) {
		panels.place(item, from, to.slot, to.gap);
		const moved = from?.slot === to.slot && to.gap > from.at;
		place = { slot: to.slot, at: moved ? to.gap - 1 : to.gap };
	} else if (cancelled) place = from;
	else if (from) panels.remove(from);
	snapping = true;
	landing = { item, place };
	held = null;
	aim = null;
	requestAnimationFrame(() => requestAnimationFrame(() => (snapping = false)));
	wake();
}

export const arrange = {
	get held() {
		return held;
	},
	get aim() {
		return aim;
	},
	get pose() {
		return pose;
	},
	get snapping() {
		return snapping;
	},
	/** The item in flight, for its picture, whether it is held or landing. */
	get flying() {
		const item = held?.item ?? landing?.item;
		const slot = held ? aim?.slot : landing?.place?.slot;
		if (!item || !pose) return null;
		const tool = toolOf(item);
		return { icon: tool.icon, label: slot && fields(item, slot) ? HINT : tool.label };
	},
	/** Whether the tile at a place, or an item's own on the page, is empty while the item is in flight. */
	away(item: string, place: Place | null): boolean {
		if (landing)
			return place
				? landing.place?.slot === place.slot && landing.place.at === place.at
				: !landing.place && landing.item === item && item !== 'separator';
		if (!held || place) return false;
		return !held.from && held.item === item && item !== 'separator';
	},
	/** Takes hold of an item once the pointer moves off with it, and drops it where it is let go. */
	grab(event: PointerEvent, item: string, from: Place | null) {
		if (event.button !== 0) return;
		event.preventDefault();
		release();
		finish();
		app = (event.currentTarget as Element).closest<HTMLElement>('.app');
		if (!app) return;
		const start = { x: event.clientX, y: event.clientY };
		grabbed = middle(boxOf(event.currentTarget as Element));
		const move = (now: PointerEvent) => {
			pointer = inside(now.clientX, now.clientY);
			if (!held) {
				if (Math.hypot(now.clientX - start.x, now.clientY - start.y) < THRESHOLD) return;
				held = { item, from };
				if (from) aim = { slot: from.slot, gap: from.at };
			}
			const next = target(item);
			if (next?.slot !== aim?.slot || next?.gap !== aim?.gap) aim = next;
			wake();
		};
		const end = (now: PointerEvent) => {
			release();
			drop(now.type === 'pointercancel');
		};
		const escape = (now: KeyboardEvent) => {
			if (now.key !== 'Escape') return;
			now.stopPropagation();
			release();
			drop(true);
		};
		release = () => {
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', end);
			window.removeEventListener('pointercancel', end);
			window.removeEventListener('keydown', escape, true);
			release = () => {};
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', end);
		window.addEventListener('pointercancel', end);
		window.addEventListener('keydown', escape, true);
	},
	/** Lets go of everything as the page is left. */
	stop() {
		release();
		finish();
	}
};
