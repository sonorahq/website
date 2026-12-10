<script lang="ts">
	import { menu } from '$lib/mock/menu.svelte';
	import { trackMenu } from '$lib/mock/menus';
	import { tick } from 'svelte';
	import { catalogue } from '$lib/mock/album';
	import {
		activeInstrumental,
		activeRow,
		easeInOut,
		glowing,
		gapBefore,
		lyricsFor,
		monotone,
		paceLimit,
		progressBetween,
		rising,
		rowsOf,
		stage,
		sungEnd,
		sungLine,
		swelling,
		windows
	} from '$lib/mock/lyrics';
	import { DIM, fading, paced, still } from '$lib/mock/motion';
	import { player } from '$lib/mock/player.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import Card from './Card.svelte';
	import Control from './Control.svelte';
	import Icon from './Icon.svelte';

	let {
		tab,
		stripped = false,
		clearance = 0
	}: {
		tab: string;
		/** Whether the panel stands in the fullscreen player, with no title and larger verses. */
		stripped?: boolean;
		/** How far above the panel's foot its floating button keeps, clear of the controls over it. */
		clearance?: number;
	} = $props();

	/** Where in the view the sung line is pinned, as a share of its height from the top. */
	const PIN = 0.3;
	/** The least room above the first verse and below the last, the desktop's `REST`. */
	const REST = 72;
	const BLUR = 0.13;
	const HAZE = 0.45;
	const VEIL = 0.3;
	const HAZE_LEAST = 0.3;
	const HAZE_STEP = 0.25;
	const VERSE_FADE = 1.25;
	const VERSE_PADDING = 0.15;
	const VERSE_SIDE_PADDING = 0.45;
	const VERSE_GAP = 0.6;
	const ACTIVE_GROWTH = 2;
	const FULLSCREEN_GROWTH = 3;
	const LEADING = 1.25;
	/** The side padding of the sheet, the desktop's `pad * 0.75`. */
	const SHEET_PAD = 6;
	/** How far a row may fall behind the sheet, in verse sizes and as a share of the view. */
	const LAG = 24;
	const LAG_SHARE = 0.28;
	const LAG_TRAIL = 0.9;
	const LAG_LEAST = 0.05;
	const LAG_STALL = 0.064;
	const LAG_STAGGER = 0.35;
	/** How long a sheet the reader scrolled waits before it follows the song again, in milliseconds. */
	const SETTLE = 4000;
	/** How long the sheet may rest unseen before it is put on the sung line rather than scrolled there. */
	const AWAY = 1000;
	const REVEAL = 1.2;
	const LETTER_RISE = 0.07;
	const GLOW_BLUR = 0.14;
	const GLOW_BLUR_LEAST = 4;
	/** The desktop's `Springs::LYRICS_SCROLL` and `Springs::LYRICS_ROW`, by stiffness and damping. */
	const SCROLL = { stiffness: 170, damping: 23 };
	const ROW = { stiffness: 210, damping: 22 };
	/** The largest fullscreen window the lyrics keep their own size in, which a larger one grows them past. */
	const FRAME = Math.min(Math.max(Math.min(1170 / 1152, 730 / 648), 1), 2);
	/** A queue row, a section heading included, and the blank rows after the last song. */
	const LIST_ROW = 52;
	const PAD = 8;

	const text = (ratio: number) => Math.round(settings.fontSize * ratio);
	const verse = $derived(
		stripped
			? (text(1.69) + FULLSCREEN_GROWTH) * settings.fullscreenLyrics * FRAME
			: text(1.38) * settings.panelLyrics
	);
	const big = $derived(verse + ACTIVE_GROWTH);
	const leading = $derived(big * LEADING);

	const song = $derived(lyricsFor(player.id));
	const lines = $derived(song.lines);
	const rows = $derived(rowsOf(lines));
	const pace = $derived(paceLimit(lines));
	const karaoke = $derived(settings.karaoke);
	const at = $derived(player.elapsed);
	const live = $derived(activeRow(rows, lines, at));
	const sung = $derived(sungLine(lines, at));
	const breaking = $derived(activeInstrumental(lines, at));

	let view = $state<HTMLElement | null>(null);
	let sheet = $state<HTMLElement | null>(null);
	let width = $state(0);
	let pinned = $state(true);
	/** How far the translucent player bar reaches over the panel's foot, which the window publishes as `--m-bottom`. */
	let foot = $state(0);
	const spots: (HTMLElement | null)[] = $state([]);
	let credit = $state<HTMLElement | null>(null);

	/** The width a verse wraps at, set at its active size, which a smaller verse keeps its breaks to. */
	const wrap = $derived(Math.max(width - SHEET_PAD * 2 - verse * VERSE_SIDE_PADDING * 2, 0));

	type Spring = { x: number; v: number };

	/** Steps a damped spring toward `goal` by `dt` seconds, in small steps so a long frame stays stable. */
	function spring(state: Spring, goal: number, stiffness: number, damping: number, dt: number) {
		const steps = Math.max(Math.ceil(dt / (1 / 240)), 1);
		const h = dt / steps;
		for (let i = 0; i < steps; i += 1) {
			state.v += (-stiffness * (state.x - goal) - damping * state.v) * h;
			state.x += state.v * h;
		}
	}

	/** How the sheet follows the song between frames. It lives outside Svelte's state, since it changes every frame. */
	const follow = {
		scroll: { x: 0, v: 0 } as Spring,
		goal: 0,
		seen: 0,
		flying: false,
		flew: true,
		aiming: false,
		placing: true,
		followed: null as number | null,
		put: null as { row: number; at: number } | null,
		nudged: 0,
		drifts: new Map<number, Spring>(),
		beat: 0,
		drawn: 0,
		hovered: -1,
		fading: -1,
		since: 0,
		lit: -1
	};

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
		pinned = true;
	}

	$effect(() => {
		void song;
		forget();
	});

	$effect(() => {
		void tab;
		follow.followed = null;
	});

	const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
	const stepped = (blur: number) => HAZE_STEP * Math.round(blur / HAZE_STEP);

	/** The desktop's `pin_verse`: aims the sheet at the row the song is on, unless the reader holds it. */
	function aim(focus: number | null, height: number, reach: number, now: number, away: boolean) {
		const far = follow.followed !== null && focus !== null && Math.abs(follow.followed - focus) > 1;
		if (away && far) {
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
		if (follow.followed !== focus) {
			follow.followed = focus;
			follow.aiming = true;
			return;
		}
		const row = spots[focus];
		if (!row) return;
		const goal = clamp(height * PIN - row.offsetTop, -reach, 0);
		if (!follow.aiming) {
			if (follow.put?.row === focus && Math.abs(goal - follow.put.at) > 0.5) {
				follow.flying = false;
				follow.put = { row: focus, at: goal };
				follow.scroll = { x: goal, v: 0 };
				follow.seen = goal;
			}
			follow.goal = goal;
			return;
		}
		follow.aiming = false;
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

	/** Draws the karaoke fill, rise, glow and swell of the sung verse at `now` in the song. */
	function sweep(row: HTMLElement, index: number, position: number) {
		const line = lines[index];
		const base = [...row.querySelectorAll<HTMLElement>('.base .word')];
		const lit = row.querySelector<HTMLElement>('.lit');
		const copies = [...row.querySelectorAll<HTMLElement>('.lit .word')];
		if (!lit || base.length !== line.words.length) return;
		const spans = windows(line, pace);
		const fade = verse * REVEAL;
		const rise = Math.max(Math.round(verse * LETTER_RISE), 1);
		const glow = Math.max(verse * GLOW_BLUR, GLOW_BLUR_LEAST);
		const moving = !still();

		const bands: { top: number; keys: [number, number][]; end: number }[] = [];
		base.forEach((word, spot) => {
			const top = word.offsetTop;
			let band = bands.find((other) => Math.abs(other.top - top) < 2);
			if (!band) {
				band = { top, keys: [], end: 0 };
				bands.push(band);
			}
			const next = base[spot + 1];
			const from = word.offsetLeft;
			const to =
				next && Math.abs(next.offsetTop - top) < 2 ? next.offsetLeft : from + word.offsetWidth;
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
			const grown = moving ? swelling(start, end, position) : 0;
			const shine = glowing(start, end, position);
			const lifted = `translateY(${(-rise * share).toFixed(2)}px) scale(${(1 + grown).toFixed(4)})`;
			word.style.transform = lifted;
			copies[spot].style.transform = lifted;
			copies[spot].style.textShadow =
				shine > 0.005
					? `0 0 ${glow}px color-mix(in srgb, var(--m-foreground) ${(shine * 100).toFixed(1)}%, transparent)`
					: '';
		});

		const layers: string[] = [];
		const sizes: string[] = [];
		const places: string[] = [];
		for (const band of bands) {
			const front = monotone(band.keys, position);
			const reach = band.end > 0 ? front * ((band.end + fade) / band.end) : 0;
			layers.push(
				reach > 0
					? `linear-gradient(to right, #000 ${Math.max(reach - fade, 0).toFixed(1)}px, transparent ${reach.toFixed(1)}px)`
					: 'linear-gradient(transparent, transparent)'
			);
			sizes.push(`100% ${leading.toFixed(2)}px`);
			places.push(`0 ${band.top}px`);
		}
		lit.style.maskImage = layers.join(', ');
		lit.style.maskSize = sizes.join(', ');
		lit.style.maskPosition = places.join(', ');
	}

	/** Lets the words of a verse that is no longer sung settle back onto their line. */
	function rest(row: HTMLElement | null | undefined) {
		for (const word of row?.querySelectorAll<HTMLElement>('.word') ?? []) {
			word.style.transform = '';
			word.style.textShadow = '';
		}
	}

	function frame(now: number) {
		const root = view;
		const paper = sheet;
		if (!root || !paper) return;
		const dt = Math.min((now - follow.beat) / 1000, LAG_STALL);
		follow.beat = now;
		const away = now - follow.drawn >= AWAY;
		follow.drawn = now;
		if (!stripped && stage.fullscreen) return;

		// the sung line is pinned within the part of the view above a translucent player bar,
		// while the rows go on under it and haze down to the panel's own foot
		const full = root.clientHeight;
		const height = full - foot;
		if (height <= 0) return;
		const position = player.elapsed;
		const lastRow = spots[rows.length - 1];
		const over = Math.max(height * PIN, REST);
		const under = Math.max(height * (1 - PIN) - (lastRow?.offsetHeight ?? 0), REST);
		paper.style.paddingTop = `${Math.round(over)}px`;
		paper.style.paddingBottom = `${Math.round(under + foot)}px`;
		const reach = Math.max(paper.offsetHeight - full, 0);

		const focus = activeRow(rows, lines, position);
		aim(focus, height, reach, now, away);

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
		paper.style.transform = `translateY(${offset.toFixed(2)}px)`;

		const hazing = settings.blurLyrics && pinned;
		const blur = verse * BLUR;
		const sharpen = easeInOut(clamp((now - follow.since) / paced(DIM), 0, 1));
		if (follow.fading >= 0 && sharpen >= 1) follow.fading = -1;
		const most = Math.min(verse * LAG, height * LAG_SHARE);
		const sungAt = sungLine(lines, position);
		const breakAt = activeInstrumental(lines, position);
		const elements = [...spots.slice(0, rows.length), credit];

		elements.forEach((spot, index) => {
			if (!spot) return;
			const top = spot.offsetTop + offset;
			let along = clamp(top / height, 0, 1);
			if (!follow.flew) along = 1 - along;
			let drift = 0;
			const held = follow.drifts.get(index);
			if (held || step !== 0) {
				const state = held ?? { x: 0, v: 0 };
				state.x = clamp(state.x - step * LAG_TRAIL * along, -most, most);
				const frequency = 1 - LAG_STAGGER * along;
				spring(state, 0, ROW.stiffness * frequency * frequency, ROW.damping * frequency, dt);
				if (Math.abs(state.x) < LAG_LEAST && Math.abs(state.v) < LAG_LEAST * 10)
					follow.drifts.delete(index);
				else {
					follow.drifts.set(index, state);
					drift = state.x;
				}
			}
			spot.style.transform = drift ? `translateY(${drift.toFixed(2)}px)` : '';

			const row = rows[index];
			if (!row) return;
			const sharp =
				row.kind === 'verse' ? row.line === sungAt : row.line === breakAt && breakAt !== null;
			let softness = 0;
			if (hazing && !sharp) {
				const place = top + drift;
				const travel = place - height * PIN;
				const span = height * (travel >= 0 ? 1 - PIN : PIN);
				const margin = blur;
				const outside = place + spot.offsetHeight + margin < 0 || place - margin > full;
				softness = outside ? 0 : Math.abs(clamp(travel / Math.max(span, 1), -1, 1)) ** HAZE;
				if (index === follow.hovered) softness = 0;
				else if (index === follow.fading) softness *= sharpen;
			}
			const veil = softness > 0 ? 1 - VEIL * softness : 1;
			const haze = stepped(blur * softness);
			spot.style.opacity = veil < 1 ? veil.toFixed(3) : '';
			spot.style.filter = haze > HAZE_LEAST ? `blur(${haze}px)` : '';

			if (row.kind === 'break') {
				const line = lines[row.line];
				const from = line.start - gapBefore(lines, row.line);
				const progress = progressBetween(from, line.start, position);
				const past = position >= line.start;
				spot.querySelectorAll<HTMLElement>('.note').forEach((note, n) => {
					const share = clamp(progress * 3 - n, 0, 1);
					note.style.color = past
						? 'var(--past)'
						: `color-mix(in srgb, var(--m-primary) ${(share * 100).toFixed(1)}%, var(--ahead))`;
				});
			}
		});

		if (follow.lit !== -1 && follow.lit !== sungAt) {
			rest(spots[rows.findIndex((row) => row.kind === 'verse' && row.line === follow.lit)]);
			follow.lit = -1;
		}
		if (karaoke && sungAt !== null) {
			const index = rows.findIndex((row) => row.kind === 'verse' && row.line === sungAt);
			const row = spots[index];
			if (row) {
				sweep(row, sungAt, position);
				follow.lit = sungAt;
			}
		}
	}

	$effect(() => {
		if (stripped || !panel) return;
		const read = () => {
			const value = parseFloat(getComputedStyle(panel!).getPropertyValue('--m-bottom'));
			foot = Number.isFinite(value) ? value : 0;
		};
		read();
		const watch = new MutationObserver(read);
		const app = panel.closest('.app');
		if (app) watch.observe(app, { attributes: true, attributeFilter: ['style'] });
		return () => watch.disconnect();
	});

	$effect(() => {
		if (tab !== 'lyrics' || !lines.length) return;
		follow.beat = performance.now();
		let handle = requestAnimationFrame(function loop(now) {
			handle = requestAnimationFrame(loop);
			frame(now);
		});
		return () => cancelAnimationFrame(handle);
	});

	/** Lets the reader scroll the sheet away from the song, unless the window holds the wheel for the page. */
	function wheel(event: WheelEvent) {
		if (!view || !sheet || view.style.overflow === 'hidden') return;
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
	}

	function warm(index: number) {
		if (follow.hovered >= 0 && follow.hovered !== index) cool(follow.hovered);
		follow.hovered = index;
		if (follow.fading === index) follow.fading = -1;
	}

	function cool(index: number) {
		if (follow.hovered !== index) return;
		follow.hovered = -1;
		follow.fading = index;
		follow.since = performance.now();
	}

	function seek(to: number) {
		anchor();
		player.seek(Math.max(to, 0) / player.track.length);
	}

	/** Sets the first haze of a row as it comes in, so a new sheet never shows sharp for a frame. */
	function hazed(node: HTMLElement, sharp: boolean) {
		if (sharp || !settings.blurLyrics || still()) return;
		node.style.opacity = `${1 - VEIL}`;
		node.style.filter = `blur(${stepped(verse * BLUR)}px)`;
	}

	/** The entrance a tab switched to in the sidebar makes. The fullscreen player plays its own. */
	function arrive(node: Element) {
		return stripped ? { duration: 0 } : fading(node);
	}

	const look = (ids: string[]) =>
		ids.map((id) => catalogue.get(id)).filter((track) => track !== undefined);

	const past = $derived(look(player.past));
	const upcoming = $derived(look(player.queued));
	const suggested = $derived(look(player.suggested));

	let list = $state<HTMLElement | null>(null);
	let scrolled = $state(false);
	let gap = $state<number | null>(null);
	/** The song up next being dragged, which a release past the panel takes out of the queue. */
	let dragging = $state<number | null>(null);
	let panel = $state<HTMLElement | null>(null);

	/** Scrolls the queue so the song before the playing one is the only history row above the now playing heading. */
	$effect(() => {
		void player.id;
		const count = past.length;
		if (tab !== 'queue') return;
		tick().then(() => {
			if (list) list.scrollTop = LIST_ROW * count;
		});
	});

	function over(event: DragEvent, index: number) {
		if (dragging === null) return;
		event.preventDefault();
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const next = event.clientY < box.top + box.height / 2 ? index : index + 1;
		gap = next === dragging || next === dragging + 1 ? null : next;
	}

	function land(event: DragEvent) {
		if (dragging === null) return;
		event.preventDefault();
		if (gap !== null) player.move(dragging, gap);
		gap = null;
		dragging = null;
	}

	function release(event: DragEvent, index: number) {
		const box = panel?.getBoundingClientRect();
		const outside =
			box &&
			(event.clientX < box.left ||
				event.clientX > box.right ||
				event.clientY < box.top ||
				event.clientY > box.bottom);
		if (outside && event.dataTransfer?.dropEffect === 'none') player.drop('queued', index);
		gap = null;
		dragging = null;
	}

	const edges = $derived(
		`linear-gradient(to bottom, transparent 0, #000 ${scrolled ? PAD * 2 : 0}px, #000 calc(100% - ${stripped ? 48 : 0}px), transparent 100%)`
	);
</script>

{#snippet remove(list: 'past' | 'queued' | 'suggested', index: number)}
	<span class="shove">
		<Control
			icon="x"
			title="Remove from queue"
			small
			tint="muted"
			onclick={(event: MouseEvent) => {
				event.stopPropagation();
				player.drop(list, index);
			}}
		/>
	</span>
{/snippet}

{#snippet label(name: string)}
	<span class="label"><span class="eyebrow">{name}</span></span>
{/snippet}

<aside
	class="aside"
	class:stripped
	bind:this={panel}
	aria-label={tab === 'lyrics' ? 'Lyrics' : 'Queue'}
>
	{#key tab}
		<div class="tab" in:arrive>
			{#if tab === 'queue'}
				<header class="head">
					{#if !stripped}<span class="eyebrow">Queue</span>{/if}
					<div class="tools">
						<Control
							icon="radio"
							title="Autoplay similar tracks"
							small
							tint={player.radio ? 'primary' : 'muted'}
							onclick={() => player.toggleRadio()}
						/>
						<Control
							label="Reset"
							title="Reset"
							small
							tint="muted"
							disabled={!player.reordered}
							onclick={() => player.resetQueue()}
						/>
						<Control
							label="Clear"
							title="Clear"
							small
							tint="muted"
							disabled={upcoming.length === 0}
							onclick={() => player.clearQueue()}
						/>
					</div>
				</header>

				<div
					class="list"
					role="list"
					bind:this={list}
					onscroll={() => (scrolled = (list?.scrollTop ?? 0) > 0.5)}
					ondragover={(event) => dragging !== null && event.preventDefault()}
					ondrop={land}
					style:mask-image={edges}
				>
					{#if past.length}
						{@render label('History')}
						{#each past as track, index (`past-${index}-${track.id}`)}
							<div class="slot" role="listitem">
								<Card
									title={track.title}
									meta={track.artist}
									cover={track.cover}
									tint="var(--m-muted-foreground)"
									onplay={() => player.select(track.id)}
									onpress={() => player.select(track.id)}
									oncontext={(event: MouseEvent) =>
										menu.at(event, `track-${track.id}`, () => trackMenu(track))}
								>
									{#snippet action()}{@render remove('past', index)}{/snippet}
								</Card>
							</div>
						{/each}
					{/if}

					<span class="label">
						<span class="eyebrow">Now playing</span>
						{#if player.from}
							<span class="dot">&middot;</span>
							<span class="eyebrow">From</span>
							<span class="source">{player.from.name}</span>
						{/if}
					</span>
					<div class="slot" role="listitem">
						<Card
							title={player.track.title}
							meta={player.track.artist}
							cover={player.track.cover}
							tint="var(--m-primary)"
							playing={player.playing}
							onplay={() => player.toggle()}
						/>
					</div>

					{#if upcoming.length}
						{@render label('Up next')}
						{#each upcoming as track, index (`next-${index}-${track.id}`)}
							<div
								class="slot"
								role="listitem"
								draggable="true"
								class:lifted={dragging === index}
								ondragstart={(event) => {
									dragging = index;
									event.dataTransfer?.setData('text/plain', track.title);
									if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
								}}
								ondragover={(event) => over(event, index)}
								ondragend={(event) => release(event, index)}
							>
								<Card
									title={track.title}
									meta={track.artist}
									cover={track.cover}
									onplay={() => player.select(track.id)}
									onpress={() => player.select(track.id)}
									oncontext={(event: MouseEvent) =>
										menu.at(event, `track-${track.id}`, () => trackMenu(track))}
								>
									{#snippet action()}{@render remove('queued', index)}{/snippet}
								</Card>
								{#if gap === index}
									<span class="marker above"></span>
								{:else if gap === upcoming.length && index + 1 === upcoming.length}
									<span class="marker below"></span>
								{/if}
							</div>
						{/each}
					{/if}

					{#if suggested.length}
						{@render label('Similar tracks')}
						{#each suggested as track, index (`similar-${index}-${track.id}`)}
							<div class="slot" role="listitem">
								<Card
									title={track.title}
									meta={track.artist}
									cover={track.cover}
									onplay={() => player.select(track.id)}
									onpress={() => player.select(track.id)}
									oncontext={(event: MouseEvent) =>
										menu.at(event, `track-${track.id}`, () => trackMenu(track))}
								>
									{#snippet action()}{@render remove('suggested', index)}{/snippet}
								</Card>
							</div>
						{/each}
					{/if}
					<span class="tail" style:margin-bottom="{foot}px"></span>
				</div>
			{:else}
				{#if !stripped}
					<header class="head"><span class="eyebrow">Lyrics</span></header>
				{/if}

				{#if lines.length}
					<div
						class="verses"
						bind:this={view}
						bind:clientWidth={width}
						onwheel={wheel}
						onscroll={() => view && (view.scrollTop = 0)}
						style:--verse="{verse}px"
						style:--big="{big}px"
						style:--leading="{leading}px"
						style:--fade="{verse * VERSE_FADE}px"
					>
						<div class="sheet" bind:this={sheet} style:gap="{verse * VERSE_GAP}px">
							{#each rows as row, index (`${player.id}-${row.kind}-${row.line}`)}
								{@const line = lines[row.line]}
								{#if row.kind === 'break'}
									<div
										class="spot break"
										role="button"
										tabindex="-1"
										aria-label="Instrumental break"
										bind:this={spots[index]}
										use:hazed={breaking === row.line}
										onclick={() => seek(line.start - gapBefore(lines, row.line))}
										onkeydown={() => {}}
										onpointerenter={() => warm(index)}
										onpointerleave={() => cool(index)}
									>
										<span class="notes">
											{#each [0, 1, 2] as note (note)}
												<span class="note"><Icon name="music-2" size={verse} /></span>
											{/each}
										</span>
									</div>
								{:else}
									{@const lead = row.line === sung}
									{@const worded = karaoke && line.words.length > 0}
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
												style:max-width="{lead ? wrap : (wrap * verse) / big}px"
												style:font-size="{lead ? big : verse}px"
											>
												{#if worded}
													<span class="base"
														>{#each line.words as word, spot (spot)}<span class="word"
																>{word.word.trim()}</span
															>{spot + 1 < line.words.length ? ' ' : ''}{/each}</span
													>
													{#if lead}
														<span class="lit" aria-hidden="true"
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
								<span>Lyrics from {song.source}</span>
								<span>Written by {song.by}</span>
							</div>
						</div>
					</div>
					{#if !pinned}
						<div
							class="perch"
							style:bottom="{stripped ? 56 + clearance : foot ? foot + PAD * 1.5 : 12}px"
							in:fading
						>
							<button
								type="button"
								class="follow"
								aria-label="Follow the song again"
								onclick={anchor}
							>
								<Icon name="undo-2" size={16} />
							</button>
						</div>
					{/if}
				{:else}
					<div class="vacancy">
						<Icon name="mic-off" size={70} />
						<p>No lyrics found, sorry!</p>
					</div>
				{/if}
			{/if}
		</div>
	{/key}
</aside>

<style>
	.aside {
		--quiet: color-mix(in srgb, var(--m-foreground) 56%, transparent);
		--past: color-mix(in srgb, var(--m-foreground) 22.4%, transparent);
		--ahead: color-mix(in srgb, var(--m-foreground) 33.6%, transparent);
		position: relative;
		display: flex;
		flex: none;
		flex-direction: column;
		width: var(--m-right, 254px);
		overflow: hidden;
		background: var(--m-sidebar);
	}

	.aside.stripped {
		flex: 1;
		width: auto;
		min-width: 0;
		min-height: 0;
		height: 100%;
		background: none;
	}

	.tab {
		position: relative;
		display: flex;
		flex: 1;
		min-height: 0;
		flex-direction: column;
	}

	.head {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: 7px;
		height: 32px;
		padding: 0 7px 0 14px;
	}

	.stripped .head {
		justify-content: flex-end;
		padding-right: 40px;
	}

	.eyebrow {
		flex: none;
		font-size: 12px;
		font-weight: 600;
		line-height: 1.25;
		color: var(--m-muted-foreground);
	}

	.tools {
		display: flex;
		align-items: center;
		gap: 3.5px;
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

	.verses {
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

	.content,
	.notes {
		display: flex;
		min-width: 0;
		border-radius: var(--m-radius);
		transition:
			background-color var(--m-dim) var(--m-ease-in-out),
			scale var(--m-quick) var(--m-ease-in-out);
	}

	.content {
		padding: calc(var(--verse) * 0.15) calc(var(--verse) * 0.45);
	}

	.spot:hover .content,
	.spot:hover .notes {
		background: var(--m-table-hover);
		transition-duration: 0s, var(--m-quick);
	}

	.spot:active .content,
	.spot:active .notes {
		scale: 0.955;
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
		transform-origin: 50% 80%;
		transition:
			transform var(--m-base) var(--m-ease-out-expo),
			text-shadow var(--m-control) var(--m-ease-in-out);
	}

	.sung .word {
		transition: none;
	}

	.notes {
		align-items: center;
		gap: 7px;
		padding: calc(var(--verse) * 0.45) calc(var(--verse) * 0.45);
	}

	.note {
		display: flex;
		color: var(--ahead);
	}

	.credit {
		display: flex;
		width: 100%;
		flex: none;
		flex-direction: column;
		padding: 7px calc(var(--verse) * 0.45) 0;
		font-size: 12px;
		line-height: 1.618;
		color: var(--quiet);
	}

	.perch {
		position: absolute;
		left: 0;
		right: 0;
		display: flex;
		justify-content: center;
		pointer-events: none;
	}

	.follow {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 26px;
		height: 26px;
		padding: 0;
		border: 1px solid var(--m-border);
		border-radius: 999px;
		background: var(--m-popover);
		color: var(--m-foreground);
		cursor: pointer;
		pointer-events: auto;
	}

	.follow:hover {
		background: color-mix(in srgb, var(--m-secondary-hover) 100%, var(--m-popover));
	}

	.list {
		display: flex;
		flex: 1;
		min-height: 0;
		flex-direction: column;
		padding: 8px 7px 0;
		overflow-y: auto;
		scrollbar-width: thin;
		scrollbar-color: color-mix(in srgb, var(--m-muted-foreground) 45%, transparent) transparent;
	}

	.slot {
		position: relative;
		flex: none;
		min-width: 0;
	}

	.slot.lifted {
		opacity: 0.5;
	}

	.marker {
		position: absolute;
		right: 7px;
		left: 7px;
		height: 2px;
		border-radius: 999px;
		background: var(--m-primary);
		pointer-events: none;
	}

	.marker.above {
		top: 0;
	}

	.marker.below {
		bottom: 0;
	}

	.shove {
		display: flex;
		margin-right: 3.5px;
	}

	.label {
		display: flex;
		flex: none;
		align-items: flex-end;
		gap: 3.5px;
		height: 52px;
		min-width: 0;
		padding: 0 7px 3.5px;
		overflow: hidden;
	}

	.dot {
		flex: none;
		font-size: 12px;
		line-height: 1.25;
		color: var(--m-muted-foreground);
	}

	.source {
		min-width: 0;
		flex-shrink: 1;
		overflow: hidden;
		font-size: 12px;
		font-weight: 600;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--m-muted-foreground);
		cursor: pointer;
	}

	.source:hover {
		color: var(--m-foreground);
		text-decoration: underline;
	}

	.tail {
		flex: none;
		height: 52px;
	}
</style>
