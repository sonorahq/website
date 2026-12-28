import { getContext, setContext, type Snippet } from 'svelte';

const KEY = Symbol('page');

/** A hero pinned over a page: how it draws, where it starts in the content and the heights it folds between. */
export type Pinned = {
	draw: Snippet;
	start: number;
	expanded: number;
	compact: number;
};

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

/** The desktop's `smoothstep`: eases `t` in and out between 0 and 1. */
export function smoothstep(t: number): number {
	const x = clamp(t);
	return x * x * (3 - 2 * x);
}

/**
 * What a `PageScroll` shares with the hero and the table it holds. The hero reads how far it has
 * folded from it, and the table where its head sticks.
 */
export class Page {
	/** How far the page has scrolled and the size of what shows of it. */
	scrolled = $state(0);
	width = $state(0);
	/** The room over the page's first child. */
	lead = $state(0);
	/** Whether motion is reduced, which lets the hero scroll away whole and come back compact. */
	still = $state(false);
	hero = $state.raw<Pinned | null>(null);
	/** The table whose head sticks to the page, and how tall that head stands. */
	table = $state.raw<HTMLElement | null>(null);
	head = $state(0);
	/** Where the table starts and ends in the page's content. */
	rows = $state.raw<{ top: number; bottom: number } | null>(null);

	/** The scroll offsets the hero folds between. */
	readonly band = $derived(
		this.hero
			? { start: this.hero.start, end: this.hero.start + this.hero.expanded - this.hero.compact }
			: null
	);

	/** How far the hero has folded, from 0 at rest to 1 compact. */
	readonly progress = $derived.by(() => {
		if (!this.band) return 0;
		const { start, end } = this.band;
		if (this.still) return this.scrolled >= end - 0.5 ? 1 : 0;
		return clamp((this.scrolled - start) / Math.max(end - start, 1));
	});

	/** Where the table's head sticks, which is under the compact hero. */
	readonly stick = $derived(this.hero?.compact ?? 0);

	/** How far down the pinned hero covers the page. */
	readonly covered = $derived.by(() => {
		if (!this.hero) return 0;
		const foot = this.hero.start + this.hero.expanded - this.scrolled;
		return Math.max(foot, this.hero.compact);
	});

	/** How far the page has scrolled past the point where content begins to pass under what is pinned. */
	readonly passed = $derived.by(() => {
		if (this.band) return Math.max(this.scrolled - this.band.end, 0);
		return this.rows && this.head ? Math.max(this.scrolled - this.rows.top, 0) : 0;
	});

	/** How opaque the table's head stands. It fades out before its last row leaves it. */
	readonly lit = $derived.by(() => {
		if (!this.rows || !this.head) return 1;
		const listed = this.rows.bottom - this.rows.top - this.head;
		const span = Math.max(Math.min(listed - TAIL, this.head), 8);
		const left = this.rows.bottom - this.scrolled - this.stick - this.head;
		return clamp(left / span);
	});
}

/** How far below what is pinned the shade runs out. */
export const TAIL = 44;

export const providePage = (page: Page) => setContext(KEY, page);

/** The page around a component, or nothing outside of one. */
export const usePage = () => getContext<Page | undefined>(KEY);
