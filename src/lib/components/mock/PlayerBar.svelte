<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { shelf } from '$lib/mock/album';
	import {
		barCover,
		barHeight,
		barLayout,
		classicSplit,
		CLEAR,
		fitsPage,
		floats,
		glassy,
		PILL,
		PILL_LEAD,
		PILL_PAD,
		pillSpan,
		stacked,
		stripHeight
	} from '$lib/mock/bar';
	import { extent } from '$lib/mock/extent';
	import { menu } from '$lib/mock/menu.svelte';
	import { trackMenu } from '$lib/mock/menus';
	import { Sprung, type Spring } from '$lib/mock/motion';
	import { keyed, panels, type Slot } from '$lib/mock/panels.svelte';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import { artistOf, titlePage } from '$lib/mock/song';
	import Arranged from './Arranged.svelte';
	import Control from './Control.svelte';
	import Cover from './Cover.svelte';
	import Like from './Like.svelte';
	import PanelItem from './PanelItem.svelte';
	import Runout from './Runout.svelte';
	import Scrubber from './Scrubber.svelte';
	import Timeline from './Timeline.svelte';
	import Transport from './Transport.svelte';
	import VolumeRise from './VolumeRise.svelte';

	/**
	 * The desktop's `PlayerBar` in its four layouts, along the window's foot or floating over the
	 * page as a pill whose seek line is slim until the pointer rests on it.
	 */
	let {
		sheet = { left: 0, width: extent().width },
		apart = $bindable(false)
	}: {
		/** Where the page stands between the sidebars, which a floating bar centres itself on. */
		sheet?: { left: number; width: number };
		/** Whether the bar floats on the page clear of both sidebars. */
		apart?: boolean;
	} = $props();

	/** How long the pointer rests on a slim seek line before it opens, in milliseconds, and the spring it opens on. */
	const DWELL = 40;
	const OPENING: Spring = { duration: 0.42, bounce: 0.2 };
	const OPEN_REST = 1e-3;
	/** The spring the pill moves over on, and how close to its place it rests. */
	const SLIDE: Spring = { duration: 0.2, bounce: 0 };
	const SLIDE_REST = 0.002;
	/** How far one notch of the wheel turns the volume. */
	const NOTCH = 0.05;
	/** How wide the volume slider draws in the layouts that never shrink it. */
	const SLIDER = 110;

	const layout = $derived(barLayout());
	const floating = $derived(floats());
	const glass = $derived(glassy());
	/** Whether the window is so narrow that the bar takes two rows, the same in every layout. */
	const two = $derived(stacked());
	const slim = $derived(floating || (layout === 'Minimal' && !two));
	const art = $derived(barCover());

	/** How far the slim seek line has opened, which swings a little past either end. */
	let spread = $state(0);
	let opening = false;
	let dwell = 0;
	const unfold = new Sprung(0);

	/** How far the pill has moved from the page's middle to the window's, and how far it has glided on from where the pointer held it. */
	let shift = $state<number | null>(null);
	const shifting = new Sprung(0);
	let from = $state<[number, number] | null>(null);
	let glided = $state(0);
	const gliding = new Sprung(0);
	let holding = false;
	let frame = 0;

	const page = $derived(settings.playerBarIslandPage ? sheet : { left: 0, width: extent().width });
	const goal = $derived(settings.playerBarIslandPage && fitsPage(page.width) ? 0 : 1);
	const place = $derived(pillSpan(page.left, page.width, shift ?? goal));
	const stand = $derived.by((): [number, number] => {
		if (!from) return place;
		return [from[0] + (place[0] - from[0]) * glided, from[1] + (place[1] - from[1]) * glided];
	});

	const split = $derived(classicSplit(floating ? stand[1] : null));
	/** How wide the volume slider draws, or 0 for a button whose slider rises. */
	const slider = $derived(slim || two ? 0 : layout === 'Classic' ? split.volume : SLIDER);

	$effect(() => {
		apart =
			floating &&
			stand[0] - CLEAR >= sheet.left - 0.5 &&
			stand[0] + stand[1] + CLEAR <= sheet.left + sheet.width + 0.5;
	});

	function step(now: number) {
		frame = 0;
		spread = unfold.follow(opening ? 1 : 0, OPENING, OPEN_REST, now);
		if (shift !== null) shift = shifting.follow(goal, SLIDE, SLIDE_REST, now);
		if (from && !holding) {
			glided = gliding.follow(1, SLIDE, SLIDE_REST, now);
			if (gliding.resting) from = null;
		}
		if (!unfold.resting || !shifting.resting || (from && !holding)) wake();
	}

	function wake() {
		if (!frame && typeof requestAnimationFrame === 'function') frame = requestAnimationFrame(step);
	}

	$effect(() => {
		const next = goal;
		untrack(() => {
			if (floating && shift !== null) return wake();
			shifting.jump(next);
			shift = floating ? next : null;
		});
	});

	$effect(() => {
		if (floating) return;
		untrack(() => {
			shift = null;
			from = null;
		});
	});

	$effect(() => {
		if (slim) return;
		untrack(() => aim(false));
	});

	/** Opens the slim seek line once the pointer has rested on it, and shuts it as the pointer leaves. */
	function aim(over: boolean) {
		clearTimeout(dwell);
		if (over && slim) {
			if (opening) return;
			dwell = window.setTimeout(() => {
				opening = true;
				wake();
			}, DWELL);
			return;
		}
		if (!opening) return;
		opening = false;
		wake();
	}

	/** Holds the pill where it stands while the pointer is on it, so its buttons stay put as a sidebar comes or goes. */
	function hold(on: boolean) {
		if (!floating || holding === on) return;
		if (on) from = [...stand];
		holding = on;
		gliding.jump(0);
		glided = 0;
		if (!on) wake();
	}

	onDestroy(() => {
		clearTimeout(dwell);
		if (frame) cancelAnimationFrame(frame);
	});

	/** The speaker glyph for the volume, crossed out when silent, the desktop's `volume_icon`. */
	const level = $derived(
		player.volume <= 0.0001
			? 'volume-x'
			: player.volume < 0.25
				? 'volume'
				: player.volume < 0.5
					? 'volume-1'
					: 'volume-2'
	);

	let restore = 0.7;

	function mute() {
		if (player.volume <= 0.0001) player.setVolume(restore);
		else {
			restore = player.volume;
			player.setVolume(0);
		}
	}

	function turn(event: WheelEvent) {
		event.preventDefault();
		event.stopPropagation();
		const next = player.volume - Math.sign(event.deltaY) * NOTCH;
		player.setVolume(Math.min(Math.max(next, 0), 1));
	}

	const album = $derived(shelf.get(player.track.album));
	const artist = $derived(artistOf(player.track.artist));

	function openAlbum() {
		if (album) route.go({ screen: 'album', id: album.id });
	}

	const context = (event: MouseEvent) =>
		menu.at(event, `track-${player.id}`, () => trackMenu(player.track));

	/** How solid what stands over the slim line is, which its clocks take the place of. */
	const veiled = $derived(slim ? Math.min(Math.max(1 - spread, 0), 1) : 1);
</script>

{#snippet seek()}
	<Timeline low={layout === 'Compact' && !two} spread={slim ? spread : null} onover={aim} />
{/snippet}

{#snippet cover()}
	<button
		type="button"
		class="art"
		aria-label={album?.title}
		onclick={openAlbum}
		oncontextmenu={context}
	>
		<Cover src={player.track.cover} size={art} />
	</button>
{/snippet}

{#snippet now(centered: boolean)}
	<span class="text" class:centered class:flush={slim}>
		<span class="line">
			<span class="held">
				<button
					type="button"
					class="title"
					onclick={() => route.go(titlePage(player.track))}
					oncontextmenu={context}
				>
					<Runout text={player.track.title} marquee />
				</button>
				<span class="heart"><Like id={player.id} small barred /></span>
			</span>
		</span>
		<button
			type="button"
			class="caption"
			onclick={() => artist && route.go({ screen: 'artist', id: artist.id })}
		>
			<Runout text={player.track.artist} marquee />
		</button>
	</span>
{/snippet}

{#snippet items(slot: Slot)}
	{#if panels.arranging}
		<Arranged {slot} />
	{:else}
		{#each keyed(panels.slots[slot]) as { item, key } (key)}
			<PanelItem {item} {slot} />
		{/each}
	{/if}
{/snippet}

{#snippet side()}
	<div class="tabs">{@render items('player')}</div>

	{#if !slider}
		<VolumeRise />
	{:else}
		<div class="sound" role="group" aria-label="Volume" onwheel={turn}>
			<Control
				icon={level}
				title={player.volume <= 0.0001 ? 'Unmute' : 'Mute'}
				small
				barred
				perch="above"
				swap="snap"
				tint="muted"
				onclick={mute}
			/>
			<div class="volume" style:width="{slider}px">
				<Scrubber
					fraction={player.volume}
					label="Volume"
					level
					onseek={(to: number) => player.setVolume(to)}
				/>
			</div>
		</div>
	{/if}

	<div class="tabs">{@render items('playerEnd')}</div>
{/snippet}

<div class="ground" class:floating style:height="{barHeight()}px">
	<div
		class="bar {two ? 'stacked' : layout.toLowerCase()}"
		class:slim
		class:glass
		class:pill={floating}
		role="toolbar"
		tabindex="-1"
		aria-label="Player bar"
		style:height="{floating ? PILL : stripHeight()}px"
		style:left={floating ? `${stand[0]}px` : undefined}
		style:width={floating ? `${stand[1]}px` : undefined}
		style:padding-left={floating ? `${layout === 'Minimal' ? PILL_PAD : PILL_LEAD}px` : undefined}
		style:padding-right={floating ? `${PILL_PAD}px` : undefined}
		onpointerenter={() => hold(true)}
		onpointerleave={() => hold(false)}
	>
		{#if two}
			<div class="tier">
				<div class="now">
					{@render cover()}
					{@render now(false)}
				</div>
				<Transport />
			</div>
			<div class="tier wide">
				<div class="stretch">{@render seek()}</div>
				{@render side()}
			</div>
		{:else if layout === 'Centered'}
			<div class="wing">
				{@render cover()}
				<Transport />
			</div>
			<div class="middle">
				<div class="over" style:opacity={veiled} class:gone={veiled <= 0}>{@render now(true)}</div>
				{@render seek()}
			</div>
			<div class="wing end">{@render side()}</div>
		{:else if layout === 'Minimal'}
			<Transport />
			<div class="middle">
				<div class="over now" style:opacity={veiled} class:gone={veiled <= 0}>
					{@render cover()}
					{@render now(false)}
				</div>
				{@render seek()}
			</div>
			<div class="right">{@render side()}</div>
		{:else if layout === 'Compact'}
			<div class="now">
				{@render cover()}
				{@render now(false)}
			</div>
			<Transport />
			<div class="stretch">{@render seek()}</div>
			{@render side()}
		{:else}
			<div class="now">
				{@render cover()}
				{@render now(false)}
			</div>
			<div class="center" style:width="{split.middle}px">
				<div class="over" style:opacity={veiled} class:gone={veiled <= 0}>
					<Transport />
				</div>
				{@render seek()}
			</div>
			<div class="right">{@render side()}</div>
		{/if}
	</div>
</div>

<style>
	.ground {
		position: relative;
		flex: none;
	}

	/* only the pill answers the pointer, so the page scrolls around it */
	.ground.floating {
		pointer-events: none;
	}

	.bar {
		position: relative;
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 0 17.5px;
		background: var(--m-sidebar);
	}

	.bar.compact,
	.bar.centered {
		gap: 10.5px;
	}

	.bar.stacked {
		flex-direction: column;
		justify-content: center;
		gap: 7px;
	}

	.tier {
		display: flex;
		width: 100%;
		align-items: center;
		gap: 7px;
	}

	.tier.wide {
		gap: 10.5px;
	}

	.bar.minimal {
		gap: 17.5px;
	}

	.bar.centered:not(.pill) {
		padding-block: 8px;
	}

	/* glass over the page, solid enough that a bright cover passing under it leaves the text readable */
	.bar.glass {
		background: color-mix(in srgb, var(--m-popover) 85%, transparent);
		color: var(--m-popover-foreground);
		backdrop-filter: blur(18px) saturate(1.8);
	}

	/* the edge takes no room, so the content sits where it does on an opaque bar */
	.bar.glass:not(.pill)::before {
		content: '';
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		height: 1px;
		background: var(--m-border);
	}

	.bar.pill {
		position: absolute;
		top: 12px;
		border-radius: calc(999px * var(--m-smooth, 1));
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
		pointer-events: auto;
	}

	.bar.pill:not(.glass) {
		background: var(--m-popover);
		color: var(--m-popover-foreground);
	}

	/* the pill's line lies over its fill, so it takes no room from the content */
	.bar.pill::before {
		content: '';
		position: absolute;
		inset: 0;
		border: 1px solid var(--m-border);
		border-radius: inherit;
		corner-shape: inherit;
		pointer-events: none;
	}

	.now {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: 10.5px;
	}

	.compact .now {
		max-width: 224px;
	}

	.art {
		display: flex;
		flex: none;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	/* the title and artist lines, spaced like a track row's stacked title and artists */
	.text {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		justify-content: center;
		gap: 5.25px;
		line-height: 1.1;
	}

	.text.flush {
		gap: 0;
	}

	/* one line of the title tall, so the heart beside it reaches past it rather than pushing the artist down */
	.line {
		display: flex;
		min-width: 0;
		height: 15.4px;
	}

	.held {
		position: relative;
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 3.5px;
	}

	.heart {
		display: flex;
		flex: none;
	}

	.title,
	.caption {
		display: block;
		min-width: 0;
		max-width: 100%;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		line-height: 1.1;
		color: inherit;
		text-align: left;
		cursor: pointer;
	}

	.title {
		flex: 0 1 auto;
	}

	.caption {
		align-self: flex-start;
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.title:hover,
	.caption:hover {
		text-decoration: underline;
	}

	/* the title keeps the middle to itself, with the heart hung at its end in room both sides leave free */
	.text.centered {
		width: 100%;
		align-items: center;
	}

	.text.centered .line {
		width: 100%;
		justify-content: center;
		padding-inline: 34px;
	}

	.text.centered .heart {
		position: absolute;
		top: 0;
		bottom: 0;
		left: 100%;
		align-items: center;
		margin-left: 4px;
	}

	.text.centered .caption {
		align-self: center;
	}

	.center {
		display: flex;
		flex: none;
		flex-direction: column;
		align-items: center;
		gap: 3.5px;
	}

	/* over the slim line the transport stands in the middle of the room left above it */
	.pill .center {
		height: 100%;
		gap: 0;
		padding-bottom: 8px;
	}

	.pill .center .over {
		display: flex;
		flex: 1;
		align-items: center;
	}

	.gone {
		visibility: hidden;
	}

	.right {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		justify-content: flex-end;
		gap: 7px;
	}

	.minimal .right {
		flex: none;
	}

	.stretch {
		flex: 1;
		min-width: 0;
	}

	.wing {
		display: flex;
		flex: 1;
		min-width: 262px;
		height: 100%;
		align-items: center;
		gap: 10.5px;
	}

	.pill .wing {
		min-width: 232px;
	}

	.wing.end {
		justify-content: flex-end;
		gap: 7px;
	}

	.middle {
		display: flex;
		flex: 1;
		min-width: 0;
		height: 100%;
		flex-direction: column;
		justify-content: center;
	}

	.centered .middle {
		max-width: 560px;
	}

	.slim .middle {
		justify-content: flex-end;
		padding-bottom: 8px;
	}

	.slim .middle .now {
		flex: none;
	}

	.tabs,
	.sound {
		display: flex;
		flex: none;
		align-items: center;
		gap: 3.5px;
	}

	.volume {
		flex: none;
	}
</style>
