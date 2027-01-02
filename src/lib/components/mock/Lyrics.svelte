<script lang="ts">
	import { untrack } from 'svelte';
	import { extent } from '$lib/mock/extent';
	import { dots, leftEarly, open, OPENING, over as finished } from '$lib/mock/interlude';
	import { DOT, DOT_GAP, DOT_INSET, type Break } from '$lib/mock/interlude';
	import {
		activeInstrumental,
		activeRow,
		easeInOut,
		gapBefore,
		GLOW_MOST,
		glowing,
		lyricsFor,
		monotone,
		paceLimit,
		rising,
		rowsOf,
		stage,
		sungEnd,
		sungLine,
		SWELL,
		swelling,
		windows
	} from '$lib/mock/lyrics';
	import { CONTROL, DIM, fade, paced, Sprung, still, type Spring } from '$lib/mock/motion';
	import { player } from '$lib/mock/player.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import { sight, spot } from '$lib/mock/sight.svelte';
	import Icon from './Icon.svelte';
	import Perch from './Perch.svelte';

	/**
	 * The synced lyrics of the playing song, the desktop's `LyricsSheet`. The sheet follows the song,
	 * or the seek bar while that is held, until the reader scrolls it, and the rows trail it on
	 * springs of their own. A frame loop draws everything that moves, and rests while nothing does.
	 */
	let {
		stripped = false,
		phone = false,
		foot = 0,
		perch = 12
	}: {
		/** Whether the sheet stands in the fullscreen player, which sets larger verses. */
		stripped?: boolean;
		/** Whether the sheet is the one of the phone apps, with their type, and leaves scrolling to the page. */
		phone?: boolean;
		/** How far a translucent player bar reaches over the sheet's foot. */
		foot?: number;
		/** How far above the foot the button that follows the song again floats. */
		perch?: number;
	} = $props();

	/** Where in the view the sung line is pinned, as a share of its height from the top. */
	const pin = $derived(phone ? 0.095 : 0.3);
	/** The least room above the first verse and below the last. */
	const REST = 72;
	/** How blurred a verse is at the edge of the view, against its size, and how fast it gets there. */
	const BLUR = 0.13;
	const HAZE = 0.45;
	const veiled = $derived(phone ? 0.6 : 0.3);
	const HAZE_LEAST = 0.3;
	const HAZE_STEP = 0.25;
	/** The iPhone app's `LyricsType`: the sung line, the size of the others against it, the gap and the line height, and its `SheetLine` blur. */
	const PHONE = { size: 33, rest: 0.94, gap: 0.79, leading: 40, blur: 4.2 };
	const VERSE_FADE = 1.25;
	const VERSE_PADDING = 0.15;
	const VERSE_SIDE_PADDING = 0.45;
	const VERSE_GAP = 0.6;
	const ACTIVE_GROWTH = 2;
	const FULLSCREEN_GROWTH = 3;
	const LEADING = 1.25;
	/** The side padding of the sheet. */
	const SHEET_PAD = 6;
	/** How far a row may fall behind the sheet, in verse sizes and as a share of the view. */
	const LAG = 24;
	const LAG_SHARE = 0.28;
	/** How much of the sheet's way the last row skips, with the song and behind a held seek bar. */
	const LAG_TRAIL = 0.9;
	const SCRUB_TRAIL = 0.27;
	const LAG_LEAST = 0.05;
	const LAG_STALL = 0.064;
	const LAG_STAGGER = 0.35;
	/** How long a sheet the reader scrolled waits before it follows the song again, in milliseconds. */
	const SETTLE = 4000;
	/** How long the sheet may rest unseen before it is put on the sung line rather than scrolled there. */
	const AWAY = 1000;
	const REVEAL = 1.2;
	const LETTER_RISE = 0.07;
	/** How far below the middle of a line its baseline sits, which a swelling word grows up from. */
	const BASELINE = 0.35;
	/** How far past either end a word inside its row may swell, against the size of the verse. */
	const SWELL_ROOM = 0.1;
	const GLOW_BLUR = 0.14;
	const GLOW_BLUR_LEAST = 4;
	/** How see-through a glowing word turns, so its glow shows through it. */
	const GLOW_SEE = 0.12;
	/** The springs the sheet scrolls on and a row catches up on, by stiffness and damping. */
	const SCROLL = { stiffness: 170, damping: 23 };
	const ROW = { stiffness: 210, damping: 22 };
	/** The spring the haze clears on while the seek bar is dragged. */
	const RESPONSIVE: Spring = { duration: 0.331, bounce: 0 };
	/** How close to open or shut the room of a break rests, and how far past either it is aimed. */
	const ROOM_REST = 0.002;
	const ROOM_PAST = 0.03;
	/** How long a break has shown before a held seek bar leaves its room as open as it was. */
	const ROOM_SEEN = 0.05;
	/** How long nothing has to move under a paused song before the frame loop rests, in milliseconds. */
	const CALM = 1000;
	const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

	/** The largest fullscreen window the lyrics keep their own size in, which a larger one grows them past. */
	const FRAME = { width: 1152, height: 648 };
	const grown = $derived(
		clamp(Math.min(extent().width / FRAME.width, extent().height / FRAME.height), 1, 2)
	);

	const text = (ratio: number) => Math.round(settings.fontSize * ratio);
	/** Rounds a length to half a pixel, so rows rest on whole device pixels of a sharp screen. */
	const snapped = (length: number) => Math.round(length * 2) / 2;
	const verse = $derived(
		phone
			? PHONE.size * PHONE.rest
			: stripped
				? (text(1.69) + FULLSCREEN_GROWTH) * settings.fullscreenLyrics * grown
				: text(1.38) * settings.panelLyrics
	);
	const big = $derived(phone ? PHONE.size : verse + ACTIVE_GROWTH);
	const leading = $derived(phone ? PHONE.leading : snapped(big * LEADING));
	const between = $derived(snapped(phone ? PHONE.size * PHONE.gap : verse * VERSE_GAP));
	const pad = $derived(phone ? 0 : snapped(verse * VERSE_PADDING));
	const side = $derived(phone ? 0 : verse * VERSE_SIDE_PADDING);
	const dot = $derived(snapped(verse * DOT));
	const dotGap = $derived(snapped(verse * DOT_GAP));

	const song = $derived(lyricsFor(player.id));
	const lines = $derived(song.lines);
	const rows = $derived(rowsOf(lines));
	const pace = $derived(paceLimit(lines));
	const karaoke = $derived(settings.karaoke);
	/** Where the song stood when a verse last began or ended, which the frame loop keeps. */
	let at = $derived((void song, player.position));
	const sung = $derived(sungLine(lines, at));

	let view = $state<HTMLElement | null>(null);
	let sheet = $state<HTMLElement | null>(null);
	/** Whether this sheet itself is on the screen, since `sight` covers every window of the mock. */
	let near = $state(true);
	let width = $state(0);
	let tall = $state(0);
	let pinned = $state(true);
	const spots: (HTMLElement | null)[] = $state([]);
	let credit = $state<HTMLElement | null>(null);

	/** The width a verse wraps at, set at its active size, which a smaller verse keeps its breaks to. */
	const wrap = $derived(Math.max(width - SHEET_PAD * 2 - side * 2, 0));

	type Moving = { x: number; v: number };

	/** Steps a damped spring toward `goal` by `dt` seconds, in small steps so a long frame stays stable. */
	function spring(state: Moving, goal: number, stiffness: number, damping: number, dt: number) {
		const steps = Math.max(Math.ceil(dt / (1 / 240)), 1);
		const h = dt / steps;
		for (let i = 0; i < steps; i += 1) {
			state.v += (-stiffness * (state.x - goal) - damping * state.v) * h;
			state.x += state.v * h;
		}
	}

	/** How the sheet follows the song between frames. It lives outside Svelte's state, since it changes every frame. */
	const follow = {
		scroll: { x: 0, v: 0 } as Moving,
		goal: 0,
		seen: 0,
		flying: false,
		flew: true,
		aiming: false,
		/** Whether the sheet set out behind a held seek bar, which its rows trail less. */
		chasing: false,
		placing: true,
		followed: null as number | null,
		put: null as { row: number; at: number } | null,
		nudged: 0,
		/** Where the seek bar was held on the last frame. */
		scrubbed: null as number | null,
		drifts: new Map<number, Moving>(),
		beat: 0,
		drawn: 0,
		hovered: -1,
		fading: -1,
		since: 0,
		lit: -1,
		/** Whether the text is light on dark, the only way a glow shows. */
		glows: true
	};
	const clear = new Sprung(0);

	/** The instrumental breaks being drawn, kept between frames the way `follow` is. */
	const breaks = {
		/** The break playing now, by when it ends, and when its dots first showed. */
		seen: null as { end: number; at: number } | null,
		stand: null as { line: number; at: Break; drawn: number } | null,
		/** The breaks the song left early, whose dots are still on their way out. */
		cuts: new Map<number, { at: Break; since: number }>(),
		rooms: new Map<number, Sprung>(),
		/** The rows giving up their room, and how much of it is left. */
		closing: [] as { row: number; room: number }[]
	};

	const written = new WeakMap<HTMLElement, Record<string, string>>();

	/** Sets a style of `node` unless it has that value already, so a frame in which nothing moved leaves the page as it is. */
	function put(node: HTMLElement, name: string, value: string) {
		let known = written.get(node);
		if (!known) written.set(node, (known = {}));
		if (known[name] === value) return;
		known[name] = value;
		node.style.setProperty(name, value);
	}

	/** Puts the sheet back on the sung line, as a sheet that has just come into view does. */
	function anchor() {
		pinned = true;
		follow.aiming = false;
		follow.followed = null;
	}

	/** Forgets where the sheet stood, so the next frame puts it on the sung line without a glide. */
	function forget() {
		follow.flying = false;
		follow.put = null;
		follow.placing = true;
		follow.followed = null;
		follow.drifts.clear();
		follow.lit = -1;
		breaks.seen = null;
		breaks.stand = null;
		breaks.cuts.clear();
		breaks.rooms.clear();
		pinned = true;
	}

	$effect(() => {
		void song;
		forget();
	});

	$effect(() => (view ? spot(view, (shown) => (near = shown)) : undefined));

	$effect(() => {
		void settings.theme;
		void settings.adaptive;
		void view;
		if (!view) return;
		const read = () => {
			const parts = getComputedStyle(view!)
				.color.match(/[\d.]+/g)
				?.map(Number) ?? [255];
			follow.glows = Math.max(...parts.slice(0, 3)) > 127;
		};
		read();
		const watch = new MutationObserver(read);
		const app = view.closest('.app');
		if (app) watch.observe(app, { attributes: true, attributeFilter: ['style'] });
		return () => watch.disconnect();
	});

	const stepped = (blur: number) => HAZE_STEP * Math.round(blur / HAZE_STEP);

	/**
	 * How far open the room of a break stands. With the song it is as the dots have it. A held seek
	 * bar jumps about in the break, so there the room follows on a spring until it has caught up.
	 */
	function roomOf(line: number, at: Break, scrubbing: boolean, now: number): number {
		const share = open(at);
		if (!at.moving || (!scrubbing && !breaks.rooms.has(line))) return share;
		let room = breaks.rooms.get(line);
		if (!room) {
			room = new Sprung(at.shown > ROOM_SEEN ? share : 0);
			breaks.rooms.set(line, room);
		}
		const goal = share <= ROOM_REST ? -ROOM_PAST : share >= 1 - ROOM_REST ? 1 + ROOM_PAST : share;
		const stands = room.follow(goal, OPENING, ROOM_REST, now);
		if ((at.cut !== undefined && stands <= 0) || (!scrubbing && room.resting))
			breaks.rooms.delete(line);
		return clamp(stands, 0, 1);
	}

	/** Draws the dots of a break into its row, each filled from its near side by the sung colour. */
	function paint(spot: HTMLElement, at: Break) {
		const halo = Math.max(verse * GLOW_BLUR, GLOW_BLUR_LEAST);
		const drawn = dots(at, verse, dot, dotGap);
		spot.querySelectorAll<HTMLElement>('.dot').forEach((node, index) => {
			const { x, y, scale, blur, opacity, reach, glow } = drawn[index];
			const shine = follow.glows ? glow : 0;
			const see = (1 - GLOW_SEE * Math.min(shine / GLOW_MOST, 1)) * 100;
			const lit = `color-mix(in srgb, var(--m-foreground) ${see.toFixed(1)}%, transparent)`;
			const haze = stepped(blur);
			put(
				node,
				'transform',
				`translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) scale(${scale.toFixed(4)})`
			);
			put(node, 'opacity', opacity.toFixed(3));
			put(node, 'filter', haze > HAZE_LEAST && opacity > 0.02 ? `blur(${haze}px)` : '');
			put(
				node,
				'background',
				reach <= 0
					? 'var(--quiet)'
					: reach >= 2
						? lit
						: `linear-gradient(to right, ${lit} ${((reach - 1) * 100).toFixed(1)}%, var(--quiet) ${(reach * 100).toFixed(1)}%)`
			);
			put(
				node,
				'box-shadow',
				shine > 0.005
					? `0 0 ${halo}px color-mix(in srgb, var(--m-foreground) ${(shine * 100).toFixed(1)}%, transparent)`
					: ''
			);
		});
	}

	/** Opens the room of the break that plays, and sees out the ones the song left early. A break takes no room until then. */
	function interludes(position: number, scrubbing: boolean, now: number) {
		const live = activeInstrumental(lines, position);
		const moving = !still();
		const end = live === null ? null : lines[live].start;
		if (pinned && breaks.seen && breaks.seen.end !== end) follow.aiming = true;
		const stand = breaks.stand;
		breaks.stand = null;
		if (
			stand &&
			moving &&
			live !== stand.line &&
			leftEarly(stand.at, position, (now - stand.drawn) / 1000, player.playing && !scrubbing) &&
			!finished({ ...stand.at, cut: 0 })
		)
			breaks.cuts.set(stand.line, { at: stand.at, since: now });
		if (live !== null) breaks.cuts.delete(live);
		if (!moving) {
			breaks.cuts.clear();
			breaks.rooms.clear();
		}
		breaks.closing = [];
		if (end === null) breaks.seen = null;
		else if (breaks.seen?.end !== end) breaks.seen = { end, at: now };

		rows.forEach((row, index) => {
			if (row.kind !== 'break') return;
			const spot = spots[index];
			if (!spot) return;
			const from = lines[row.line].start - gapBefore(lines, row.line);
			let playing: Break | null = null;
			if (row.line === live && breaks.seen) {
				playing = {
					start: from,
					end: lines[row.line].start,
					position,
					shown: Math.min((now - breaks.seen.at) / 1000, position - from),
					moving
				};
				breaks.stand = { line: row.line, at: playing, drawn: now };
			} else {
				const cut = breaks.cuts.get(row.line);
				if (cut) {
					playing = { ...cut.at, cut: (now - cut.since) / 1000 };
					if (finished(playing) && !breaks.rooms.has(row.line)) {
						breaks.cuts.delete(row.line);
						playing = null;
					}
				}
			}
			if (!playing) {
				put(spot, 'display', 'none');
				follow.drifts.delete(index);
				breaks.rooms.delete(row.line);
				if (follow.hovered === index) follow.hovered = -1;
				return;
			}
			const share = roomOf(row.line, playing, scrubbing, now);
			const tall = leading + pad * 2;
			if (playing.cut !== undefined)
				breaks.closing.push({ row: index, room: (tall + between) * share });
			put(spot, 'display', '');
			put(spot, 'height', `${(tall * share).toFixed(2)}px`);
			put(spot, 'margin-bottom', `${(-between * (1 - share)).toFixed(2)}px`);
			paint(spot, playing);
		});
	}

	/**
	 * The desktop's `pin_verse`: aims the sheet at the row the song is on, unless the reader holds it.
	 * With the song it sets out once for each row, and behind a held seek bar on every frame.
	 * `tops` says where each row stands in the sheet.
	 */
	function aim(
		focus: number | null,
		tops: number[],
		height: number,
		reach: number,
		now: number,
		away: boolean,
		scrubbing: boolean
	) {
		const far = follow.followed !== null && focus !== null && Math.abs(follow.followed - focus) > 1;
		if (away && far && !scrubbing) {
			follow.flying = false;
			follow.drifts.clear();
			follow.placing = true;
		}
		if (!pinned) {
			follow.followed = focus;
			if (now - follow.nudged >= SETTLE) anchor();
			else return;
		}
		if (focus === null) return;
		const turned = follow.followed !== focus;
		if (turned) {
			follow.followed = focus;
			follow.aiming = true;
			follow.chasing = scrubbing;
			if (!scrubbing || still()) return;
		}
		if (!spots[focus]) return;
		// rows that give up their room move the ones after them, so the verse is aimed at where it
		// stands once they have
		let closing = 0;
		let above = 0;
		for (const shut of breaks.closing) {
			closing += shut.room;
			if (shut.row < focus) above += shut.room;
		}
		const goal = clamp(height * pin - (tops[focus] - above), -Math.max(reach - closing, 0), 0);
		if (!follow.aiming) {
			if (follow.put?.row === focus && Math.abs(goal - follow.put.at) > 0.5) {
				follow.flying = false;
				follow.put = { row: focus, at: goal };
				follow.scroll = { x: goal, v: 0 };
				follow.seen = goal;
				follow.goal = goal;
			}
			return;
		}
		follow.aiming =
			breaks.closing.length > 0 || (follow.chasing && (turned || breaks.rooms.size > 0));
		follow.flying = true;
		follow.flew = goal <= follow.scroll.x;
		follow.goal = goal;
		if (follow.placing || still()) {
			follow.placing = false;
			follow.put = { row: focus, at: goal };
			follow.scroll = { x: goal, v: 0 };
			follow.seen = goal;
		} else follow.put = null;
	}

	/** The words of a sung verse, in their quiet and their lit copies, and where each stands in it. */
	type Measured = {
		lit: HTMLElement;
		base: HTMLElement[];
		copies: HTMLElement[];
		places: { top: number; left: number; span: number }[];
	};

	/** Finds the words of the sung verse in its row, or nothing while the row is not drawn as one. */
	function measure(row: HTMLElement, index: number): Measured | null {
		const line = lines[index];
		const base = [...row.querySelectorAll<HTMLElement>('.base .word')];
		const lit = row.querySelector<HTMLElement>('.lit');
		const copies = [...row.querySelectorAll<HTMLElement>('.lit .word')];
		if (!lit || base.length !== line.words.length || copies.length !== base.length) return null;
		const places = base.map((word) => ({
			top: word.offsetTop,
			left: word.offsetLeft,
			span: word.offsetWidth
		}));
		return { lit, base, copies, places };
	}

	/** Draws the karaoke fill, rise, glow and swell of the sung verse at `position` in the song. */
	function sweep({ lit, base, copies, places: stands }: Measured, index: number, position: number) {
		const spans = windows(lines[index], pace);
		const soft = verse * REVEAL;
		const rise = Math.max(Math.round(verse * LETTER_RISE * 2), 1) / 2;
		const glow = Math.max(verse * GLOW_BLUR, GLOW_BLUR_LEAST);
		const moving = !still();

		const bands: { top: number; keys: [number, number][]; end: number }[] = [];
		base.forEach((word, spot) => {
			const { top, left: from, span } = stands[spot];
			let band = bands.find((other) => Math.abs(other.top - top) < 2);
			if (!band) {
				band = { top, keys: [], end: 0 };
				bands.push(band);
			}
			const next = stands[spot + 1];
			const inside = !!next && Math.abs(next.top - top) < 2;
			const to = inside ? next.left : from + span;
			const [start, end] = spans[spot];
			const key = (time: number, reach: number) => {
				const last = band.keys[band.keys.length - 1];
				if (last && time <= last[0]) last[1] = Math.max(last[1], reach);
				else band.keys.push([time, Math.max(last?.[1] ?? 0, reach)]);
			};
			key(start, from);
			key(end, to);
			band.end = to;

			const share = moving ? rising(start, end, position) : 0;
			// a word that ends its row grows into the free room after it, and any other one only as far
			// as leaves the spaces around it open
			const room = inside ? Math.min((SWELL_ROOM * 2 * big) / Math.max(span, 1) / SWELL, 1) : 1;
			const grown = moving ? swelling(start, end, position) * room : 0;
			const shine = follow.glows ? glowing(start, end, position) : 0;
			const lifted = `translateY(${(-rise * share).toFixed(2)}px) scale(${(1 + grown).toFixed(4)})`;
			for (const node of [word, copies[spot]]) {
				put(node, 'transform', lifted);
				put(
					node,
					'transform-origin',
					`${inside ? '50%' : '0'} calc(50% + ${(big * BASELINE).toFixed(2)}px)`
				);
			}
			put(
				copies[spot],
				'color',
				shine > 0.005
					? `color-mix(in srgb, var(--m-foreground) ${((1 - GLOW_SEE * Math.min(shine / GLOW_MOST, 1)) * 100).toFixed(1)}%, transparent)`
					: ''
			);
			put(
				copies[spot],
				'text-shadow',
				shine > 0.005
					? `0 0 ${glow}px color-mix(in srgb, var(--m-foreground) ${(shine * 100).toFixed(1)}%, transparent)`
					: ''
			);
		});

		const layers: string[] = [];
		const sizes: string[] = [];
		const places: string[] = [];
		for (const band of bands) {
			const front = monotone(band.keys, position);
			const reach = band.end > 0 ? front * ((band.end + soft) / band.end) : 0;
			layers.push(
				reach > 0
					? `linear-gradient(to right, #000 ${Math.max(reach - soft, 0).toFixed(1)}px, transparent ${reach.toFixed(1)}px)`
					: 'linear-gradient(transparent, transparent)'
			);
			sizes.push(`100% ${leading.toFixed(2)}px`);
			places.push(`0 ${band.top}px`);
		}
		put(lit, 'mask-image', layers.join(', '));
		put(lit, 'mask-size', sizes.join(', '));
		put(lit, 'mask-position', places.join(', '));
	}

	/** Lets the words of a verse that is no longer sung settle back onto their line. */
	function rest(row: HTMLElement | null | undefined) {
		for (const word of row?.querySelectorAll<HTMLElement>('.word') ?? []) {
			put(word, 'transform', '');
			put(word, 'text-shadow', '');
		}
	}

	/** Draws the sheet as it stands at `now`. Everything is measured before anything is moved, so a frame lays the page out once at most. */
	function frame(now: number) {
		const root = view;
		const paper = sheet;
		if (!root || !paper) return;
		// Svelte marks a panel on its way out inert, and what the sheet derives is stale from then on
		if (root.closest('[inert]')) return;
		const dt = Math.min((now - follow.beat) / 1000, LAG_STALL);
		follow.beat = now;
		const away = now - follow.drawn >= AWAY;
		if (!stripped && stage.fullscreen) return;
		follow.drawn = now;

		// the sung line is pinned within the part of the view above a translucent player bar,
		// while the rows go on under it and haze down to the panel's own foot
		const full = root.clientHeight;
		const height = full - foot;
		if (height <= 0) return;
		const position = player.position;
		const held = player.scrubbing ? position : null;
		const scrubbing = held !== null;
		// every move of a held seek bar takes the sheet back from a reader who scrolled it
		if (scrubbing && held !== follow.scrubbed && !pinned) anchor();
		follow.scrubbed = held;

		const crossed = lines.some((line) => {
			const end = sungEnd(line);
			return at >= end !== position >= end;
		});
		const sungAt = sungLine(lines, position);
		if (crossed || sungAt !== sung) at = position;

		const last = spots[rows.length - 1]?.offsetHeight ?? 0;
		interludes(position, scrubbing, now);
		const over = Math.max(height * pin, REST);
		const under = Math.max(height * (1 - pin) - last, REST);
		put(paper, 'padding-top', `${Math.round(over)}px`);
		put(paper, 'padding-bottom', `${Math.round(under + foot)}px`);

		const elements = [...spots.slice(0, rows.length), credit];
		const reach = Math.max(paper.offsetHeight - full, 0);
		const tops = elements.map((spot) => spot?.offsetTop ?? 0);
		const heights = elements.map((spot) => spot?.offsetHeight ?? 0);
		const singing =
			karaoke && sungAt !== null
				? spots[rows.findIndex((row) => row.kind === 'verse' && row.line === sungAt)]
				: null;
		const words = singing && sungAt !== null ? measure(singing, sungAt) : null;

		aim(activeRow(rows, lines, position), tops, height, reach, now, away, scrubbing);

		if (still()) {
			follow.scroll = { x: follow.goal, v: 0 };
			follow.drifts.clear();
		} else if (pinned) {
			spring(follow.scroll, follow.goal, SCROLL.stiffness, SCROLL.damping, dt);
			if (Math.abs(follow.scroll.x - follow.goal) < 0.05 && Math.abs(follow.scroll.v) < 0.5)
				follow.scroll = { x: follow.goal, v: 0 };
		}
		const offset = follow.scroll.x;
		const step = follow.flying ? offset - follow.seen : 0;
		follow.seen = offset;
		put(paper, 'transform', `translateY(${offset.toFixed(2)}px)`);

		const sharpness = clear.follow(player.dragged ? 1 : 0, RESPONSIVE, 1e-3, now);
		const hazing = settings.blurLyrics && pinned;
		const blur = phone ? PHONE.blur : verse * BLUR;
		const sharpen = easeInOut(clamp((now - follow.since) / paced(DIM), 0, 1));
		if (follow.fading >= 0 && sharpen >= 1) follow.fading = -1;
		const most = Math.min(verse * LAG, height * LAG_SHARE);
		const trail = follow.chasing ? SCRUB_TRAIL : LAG_TRAIL;

		elements.forEach((spot, index) => {
			const row = rows[index];
			if (!spot || (row?.kind === 'break' && spot.style.display === 'none')) return;
			const top = tops[index] + offset;
			let along = clamp(top / height, 0, 1);
			if (!follow.flew) along = 1 - along;
			let drift = 0;
			const lagging = follow.drifts.get(index);
			if (lagging || step !== 0) {
				const state = lagging ?? { x: 0, v: 0 };
				state.x = clamp(state.x - step * trail * along, -most, most);
				const frequency = 1 - LAG_STAGGER * along;
				spring(state, 0, ROW.stiffness * frequency * frequency, ROW.damping * frequency, dt);
				if (Math.abs(state.x) < LAG_LEAST && Math.abs(state.v) < LAG_LEAST * 10)
					follow.drifts.delete(index);
				else {
					follow.drifts.set(index, state);
					drift = state.x;
				}
			}
			put(spot, 'transform', drift ? `translateY(${drift.toFixed(2)}px)` : '');
			if (row?.kind !== 'verse') return;

			const tall = heights[index];
			const broad = tall > leading * 1.5 + pad * 2;
			if (spot.classList.contains('broad') !== broad) spot.classList.toggle('broad', broad);
			let softness = 0;
			if (hazing && row.line !== sungAt) {
				const place = top + drift;
				const travel = place - height * pin;
				const span = height * (travel >= 0 ? 1 - pin : pin);
				const outside = place + tall + blur < 0 || place - blur > full;
				softness = outside ? 0 : Math.abs(clamp(travel / Math.max(span, 1), -1, 1)) ** HAZE;
				softness *= 1 - clamp(sharpness, 0, 1);
				if (index === follow.hovered) softness = 0;
				else if (index === follow.fading) softness *= sharpen;
			}
			const veil = softness > 0 ? 1 - veiled * softness : 1;
			const haze = stepped(blur * softness);
			put(spot, 'opacity', veil < 1 ? veil.toFixed(3) : '');
			put(spot, 'filter', haze > HAZE_LEAST ? `blur(${haze}px)` : '');
		});

		if (follow.lit !== -1 && follow.lit !== sungAt) {
			rest(spots[rows.findIndex((row) => row.kind === 'verse' && row.line === follow.lit)]);
			follow.lit = -1;
		}
		if (words && sungAt !== null) {
			sweep(words, sungAt, position);
			follow.lit = sungAt;
		}
	}

	/** Whether the sheet still has somewhere to go once the song stands still. */
	const moving = () =>
		player.playing ||
		player.scrubbing ||
		!pinned ||
		follow.aiming ||
		follow.scroll.x !== follow.goal ||
		follow.drifts.size > 0 ||
		follow.fading >= 0 ||
		breaks.cuts.size > 0 ||
		breaks.rooms.size > 0 ||
		!clear.resting ||
		(!stripped && stage.fullscreen);

	let handle = 0;
	/** When the sheet last moved, which the loop rests a while after. */
	let moved = 0;

	/** Runs the frame loop, or keeps it running. */
	function rouse() {
		moved = performance.now();
		if (handle || !sight.seen || !near || !lines.length) return;
		follow.beat = moved;
		handle = requestAnimationFrame(function loop(now) {
			frame(now);
			if (moving()) moved = now;
			handle = now - moved < CALM ? requestAnimationFrame(loop) : 0;
		});
	}

	function halt() {
		cancelAnimationFrame(handle);
		handle = 0;
	}

	$effect(() => {
		if (!sight.seen || !near || !lines.length) return;
		untrack(rouse);
		return halt;
	});

	$effect(() => {
		// a paused song moves only when it is sought
		if (!player.playing) void player.elapsed;
		void [width, tall, foot, verse, settings.blurLyrics, settings.karaoke, settings.motion];
		void pinned;
		untrack(rouse);
	});

	/** Lets the reader scroll the sheet away from the song, unless the window holds the wheel for the page. */
	function wheel(event: WheelEvent) {
		if (phone || !view || !sheet || view.style.overflow === 'hidden') return;
		event.preventDefault();
		const reach = Math.max(sheet.offsetHeight - view.clientHeight, 0);
		pinned = false;
		follow.flying = false;
		follow.put = null;
		follow.drifts.clear();
		follow.nudged = performance.now();
		const to = clamp(follow.scroll.x - event.deltaY, -reach, 0);
		follow.scroll = { x: to, v: 0 };
		follow.goal = to;
		rouse();
	}

	function warm(index: number) {
		if (phone) return;
		rouse();
		if (follow.hovered >= 0 && follow.hovered !== index) cool(follow.hovered);
		follow.hovered = index;
		if (follow.fading === index) follow.fading = -1;
	}

	function cool(index: number) {
		if (follow.hovered !== index) return;
		follow.hovered = -1;
		follow.fading = index;
		follow.since = performance.now();
		rouse();
	}

	function seek(to: number) {
		anchor();
		player.seek(Math.max(to, 0) / player.track.length);
	}

	/** Sets the first haze of a row as it comes in, so a new sheet never shows sharp for a frame. */
	function hazed(node: HTMLElement, sharp: boolean) {
		if (sharp || !settings.blurLyrics || still()) return;
		put(node, 'opacity', `${1 - veiled}`);
		put(node, 'filter', `blur(${stepped(phone ? PHONE.blur : verse * BLUR)}px)`);
	}
</script>

{#if lines.length}
	<div
		class="verses"
		class:phone
		bind:this={view}
		bind:clientWidth={width}
		bind:clientHeight={tall}
		onwheel={wheel}
		onscroll={() => view && (view.scrollTop = 0)}
		style:--verse="{verse}px"
		style:--pad="{pad}px"
		style:--side="{side}px"
		style:--rest={PHONE.rest}
		style:--leading="{leading}px"
		style:--fade="{verse * VERSE_FADE}px"
		style:--dot="{dot}px"
	>
		<div class="sheet" bind:this={sheet} style:gap="{between}px">
			{#each rows as row, index (`${player.id}-${row.kind}-${row.line}`)}
				{@const line = lines[row.line]}
				{#if row.kind === 'break'}
					<div
						class="spot break"
						role="button"
						tabindex="-1"
						aria-label="Instrumental break"
						style="display: none"
						bind:this={spots[index]}
						onclick={() => seek(line.start - gapBefore(lines, row.line))}
						onkeydown={() => {}}
						onpointerenter={() => warm(index)}
						onpointerleave={() => cool(index)}
					>
						<span class="content dots">
							<span
								class="row"
								style:gap="{dotGap}px"
								style:margin="0 {snapped(verse * DOT_INSET)}px"
							>
								{#each [0, 1, 2] as place (place)}<i class="dot"></i>{/each}
							</span>
						</span>
					</div>
				{:else}
					{@const lead = row.line === sung}
					{@const worded = karaoke && line.words.length > 0}
					{@const size = lead || phone ? big : verse}
					<div
						class="spot verse"
						class:sung={lead}
						class:karaoke={lead && worded}
						class:past={!lead && ((sung ?? -1) > row.line || at >= sungEnd(line))}
						role="button"
						tabindex="-1"
						aria-label={line.text}
						aria-current={lead || undefined}
						bind:this={spots[index]}
						use:hazed={lead}
						onclick={() => seek(line.start)}
						onkeydown={() => {}}
						onpointerenter={() => warm(index)}
						onpointerleave={() => cool(index)}
					>
						<span class="content">
							<span
								class="words"
								style:max-width={wrap ? `${(wrap * size) / big}px` : undefined}
								style:font-size="{size}px"
							>
								{#if worded}
									<span class="base"
										>{#each line.words as word, spot (spot)}<span class="word"
												>{word.word.trim()}</span
											>{spot + 1 < line.words.length ? ' ' : ''}{/each}</span
									>
									{#if lead}
										<span class="lit" aria-hidden="true" out:fade={{ span: CONTROL }}
											>{#each line.words as word, spot (spot)}<span class="word"
													>{word.word.trim()}</span
												>{spot + 1 < line.words.length ? ' ' : ''}{/each}</span
										>
									{/if}
								{:else}
									{line.text}
								{/if}
							</span>
						</span>
					</div>
				{/if}
			{/each}

			<div class="credit" bind:this={credit}>
				<span class="source">Lyrics from {song.source}</span>
				<span>Written by {song.by}</span>
			</div>
		</div>
	</div>
	{#if !pinned}
		<Perch title="Follow the song again" bottom={perch} onclick={anchor} />
	{/if}
{:else}
	<div class="vacancy">
		<Icon name="mic-off" size={70} />
		<p>No lyrics found, sorry!</p>
	</div>
{/if}

<style>
	.verses {
		--quiet: color-mix(in srgb, var(--m-foreground) 56%, transparent);
		--past: color-mix(in srgb, var(--m-foreground) 22.4%, transparent);
		--ahead: color-mix(in srgb, var(--m-foreground) 33.6%, transparent);
		position: relative;
		flex: 1;
		min-height: 0;
		overflow-y: auto;
		scrollbar-width: none;
		mask-image: linear-gradient(
			to bottom,
			transparent 0,
			#000 var(--fade),
			#000 calc(100% - var(--fade)),
			transparent 100%
		);
	}

	.sheet {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		padding: 72px 6px;
		will-change: transform;
	}

	.spot {
		display: flex;
		width: 100%;
		flex: none;
		cursor: pointer;
	}

	.content {
		display: flex;
		min-width: 0;
		padding: var(--pad) var(--side);
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		transition:
			background-color var(--m-dim) var(--m-ease-in-out),
			scale var(--m-quick) var(--m-ease-in-out);
	}

	/* a verse of one row ends its hover tint where the words do, and a wrapped one spans the sheet */
	.spot:global(.broad) .content {
		width: 100%;
	}

	.spot:focus-visible {
		outline: none;
	}

	.verses:not(.phone) .spot:hover .content {
		background: var(--m-table-hover);
		transition-duration: 0s, var(--m-quick);
	}

	.spot:active .content {
		scale: 0.955;
	}

	.dots {
		height: 100%;
		padding-block: 0;
	}

	.row {
		display: flex;
		align-items: center;
	}

	.dot {
		flex: none;
		width: var(--dot);
		height: var(--dot);
		border-radius: 50%;
		opacity: 0;
	}

	/* the first dot grows from the edge the text starts at, so it never leaves it */
	.dot:first-child {
		transform-origin: left center;
	}

	.words {
		position: relative;
		display: block;
		font-weight: 600;
		line-height: var(--leading);
		color: var(--ahead);
		overflow-wrap: break-word;
		transition:
			font-size var(--m-base) var(--m-ease-out-expo),
			max-width var(--m-base) var(--m-ease-out-expo),
			color var(--m-base) var(--m-ease-out-expo);
	}

	.phone {
		--quiet: color-mix(in srgb, var(--m-foreground) 50%, transparent);
		--past: color-mix(in srgb, var(--m-foreground) 40%, transparent);
		--ahead: color-mix(in srgb, var(--m-foreground) 60%, transparent);
		overflow: hidden;
	}

	/* a line grows as it is sung without being set anew, so its breaks and its neighbours stand still */
	.phone .words {
		font-weight: 700;
		letter-spacing: -0.022em;
		transform: scale(var(--rest));
		transform-origin: left center;
		transition:
			transform 0.2s cubic-bezier(0.16, 1, 0.3, 1),
			color 0.2s cubic-bezier(0.16, 1, 0.3, 1);
	}

	.phone .sung .words {
		transform: none;
	}

	.past .words {
		color: var(--past);
	}

	.sung .words {
		color: var(--m-foreground);
	}

	.karaoke .words {
		color: var(--quiet);
	}

	.base,
	.lit {
		display: block;
	}

	.lit {
		position: absolute;
		top: 0;
		left: 0;
		width: 100%;
		color: var(--m-foreground);
		mask-repeat: no-repeat;
		mask-image: linear-gradient(transparent, transparent);
	}

	.word {
		display: inline-block;
		transition:
			transform var(--m-base) var(--m-ease-out-expo),
			text-shadow var(--m-control) var(--m-ease-in-out);
	}

	.sung .word {
		transition: none;
	}

	.credit {
		display: flex;
		width: 100%;
		flex: none;
		flex-direction: column;
		align-items: flex-start;
		padding: 7px var(--side) 0;
		font-size: 12px;
		line-height: 1.618;
		color: var(--quiet);
	}

	.source {
		cursor: pointer;
	}

	.source:hover {
		text-decoration: underline;
	}

	.vacancy {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		text-align: center;
		color: var(--m-muted-foreground);
	}

	.vacancy :global(svg) {
		opacity: 0.35;
	}

	.vacancy p {
		margin: 0;
		padding: 16px;
	}
</style>
