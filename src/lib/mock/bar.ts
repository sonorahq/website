/**
 * How the player bar lays itself out, shared by the bar, the window that hangs it and the
 * fullscreen player that lines up with it. Every length is in the window's own pixels.
 */
import { extent, WIDE } from './extent';
import { panels, type Slot } from './panels.svelte';
import { settings } from './settings.svelte';

/** The least width a window needs for the "Wide windows" choice of the floating bar. */
const GRAND = 1440;
/** The least width the Classic and Compact layouts need in one row. The other two need `WIDE`. */
const ROOMY = 620;
/** The clear space around the floating pill, the most it grows to and how tall it stands. */
export const CLEAR = 12;
const PILL_MOST = 800;
export const PILL = 58;
/** The padding inside the pill's ends, and the larger one before a cover that starts it. */
export const PILL_PAD = 13;
export const PILL_LEAD = 21;
/** The five small transport buttons with the gaps between them. */
const TRANSPORT = 188;
const TOOL = 32;
const TOOL_GAP = 3.5;
const GAP = 7;
const FULL = 76;
/** How tall the bar stands in two rows, and its padding along the window's foot. */
const STACK = 100;
const STRIP_PAD = 17.5;
/** The gap between the three columns of the Classic layout, and the one before its volume slider. */
const COLUMN_GAP = 14;
const VOLUME_GAP = 3.5;
/** How wide the volume slider draws, and the least it shrinks to before it folds into a button. */
const VOLUME = 110;
const VOLUME_TIGHT = 72;
/** What the seek bar keeps while the volume shrinks, then while the title does, and the most it takes. */
const SEEK_KEEP = 300;
const SEEK_LEAST = 260;
const SEEK_FLOOR = 220;
const SEEK_MOST = 560;
/** What each side leaves the title before the seek bar shrinks to its floor. */
const TITLE_ROOM = 196;

export type BarLayout = 'Classic' | 'Centered' | 'Compact' | 'Minimal';

/** The layout the bar draws. A bar that may float draws Compact as Classic. */
export function barLayout(): BarLayout {
	const picked = settings.playerBar as BarLayout;
	return picked === 'Compact' && settings.playerBarIsland !== 'Off' ? 'Classic' : picked;
}

/** How wide the bar's right side is while its volume is a lone button. */
export function toolsWidth(): number {
	const run = (count: number) => TOOL * count + TOOL_GAP * Math.max(count - 1, 0);
	return run(toolCount('player', 2)) + TOOL + run(toolCount('playerEnd', 1)) + GAP * 2;
}

/** How many buttons a slot of the bar draws, or tiles while the bars are arranged, with room for `least` of those. */
function toolCount(slot: Slot, least: number): number {
	const items = panels.slots[slot];
	if (panels.arranging) return Math.max(items.length, least);
	return items.filter((item) => panels.offers(item)).length;
}

/** Whether the window is too narrow for the layout in one row. The bar then stands at its foot in two. */
export function stacked(): boolean {
	const layout = barLayout();
	return extent().width < (layout === 'Centered' || layout === 'Minimal' ? WIDE : ROOMY);
}

/** The narrowest pill that still holds every control of the layout. */
function least(): number {
	const layout = barLayout();
	if (layout === 'Minimal') return PILL_PAD * 2 + TRANSPORT + 35 + 182 + toolsWidth();
	if (layout === 'Centered') return WIDE;
	return Math.max(ROOMY, PILL_LEAD + PILL_PAD + 28 + TRANSPORT + toolsWidth() * 2);
}

/** Whether the bar floats over the page as a pill. */
export function floats(): boolean {
	const { width } = extent();
	const wanted =
		settings.playerBarIsland === 'When it fits' ||
		(settings.playerBarIsland === 'Wide windows' && width >= GRAND);
	return wanted && !stacked() && width - CLEAR * 2 >= least();
}

/** Whether the bar is glass that lets the page show through. */
export const glassy = (): boolean => settings.playerBarTransparent && settings.blur;

/**
 * How the Classic layout splits its row, as the desktop's `classic`: the width of the middle with
 * the seek bar, and of the volume slider, which is 0 once the volume folds into a button. The
 * sides share the rest evenly. `pill` is how wide the bar is when it floats.
 */
export function classicSplit(pill: number | null): { middle: number; volume: number } {
	const inside = pill === null ? extent().width - STRIP_PAD * 2 : pill - PILL_LEAD - PILL_PAD;
	const row = inside - COLUMN_GAP * 2;
	const rising = toolsWidth();
	const around = rising + VOLUME_GAP;
	const keep = Math.min(Math.max(row / 3, SEEK_KEEP), SEEK_MOST);
	const slider = (row - keep) / 2 - around;
	if (slider >= VOLUME_TIGHT) return { middle: keep, volume: Math.min(slider, VOLUME) };
	const middle = row - (around + VOLUME_TIGHT) * 2;
	if (middle >= SEEK_LEAST) return { middle, volume: VOLUME_TIGHT };
	const least = Math.max(row - TITLE_ROOM * 2, SEEK_FLOOR);
	return { middle: Math.min(least, keep, row - rising * 2), volume: 0 };
}

/** How tall a bar along the window's foot stands in its layout. */
export function stripHeight(): number {
	if (stacked()) return STACK;
	const layout = barLayout();
	return layout === 'Compact' || layout === 'Minimal' ? PILL : FULL;
}

/** How much of the window's foot the bar takes, with the clear space around a floating pill. */
export const barHeight = (): number => (floats() ? PILL + CLEAR * 2 : stripHeight());

/** How far below its place in a full bar the fullscreen button of a low bar sits. */
export const cornerDrop = (): number => Math.max((FULL - barHeight()) / 2, 0);

/** How large the bar draws the playing cover. */
export const barCover = (): number => (floats() || stripHeight() < FULL ? 34 : 42);

/** Whether the pill fits on a page this wide, which it otherwise reaches past to both sides. */
export const fitsPage = (page: number): boolean => Math.min(page - CLEAR * 2, PILL_MOST) >= least();

/** Where the pill starts and how wide it is, for a page starting at `left`. `shift` runs from 0, centred on the page, to 1, centred on the window. */
export function pillSpan(left: number, page: number, shift: number): [number, number] {
	const whole = extent().width;
	const width = Math.min(
		Math.max(Math.min(page - CLEAR * 2, PILL_MOST), least()),
		whole - CLEAR * 2
	);
	const middle = left + page / 2;
	return [middle + (whole / 2 - middle) * shift - width / 2, width];
}
