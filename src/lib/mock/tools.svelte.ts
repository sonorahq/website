/**
 * The tools the title bar offers for the page on screen: its search, the order and the filters of
 * what it lists, and whether that shows as cards or rows. A page offers its listing, the bar builds
 * the menus from it, and both read the same choices, which stay for as long as the visitor does.
 */
import { clock, shelf } from '$lib/mock/album';
import { downloads } from '$lib/mock/downloads.svelte';
import type { Item, Sheet } from '$lib/mock/menu.svelte';
import { player } from '$lib/mock/player.svelte';
import { route, type Stop } from '$lib/mock/route.svelte';
import type { Spec } from '$lib/mock/table';

/** A row of a table, whose further fields its columns name. */
export type Row = { id: string; title: string; cover: string } & Record<string, unknown>;

export type Order = 'ascending' | 'descending';
export type Sorting = { key: string; order: Order };
export type Mode = 'Grid' | 'List';

/** One way to narrow a listing: a range of a number, or a switch that keeps only some rows. */
export type Axis = {
	key: string;
	label: string;
	/** The number a range narrows, with whether it reads as a time and moves only between numbers some row has. */
	range?: { of: (row: Row) => number; clock?: boolean; stepped?: boolean };
	keeps?: (row: Row) => boolean;
	/** Leaves a switch out of the menu while no row passes it. */
	scarce?: boolean;
	/** The switch this one turns off as it turns on. */
	against?: string;
};

export type Listing = {
	columns: Spec[];
	rows: Row[];
	axes: Axis[];
	/** What the search looks for its words in. */
	words: (row: Row) => string[];
	/** Whether the listing can be shuffled into a random order. */
	random?: boolean;
	/** Rows that stay in front in every order, as folders do. */
	leads?: (row: Row) => boolean;
};

/** What the visitor chose for one page. */
type Choices = {
	sorting: Sorting | null;
	spans: ReadonlyMap<string, [number, number]>;
	flags: ReadonlySet<string>;
	/** What a random order is drawn from, new each time one is asked for. */
	seed: number;
};

const RANDOM = 'random';
const orders: Record<string, Sorting> = {
	'library-Albums': { key: 'artist', order: 'ascending' },
	'library-Artists': { key: 'title', order: 'ascending' }
};
const modes = $state<Record<string, Mode>>({});

/**
 * Every page's choices by its key. They stand here and not in `Tools`, since Svelte does not track
 * state for the reaction that creates it, and a page's tools are made by whatever reads them first.
 */
let chosen = $state.raw<Record<string, Choices>>({});
let query = $state('');
let listing = $state.raw<Listing | null>(null);

/** Reads and changes what the visitor chose for one page. */
class Tools {
	constructor(private key: string) {}

	private get now(): Choices {
		return (
			chosen[this.key] ?? {
				sorting: orders[this.key] ?? null,
				spans: new Map(),
				flags: new Set(),
				seed: 0
			}
		);
	}

	private change(next: Partial<Choices>) {
		chosen = { ...chosen, [this.key]: { ...this.now, ...next } };
	}

	get sorting() {
		return this.now.sorting;
	}

	get spans() {
		return this.now.spans;
	}

	get flags() {
		return this.now.flags;
	}

	get seed() {
		return this.now.seed;
	}

	get narrowed() {
		return this.spans.size + this.flags.size > 0;
	}

	/** Steps an order along as the desktop does: its first direction, the other one, then off. */
	cycle(key: string, first: Order = 'ascending') {
		const { sorting, seed } = this.now;
		if (sorting?.key !== key)
			this.change({ sorting: { key, order: first }, seed: key === RANDOM ? seed + 1 : seed });
		else if (sorting.order === first && key !== RANDOM)
			this.change({ sorting: { key, order: first === 'ascending' ? 'descending' : 'ascending' } });
		else this.change({ sorting: null });
	}

	/** Turns a switch on or off, and `against` off with it. */
	flip(key: string, against?: string) {
		const flags = new Set(this.flags);
		if (!flags.delete(key)) flags.add(key);
		if (against) flags.delete(against);
		this.change({ flags });
	}

	/** Narrows a range, or lets everything in again without a `span`. */
	narrow(key: string, span?: [number, number]) {
		const spans = new Map(this.spans);
		if (span) spans.set(key, span);
		else spans.delete(key);
		this.change({ spans });
	}

	/** Takes every filter off. */
	widen() {
		this.change({ spans: new Map(), flags: new Set() });
	}
}

const keyOf = ({ screen, tab, id }: Stop) =>
	screen === 'library' ? `library-${tab ?? 'Songs'}` : [screen, id, tab].filter(Boolean).join('-');

/** Where the choice between cards and rows is kept: for each library section, and once for every artist or genre. */
const modeKey = ({ screen, tab }: Stop) => (screen === 'library' ? `library-${tab}` : screen);

export const tools = {
	get query() {
		return query;
	},
	set query(value: string) {
		query = value;
	},
	get mode(): Mode {
		return modes[modeKey(route.now)] ?? 'Grid';
	},
	set mode(value: Mode) {
		modes[modeKey(route.now)] = value;
	},
	/** The choices for the page on screen. */
	get here() {
		return new Tools(keyOf(route.now));
	},
	get sorted() {
		return this.here.sorting !== null;
	},
	/** Shows a page's listing to the title bar, and answers how to take it back. */
	offer(next: Listing) {
		listing = next;
		return () => {
			if (listing === next) listing = null;
		};
	}
};

const RELEASED = /^\d+$/;

/** The text of a cell, empty when the row has nothing for its column. */
export function textOf(row: Row, key: string): string {
	const raw = row[key];
	if (key === 'album') return shelf.get(String(raw))?.title ?? '';
	if (key === 'length') return clock(Number(raw));
	return raw === undefined || raw === null ? '' : String(raw);
}

/** What a row is ordered by under a column: a number for counts, times and dates, folded text otherwise. */
function weight(row: Row, key: string): string | number {
	if (key === 'length') return Number(row.length);
	const text = textOf(row, key);
	if (key === 'added' || key === 'at') return Date.parse(text) || 0;
	const bare = text.replaceAll(',', '');
	if (RELEASED.test(bare)) return Number(bare);
	return plain(text);
}

export const plain = (text: string) =>
	text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();

/** A number drawn from a row's id and the seed, which a random order sorts by. */
function chance(id: string, seed: number) {
	let hash = 2166136261 ^ (seed * 7919);
	for (const letter of id) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
	hash = Math.imul(hash ^ (hash >>> 15), 2246822507);
	return (hash ^ (hash >>> 13)) >>> 0;
}

/** A listing's rows as the page shows them, each with its place in the page's own order. */
export function arranged(list: Listing, { sorting, spans, flags, seed }: Tools, search = '') {
	const needle = plain(search.trim());
	const rows = list.rows
		.map((row, at) => ({ row, at }))
		.filter(({ row }) => !needle || list.words(row).some((word) => plain(word).includes(needle)))
		.filter(({ row }) =>
			list.axes.every(({ key, range, keeps }) => {
				if (keeps) return !flags.has(key) || keeps(row);
				const span = spans.get(key);
				if (!span || !range) return true;
				const value = range.of(row);
				return value >= span[0] && value <= span[1];
			})
		);
	if (sorting) {
		const { key, order } = sorting;
		const sign = order === 'ascending' ? 1 : -1;
		rows.sort((one, other) => {
			if (key === 'index') return (one.at - other.at) * sign;
			if (key === RANDOM) return chance(one.row.id, seed) - chance(other.row.id, seed);
			const [a, b] = [weight(one.row, key), weight(other.row, key)];
			const by = typeof a === 'string' ? a.localeCompare(String(b)) : a - (Number(b) || 0);
			return by * sign || one.at - other.at;
		});
	}
	const { leads } = list;
	if (!leads) return rows;
	return [...rows.filter(({ row }) => leads(row)), ...rows.filter(({ row }) => !leads(row))];
}

/** The columns no row of a listing has a value for, which its table leaves out. */
export const blankIn = ({ columns, rows }: Listing) =>
	new Set(
		columns
			.filter((spec) => !spec.anchored && !spec.thumb && spec.key !== 'title')
			.filter((spec) => rows.every((row) => !textOf(row, spec.key)))
			.map((spec) => spec.key)
	);

/** The Sort menu of the page: every column it can be ordered by, and Random where it can be shuffled. */
export function sortSheet(): Sheet {
	if (!listing) return { items: [] };
	const { here } = tools;
	const blank = blankIn(listing);
	const row = (key: string, label: string, first?: Order): Item => {
		const on = here.sorting?.key === key ? here.sorting.order : null;
		return {
			id: `sort-${key}`,
			label,
			selected: on !== null,
			icon: on && key !== RANDOM ? (on === 'ascending' ? 'chevron-up' : 'chevron-down') : undefined,
			stays: true,
			onclick: () => here.cycle(key, first)
		};
	};
	return {
		width: 190,
		items: [
			...listing.columns
				.filter((spec) => spec.sortable !== false && !blank.has(spec.key))
				.map((spec) => row(spec.key, spec.label, spec.first)),
			...(listing.random ? [row(RANDOM, 'Random')] : [])
		]
	};
}

/** The Filters menu of the page. A filter that would leave everything in is not offered. */
export function filterSheet(): Sheet {
	if (!listing) return { items: [] };
	const { rows, axes } = listing;
	const { here } = tools;
	const items = axes.flatMap(({ key, label, range, keeps, scarce, against }): Item[] => {
		if (keeps) {
			const on = here.flags.has(key);
			if (!on && (rows.every(keeps) || (scarce && !rows.some(keeps)))) return [];
			return [
				{
					id: `filter-${key}`,
					label,
					selected: on,
					stays: true,
					onclick: () => here.flip(key, against)
				}
			];
		}
		const values = rows.map(range!.of).filter((value) => value > 0);
		const stops = [...new Set(values)].sort((one, other) => one - other);
		if (stops.length < 2) return [];
		const bounds: [number, number] = [stops[0], stops[stops.length - 1]];
		return [
			{
				id: `filter-${key}`,
				label,
				stays: true,
				range: {
					bounds,
					value: here.spans.get(key) ?? bounds,
					stops: range!.stepped ? stops : undefined,
					say: (value) => (range!.clock ? clock(value) : String(Math.round(value))),
					onchange: ([low, high]) =>
						here.narrow(key, low <= bounds[0] && high >= bounds[1] ? undefined : [low, high])
				}
			}
		];
	});
	return {
		width: 260,
		items: [
			...items,
			...(items.length ? [{ id: 'filters-end', separator: true }] : []),
			{
				id: 'filters-reset',
				label: 'Reset filters',
				stays: true,
				onclick: () => here.widen()
			}
		]
	};
}

/** The filters every table of songs has. A library that mixes local files in adds two of its own. */
export function trackAxes(local?: (id: string) => boolean): Axis[] {
	return [
		{ key: 'duration', label: 'Duration', range: { of: (row) => Number(row.length), clock: true } },
		{ key: 'favorites', label: 'Favorites only', keeps: (row) => player.likes(row.id) },
		...sourceAxes((row) => downloads.state(row.id) === 'done', local && ((row) => local(row.id)))
	];
}

/** Downloaded, offered once something is, and Local only and Streaming only in a mixed library. */
export function sourceAxes(done: (row: Row) => boolean, local?: (row: Row) => boolean): Axis[] {
	return [
		{ key: 'downloaded', label: 'Downloaded', keeps: done, scarce: true },
		...(local
			? [
					{ key: 'local', label: 'Local only', keeps: local, against: 'streaming' },
					{
						key: 'streaming',
						label: 'Streaming only',
						keeps: (row: Row) => !local(row),
						against: 'local'
					}
				]
			: [])
	];
}

/** Where the search finds a song: its title, its artist and its album. */
export const trackWords = (row: Row) => [row.title, textOf(row, 'artist'), textOf(row, 'album')];
