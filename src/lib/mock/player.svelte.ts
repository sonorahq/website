import { untrack } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';
import { album, catalogue, origin, similar, tracks, upcoming } from '$lib/mock/album';
import { sight } from '$lib/mock/sight.svelte';

const albumOrder = tracks.map((track) => track.id);
const playlistOrder = upcoming.map((track) => track.id);
/** The track the mock opens on, already playing from the Quiet Hours playlist. */
const OPENING = 'x1';
/** How often the seek bar and the clocks move while the window is seen, in milliseconds. */
const BEAT = 50;

function after(id: string) {
	const at = albumOrder.indexOf(id);
	return at < 0 ? [...albumOrder] : albumOrder.slice(at + 1);
}

function scramble(ids: string[]) {
	const out = [...ids];
	for (let i = out.length - 1; i > 0; i -= 1) {
		const j = Math.floor(Math.random() * (i + 1));
		[out[i], out[j]] = [out[j], out[i]];
	}
	return out;
}

let current = $state(OPENING);
let past = $state(['g1', 'p1', 's1']);
let source = $state(playlistOrder.slice(playlistOrder.indexOf(OPENING) + 1));
let queued = $state([...source]);
/** What the queue plays from, and the song it was started on when that is a radio. */
let from = $state<{ name: string; kind: string; seed?: string }>(origin);
let suggested = $state(similar.map((track) => track.id));
let playing = $state(true);
let elapsed = $state(5);
/** Where along the song a held seek bar stands, and whether it was dragged since it was pressed. The song itself plays on until the bar is let go. */
let scrub = $state<{ at: number; dragged: boolean } | null>(null);
/** Whether the visitor has yet to touch playback. Until then the opening track loops, so the site keeps its colours. */
let untouched = true;
let volume = $state(0.7);
let shuffle = $state(false);
let repeat = $state(0);
let radio = $state(true);
let rotation = 0;
/** How many songs at the front of the queue were put there by hand. */
let hand = $state(0);
const liked = new SvelteSet(['t2', 'n2', 'b3']);
let ticker = 0;
/** Whether a window is mounted, so the song may run. */
let mounted = false;
/** How many windows play this song, the desktop mock and the phones. */
let windows = 0;
let anchor = 0;
let base = 0;

function replenish() {
	if (!radio || suggested.length >= 3) return;
	const more = [];
	while (suggested.length + more.length < similar.length) {
		more.push(similar[rotation % similar.length].id);
		rotation += 1;
	}
	suggested = [...suggested, ...more];
}

const span = () => catalogue.get(current)?.length ?? 0;

/** Where the song stands this instant, in seconds, which runs ahead of `elapsed` between its beats. */
const running = () =>
	ticker ? Math.min(base + (performance.now() - anchor) / 1000, span()) : elapsed;

function stop() {
	clearTimeout(ticker);
	ticker = 0;
}

/** Waits for the next beat of the clock. While nobody sees the window that is the end of the song. */
function wait() {
	stop();
	if (!playing || !mounted) return;
	const left = Math.max((span() - base) * 1000 - (performance.now() - anchor), 0);
	ticker = window.setTimeout(tick, sight.seen ? Math.min(BEAT, left) : left);
}

function wind() {
	anchor = performance.now();
	base = elapsed;
}

function remember() {
	past = [...past, current];
}

function land(value: number) {
	scrub = null;
	elapsed = value;
	wind();
	wait();
}

function start(id: string) {
	remember();
	current = id;
	land(0);
	source = after(id);
	queued = shuffle ? scramble(source) : [...source];
	hand = 0;
	from = { name: album.title, kind: 'Album' };
}

function advance() {
	if (queued.length) {
		const [next, ...rest] = queued;
		remember();
		current = next;
		queued = rest;
		hand = Math.max(hand - 1, 0);
		land(0);
		return true;
	}
	if (suggested.length) {
		const [next, ...rest] = suggested;
		remember();
		current = next;
		suggested = rest;
		land(0);
		replenish();
		return true;
	}
	return false;
}

/** Moves the song on, and to the next one at its end. */
function tick() {
	const along = running();
	if (along < span()) elapsed = along;
	else if (repeat === 2 || untouched) land(0);
	else if (!advance()) {
		if (repeat === 1) start(albumOrder[0]);
		else {
			land(span());
			playing = false;
		}
	}
	wait();
}

export const player = {
	get id() {
		return current;
	},
	get track() {
		return catalogue.get(current) ?? tracks[0];
	},
	get from() {
		return from;
	},
	get past() {
		return past;
	},
	get queued() {
		return queued;
	},
	get suggested() {
		return radio ? suggested : [];
	},
	get playing() {
		return playing;
	},
	/** Seconds into the song, or the place a held seek bar stands at. */
	get elapsed() {
		if (scrub) return scrub.at * this.track.length;
		return Math.min(elapsed, this.track.length);
	},
	/**
	 * `elapsed` to the instant, for a loop that draws every frame. Reading it does not subscribe to
	 * the song moving on.
	 */
	get position() {
		return untrack(() => (scrub ? scrub.at * this.track.length : running()));
	},
	get progress() {
		return this.elapsed / this.track.length;
	},
	/** Whether the seek bar is held, which has the clocks and the lyrics follow it rather than the song. */
	get scrubbing() {
		return scrub !== null;
	},
	/** Whether the held seek bar was dragged, rather than only pressed. */
	get dragged() {
		return scrub?.dragged ?? false;
	},
	/** How many songs at the front of `queued` were added by hand. */
	get added() {
		return Math.min(hand, queued.length);
	},
	get volume() {
		return volume;
	},
	get shuffle() {
		return shuffle;
	},
	get repeat() {
		return repeat;
	},
	get radio() {
		return radio;
	},
	get reordered() {
		return queued.length !== source.length || queued.some((id, at) => id !== source[at]);
	},

	likes(id: string) {
		return liked.has(id);
	},
	toggleLike(id: string) {
		if (liked.has(id)) liked.delete(id);
		else liked.add(id);
	},

	/**
	 * Starts the clock of a track that is already playing, as the window mounts in the browser, and
	 * sets its pace again whenever the window comes into sight or leaves it.
	 */
	wake() {
		if (!mounted) wind();
		mounted = true;
		if (playing) tick();
	},
	resume() {
		untouched = false;
		if (playing) return;
		playing = true;
		wind();
		wait();
	},
	pause() {
		untouched = false;
		elapsed = running();
		playing = false;
		stop();
	},
	toggle() {
		if (playing) this.pause();
		else this.resume();
	},
	select(id: string) {
		if (id === current) {
			this.toggle();
			return;
		}
		const at = queued.indexOf(id);
		if (at >= 0) {
			remember();
			current = id;
			land(0);
			queued = queued.slice(at + 1);
			hand = Math.max(hand - at - 1, 0);
			this.resume();
			return;
		}
		if (suggested.includes(id)) {
			remember();
			current = id;
			land(0);
			suggested = suggested.slice(suggested.indexOf(id) + 1);
			replenish();
			this.resume();
			return;
		}
		start(id);
		this.resume();
	},
	/** Goes back to the song at `index` of the history, with the ones played since up next again. */
	revisit(index: number) {
		const id = past[index];
		if (!id) return;
		queued = [...past.slice(index + 1), current, ...queued];
		hand = 0;
		past = past.slice(0, index);
		current = id;
		land(0);
		this.resume();
	},
	previous() {
		untouched = false;
		scrub = null;
		if (running() > 3) {
			land(0);
			return;
		}
		if (past.length) {
			this.revisit(past.length - 1);
			return;
		}
		const at = albumOrder.indexOf(current);
		this.select(albumOrder[at <= 0 ? albumOrder.length - 1 : at - 1]);
	},
	next() {
		if (advance()) {
			this.resume();
			return;
		}
		this.select(albumOrder[0]);
	},
	seek(fraction: number) {
		untouched = false;
		land(fraction * this.track.length);
	},
	/** Holds the seek bar at a share of the song, or lets go of it with `null` and leaves the song where it is. */
	scrub(at: number | null, dragged = false) {
		scrub = at === null ? null : { at, dragged };
	},
	setVolume(level: number) {
		volume = level;
	},
	playShuffled() {
		shuffle = true;
		const rest = scramble(albumOrder);
		const [first, ...tail] = rest;
		remember();
		current = first;
		land(0);
		source = after(first);
		queued = tail;
		hand = 0;
		from = { name: album.title, kind: 'Album' };
		this.resume();
	},
	toggleShuffle() {
		untouched = false;
		shuffle = !shuffle;
		queued = shuffle ? scramble(queued) : [...source];
		hand = 0;
	},
	cycleRepeat() {
		untouched = false;
		repeat = (repeat + 1) % 3;
	},
	toggleRadio() {
		radio = !radio;
		if (radio) replenish();
	},
	resetQueue() {
		queued = [...source];
		hand = 0;
		shuffle = false;
	},
	clearQueue() {
		queued = [];
		hand = 0;
	},
	/** Takes the song at `index` out of the history, the songs up next or the similar tracks. */
	drop(list: 'past' | 'queued' | 'suggested', index: number) {
		if (list === 'past') past = past.filter((_, at) => at !== index);
		else if (list === 'queued') {
			queued = queued.filter((_, at) => at !== index);
			if (index < hand) hand -= 1;
		} else suggested = suggested.filter((_, at) => at !== index);
	},
	/** Moves the songs up next at `from`, in their order, into the gap before the one at `gap`. */
	move(from: number | number[], gap: number) {
		const picked = new Set(Array.isArray(from) ? from : [from]);
		const before = queued.slice(0, gap).filter((_, at) => !picked.has(at));
		const after = queued.slice(gap).filter((_, at) => !picked.has(gap + at));
		const moved = queued.filter((_, at) => picked.has(at));
		const left = [...picked].filter((at) => at < hand).length;
		hand += (gap < hand ? moved.length : gap === hand ? left : 0) - left;
		queued = [...before, ...moved, ...after];
	},
	/** Puts songs at the front of the queue, after the ones queued by hand, or at its very end. */
	enqueue(ids: string[], where: 'next' | 'end' | 'last') {
		const fresh = ids.filter((id) => id !== current);
		if (!fresh.length) return;
		const rest = queued.filter((id) => !fresh.includes(id));
		const kept = queued.slice(0, hand).filter((id) => !fresh.includes(id)).length;
		if (where === 'last') {
			queued = [...rest, ...fresh];
			hand = kept;
			return;
		}
		const at = where === 'next' ? 0 : kept;
		queued = [...rest.slice(0, at), ...fresh, ...rest.slice(at)];
		hand = kept + fresh.length;
	},
	/** Starts a list of songs from its first one, the way a page's Play button does. */
	play(ids: string[], name: string, kind: string) {
		const [first, ...rest] = shuffle ? scramble(ids) : ids;
		if (!first) return;
		remember();
		current = first;
		land(0);
		source = rest;
		queued = [...rest];
		hand = 0;
		from = { name, kind, seed: kind === 'Radio' ? ids[0] : undefined };
		this.resume();
	},
	/** Counts a window in until the returned function runs. The last one to go stops the clock, with the song left where it stood. */
	join(): () => void {
		windows++;
		return () => {
			if (--windows) return;
			elapsed = running();
			mounted = false;
			stop();
		};
	}
};
