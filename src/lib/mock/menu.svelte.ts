import type { Person } from '$lib/mock/together.svelte';

export type Tile = {
	id: string;
	icon: string;
	title: string;
	active?: boolean;
	/** Draws a download ring in place of the icon, this far round, or turning while `null`. */
	ring?: number | null;
	onclick?: () => void;
};

/** A slider with two thumbs that a menu row holds, over `stops` alone when there are any. */
export type Range = {
	bounds: [number, number];
	value: [number, number];
	stops?: number[];
	/** How a value reads. */
	say: (value: number) => string;
	onchange: (value: [number, number]) => void;
};

export type Item = {
	id: string;
	label?: string;
	icon?: string;
	/** Draws a download ring in place of the icon, this far round, or turning while `null`. */
	ring?: number | null;
	cover?: string;
	round?: boolean;
	detail?: string;
	faces?: Person[];
	selected?: boolean;
	checked?: boolean;
	disabled?: boolean;
	separator?: boolean;
	/** Keeps the menu open after a click, for a toggle such as a playlist row. */
	stays?: boolean;
	submenu?: Item[];
	width?: number;
	/** What an info mark at the end of the row says in its tooltip. */
	hint?: string;
	/** A small button at the end of the row, such as the cross that cancels one download. */
	action?: { icon: string; title: string; onclick: () => void };
	/** Draws a search field that narrows the `filtered` rows below it by their label. */
	search?: boolean;
	/** A row the search narrows, and one it hides while anything is typed. */
	filtered?: boolean;
	lead?: boolean;
	/** Draws the row as its label over a slider that narrows a range. */
	range?: Range;
	/** Draws the row as a quiet heading over the rows under it. */
	heading?: boolean;
	onclick?: () => void;
};

/**
 * What a menu holds. `width` fixes how wide it draws, and `least` is the narrowest it draws while
 * its rows may widen it, as the item menus' shared width is.
 */
export type Sheet = {
	items: Item[];
	tiles?: Tile[];
	width?: number;
	least?: number;
	footer?: string[];
};

type Open = {
	x: number;
	y: number;
	/** The height of the trigger a menu opens from, so it can flip above it. */
	span: number;
	align: 'start' | 'end';
	above: boolean;
	build: () => Sheet;
	owner: string;
	/** The button that opened the menu, which a press on does not count as one outside it. */
	trigger: Element | null;
};

let open = $state<Open | null>(null);
let host: HTMLElement | null = null;

/** Turns a point on the page into one inside the mock app, which is scaled down to fit. */
function inside(x: number, y: number) {
	if (!host) return { x, y, scale: 1 };
	const rect = host.getBoundingClientRect();
	const scale = rect.width / host.offsetWidth || 1;
	return { x: (x - rect.left) / scale, y: (y - rect.top) / scale, scale };
}

export const menu = {
	get open() {
		return open;
	},
	get owner() {
		return open?.owner ?? '';
	},
	bind(element: HTMLElement | null) {
		host = element;
	},
	/** Opens a right-click menu where the pointer is. */
	at(event: MouseEvent, owner: string, build: () => Sheet) {
		event.preventDefault();
		event.stopPropagation();
		const at = inside(event.clientX, event.clientY);
		open = {
			x: at.x,
			y: at.y,
			span: 0,
			align: 'start',
			above: false,
			build,
			owner,
			trigger: null
		};
	},
	/** Opens a menu under its trigger, or above it with `above`, lined up with its `align` edge. */
	from(
		trigger: Element,
		owner: string,
		build: () => Sheet,
		{ align = 'start', above = false }: { align?: 'start' | 'end'; above?: boolean } = {}
	) {
		if (open?.owner === owner) {
			open = null;
			return;
		}
		const rect = trigger.getBoundingClientRect();
		const corner = inside(align === 'end' ? rect.right : rect.left, above ? rect.top : rect.bottom);
		const span = rect.height / corner.scale;
		open = { x: corner.x, y: corner.y, span, align, above, build, owner, trigger };
	},
	close() {
		open = null;
	}
};
