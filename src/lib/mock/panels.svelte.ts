/** Where the listener keeps the items of the bars, as the desktop's Customize panels page arranges them. */
import { accounts } from '$lib/mock/accounts.svelte';
import { nav, type NavEntry } from '$lib/mock/album';
import { extent, WIDE } from '$lib/mock/extent';
import { route } from '$lib/mock/route.svelte';
import { settings } from '$lib/mock/settings.svelte';

/** The runs of items the window draws: the title bar's three, the sidebar's two and the player bar's two. */
export type Slot =
	'titleStart' | 'titleCenter' | 'titleEnd' | 'sidebar' | 'library' | 'player' | 'playerEnd';

/** Where an item stands: its slot and its place in the run. */
export type Place = { slot: Slot; at: number };

/** An item as a button names and draws it, with the page it opens or the side panel tab it shows. */
export type Tool = { label: string; icon: string; page?: NavEntry; panel?: string };

/** What the window lends the items that open something past the page. */
type Shell = {
	/** Whether the right sidebar shows this tab. */
	shows: (tab: string) => boolean;
	/** Opens the right sidebar on a tab, or closes it when it shows that already and `keep` is not set. */
	show: (tab: string, keep?: boolean) => void;
	fullscreen: () => void;
};

const page = (entry: NavEntry): Tool => ({ label: entry.label, icon: entry.icon, page: entry });
const [home, search, history] = nav.top;
const [songs, albums, artists, playlists] = nav.library;

/** Every item in the desktop's order, which the page of tiles and `show` keep. */
const tools: Record<string, Tool> = {
	home: page(home),
	search: page(search),
	history: page(history),
	settings: page({ screen: 'settings', label: 'Settings', icon: 'settings' }),
	songs: page(songs),
	albums: page(albums),
	artists: page(artists),
	playlists: page(playlists),
	equalizer: page({ screen: 'equalizer', label: 'Equalizer', icon: 'sliders-horizontal' }),
	back: { label: 'Back', icon: 'chevron-left' },
	forward: { label: 'Forward', icon: 'chevron-right' },
	refresh: { label: 'Refresh', icon: 'refresh-cw' },
	fullscreen: { label: 'Now playing', icon: 'maximize' },
	lyrics: { label: 'Lyrics', icon: 'mic-vocal', panel: 'lyrics' },
	queue: { label: 'Queue', icon: 'list-music', panel: 'queue' },
	members: { label: 'Members', icon: 'users-round-collaboration', panel: 'members' },
	sessions: { label: 'Sessions', icon: 'monitor-speaker' },
	separator: { label: 'Separator', icon: 'minus' }
};
const order = Object.keys(tools);

const fresh = (): Record<Slot, string[]> => ({
	titleStart: ['back', 'forward', 'refresh'],
	titleCenter: [],
	titleEnd: [],
	sidebar: ['home', 'search', 'history'],
	library: ['songs', 'albums', 'artists', 'playlists'],
	player: ['sessions', 'lyrics', 'queue'],
	playerEnd: ['fullscreen']
});

/** The slot an item goes to by itself when it stands in none by default. */
const usual: Record<string, Slot> = {
	settings: 'sidebar',
	equalizer: 'sidebar',
	members: 'player'
};

export const toolOf = (item: string): Tool => tools[item];

/** The desktop's `Destination::refreshes`: the pages with something to load again. */
const REFRESHLESS = ['search', 'settings', 'equalizer', 'customize'];

let slots = $state(fresh());
let shell = $state.raw<Shell | null>(null);

/** Whether `slot` takes `item`. */
export function fits(item: string, slot: Slot): boolean {
	const player = slot === 'player' || slot === 'playerEnd';
	if (item === 'refresh') return slot.startsWith('title');
	if (item === 'sessions') return player;
	return item !== 'separator' || !player;
}

/** The items of a run with a key for each, since a separator may stand in it more than once. */
export function keyed(run: string[]): { item: string; at: number; key: string }[] {
	const seen: Record<string, number> = {};
	return run.map((item, at) => {
		seen[item] = (seen[item] ?? 0) + 1;
		return { item, at, key: seen[item] > 1 ? `${item}-${seen[item]}` : item };
	});
}

export const panels = {
	get slots() {
		return slots;
	},
	/** Lends the items what only the window can open, and answers how to take it back. */
	wire(lent: Shell) {
		shell = lent;
		return () => {
			if (shell === lent) shell = null;
		};
	},
	/** Whether the bars are being arranged, which stills their items. */
	get arranging() {
		return route.now.screen === 'customize';
	},
	/** Whether the search field stands in the title bar, which the Search page then has none of. */
	get searches() {
		return slots.titleCenter.includes('search');
	},
	/** The items that stand in no slot, and the separator, of which there is always another. */
	get unplaced() {
		const placed = new Set(Object.values(slots).flat());
		return order.filter((item) => item === 'separator' || !placed.has(item));
	},
	/** Whether an item is lit, as one is while what it opens shows. */
	lit(item: string): boolean {
		const { page, panel } = tools[item];
		if (panel) return shell?.shows(panel) ?? false;
		if (!page) return false;
		const now = route.now;
		return now.screen === page.screen && (!page.tab || (now.tab ?? 'Songs') === page.tab);
	},
	disabled(item: string): boolean {
		return (item === 'back' && !route.behind) || (item === 'forward' && !route.ahead);
	},
	/** Whether an item has something to offer right now. The bars leave out one that has not. */
	offers(item: string): boolean {
		// a narrow window has no right sidebar, so the items that open it stay out too
		if (tools[item].panel && extent().width < WIDE) return false;
		if (item === 'refresh') return !REFRESHLESS.includes(route.now.screen);
		if (item === 'sessions') return settings.sessionsButton && !!accounts.active;
		if (item === 'lyrics') return settings.lyrics;
		return true;
	},
	/** Opens the members beside the page, whatever the right sidebar shows. */
	members() {
		shell?.show('members', true);
	},
	/** Does what a press on the item does. */
	run(item: string) {
		const { page, panel } = tools[item];
		if (page) route.go({ screen: page.screen, tab: page.tab });
		else if (panel) shell?.show(panel);
		else if (item === 'back') route.back();
		else if (item === 'forward') route.forward();
		else if (item === 'fullscreen') shell?.fullscreen();
	},
	/**
	 * Puts an item before the one at `gap` of a slot, or at its end, taking it out of where it
	 * stood. `gap` counts the places as they were before the move.
	 */
	place(item: string, from: Place | null, slot: Slot, gap = slots[slot].length) {
		if (!fits(item, slot)) return;
		if (from) slots[from.slot].splice(from.at, 1);
		const to = from?.slot === slot && gap > from.at ? gap - 1 : gap;
		slots[slot].splice(to, 0, item);
	},
	/** Takes the item at a place out of its bar. */
	remove({ slot, at }: Place) {
		slots[slot].splice(at, 1);
	},
	/** Puts an item in the slot it belongs to, after those that come before it in the desktop's order. */
	show(item: string) {
		const found = Object.entries(fresh()).find(([, run]) => run.includes(item));
		const slot = (found?.[0] as Slot | undefined) ?? usual[item] ?? 'titleEnd';
		const rank = order.indexOf(item);
		const last = slots[slot].findLastIndex((other) => order.indexOf(other) < rank);
		this.place(item, null, slot, last + 1);
	},
	reset() {
		slots = fresh();
	}
};
