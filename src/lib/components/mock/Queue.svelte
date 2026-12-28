<script lang="ts">
	import { onDestroy, tick } from 'svelte';
	import { albums, catalogue, type Track } from '$lib/mock/album';
	import { menu } from '$lib/mock/menu.svelte';
	import { trackMenu } from '$lib/mock/menus';
	import { still } from '$lib/mock/motion';
	import { player } from '$lib/mock/player.svelte';
	import { route, type Stop } from '$lib/mock/route.svelte';
	import { artists, playlists } from '$lib/mock/screens';
	import Card from './Card.svelte';
	import Control from './Control.svelte';
	import Perch from './Perch.svelte';
	import Runout from './Runout.svelte';

	/**
	 * The songs played, playing and up next, the desktop's `QueuePanel`. A click picks a row and a
	 * double click plays it. Rows up next are dragged to a new place, all the picked ones together.
	 */
	let {
		stripped = false,
		foot = 0,
		perch = 12,
		fade = 0
	}: {
		/** Whether the queue stands in the fullscreen player, with no title over it. */
		stripped?: boolean;
		/** How far a translucent player bar reaches over the queue's foot. */
		foot?: number;
		/** How far above the foot the button that returns to the playing song floats. */
		perch?: number;
		/** How far up from the foot the rows fade out. */
		fade?: number;
	} = $props();

	const ROW = 52;
	const PAD = 8;
	/** How many rows the queue may drift from the playing song before the button back to it shows. */
	const REACH = 3;

	type List = 'past' | 'queued' | 'suggested';
	type Entry = { key: string; track: Track; list: List; index: number };

	/** Keys each row by its song, and by how often that came before, since a queue may hold a song twice. */
	const entries = (list: List, ids: string[]): Entry[] => {
		const seen: Record<string, number> = {};
		return ids.flatMap((id, index) => {
			const track = catalogue.get(id);
			seen[id] = (seen[id] ?? 0) + 1;
			const key = `${list}-${list === 'past' ? index : `${id}-${seen[id]}`}`;
			return track ? [{ key, track, list, index }] : [];
		});
	};
	const past = $derived(entries('past', player.past));
	const queued = $derived(entries('queued', player.queued));
	const added = $derived(queued.slice(0, player.added));
	const upcoming = $derived(queued.slice(player.added));
	const suggested = $derived(entries('suggested', player.suggested));

	/** The page of the list the playing song came from, or of what seeded its radio, if it has one. */
	const source = $derived.by((): Stop | null => {
		const { name, kind, seed } = player.from;
		if (kind === 'Radio' && seed && catalogue.get(seed)?.title === name)
			return { screen: 'song', id: seed };
		const album = albums.find((one) => one.title === name)?.id;
		if (album && kind !== 'Artist' && kind !== 'Playlist') return { screen: 'album', id: album };
		const artist = artists.find((one) => one.name === name)?.id;
		if (artist && kind !== 'Album' && kind !== 'Playlist') return { screen: 'artist', id: artist };
		const playlist = playlists.find((one) => one.name === name)?.id;
		return playlist && kind !== 'Album' && kind !== 'Artist'
			? { screen: 'playlist', id: playlist }
			: null;
	});

	let panel = $state<HTMLElement | null>(null);
	let list = $state<HTMLElement | null>(null);
	let offset = $state(0);
	let height = $state(0);
	let tall = $state(0);

	/** Where the queue rests, with the song before the playing one the last row over its heading. */
	const home = $derived(Math.min(ROW * past.length, Math.max(tall - height, 0)));
	const strayed = $derived(
		height > 0 && Math.abs(offset - home) >= Math.min(ROW * REACH, height / 2)
	);

	$effect(() => {
		void player.id;
		const goal = ROW * past.length;
		tick().then(() => {
			if (!list) return;
			list.scrollTop = goal;
			measure();
		});
	});

	function measure() {
		if (!list) return;
		offset = list.scrollTop;
		tall = list.scrollHeight;
	}

	/** The rows picked by a click, all from the history or all from what comes after the playing song. */
	let picked = $state<string[]>([]);
	/** The row a Shift click picks from. */
	let anchor: string | null = null;

	function drop() {
		picked = [];
		anchor = null;
	}

	function pick(entry: Entry, event: MouseEvent) {
		const order = (entry.list === 'past' ? past : [...queued, ...suggested]).map((one) => one.key);
		const kept = picked.filter((key) => order.includes(key));
		const from = anchor === null ? -1 : order.indexOf(anchor);
		if (event.shiftKey && from >= 0) {
			const to = order.indexOf(entry.key);
			picked = order.slice(Math.min(from, to), Math.max(from, to) + 1);
			return;
		}
		if (event.ctrlKey || event.metaKey) {
			picked = kept.includes(entry.key)
				? kept.filter((key) => key !== entry.key)
				: [...kept, entry.key];
			anchor = picked.includes(entry.key) ? entry.key : (picked[0] ?? null);
			return;
		}
		picked = [entry.key];
		anchor = entry.key;
	}

	function start(entry: Entry) {
		drop();
		if (entry.list === 'past') player.revisit(entry.index);
		else player.select(entry.track.id);
	}

	/** One click picks a row and the second plays it, while a key plays it at once. */
	function press(entry: Entry, event: Event) {
		if (!(event instanceof MouseEvent) || event.detail === 0) return start(entry);
		const picking = event.detail < 2 || event.shiftKey || event.ctrlKey || event.metaKey;
		if (picking) pick(entry, event);
		else start(entry);
	}

	/** A press off the rows lets go of the picked ones, unless it lands in the menu they opened. */
	function release(event: PointerEvent) {
		if (event.button !== 0 || !picked.length || menu.owner) return;
		const target = event.target as Element | null;
		if (panel && target && panel.contains(target) && target.closest('.slot')) return;
		drop();
	}

	$effect(() => {
		const app = panel?.closest<HTMLElement>('.app');
		if (!app) return;
		app.addEventListener('pointerdown', release);
		return () => app.removeEventListener('pointerdown', release);
	});

	/** The rows up next on the move, by their place in the queue, and the gap they would land in. */
	let dragging = $state<number[]>([]);
	let gap = $state<number | null>(null);

	function lift(event: DragEvent, entry: Entry) {
		const together = picked.includes(entry.key)
			? queued.filter((one) => picked.includes(one.key)).map((one) => one.index)
			: [];
		dragging = together.length > 1 ? together : [entry.index];
		event.dataTransfer?.setData('text/plain', entry.track.title);
		if (event.dataTransfer) event.dataTransfer.effectAllowed = 'move';
	}

	/** Whether the rows on the move would only land where they already stand. */
	function idle(next: number) {
		const [first] = dragging;
		const run = dragging.every((at, step) => at === first + step);
		return run && next >= first && next <= first + dragging.length;
	}

	function over(event: DragEvent, index: number) {
		if (!dragging.length) return;
		event.preventDefault();
		event.stopPropagation();
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const next = event.clientY < box.top + box.height / 2 ? index : index + 1;
		gap = idle(next) ? null : next;
	}

	function land(event: DragEvent) {
		if (!dragging.length) return;
		event.preventDefault();
		if (gap !== null) player.move(dragging, gap);
		gap = null;
		dragging = [];
	}

	/** Takes a single song dropped past the panel out of the queue. */
	function end(event: DragEvent) {
		const box = panel?.getBoundingClientRect();
		const outside =
			box &&
			(event.clientX < box.left ||
				event.clientX > box.right ||
				event.clientY < box.top ||
				event.clientY > box.bottom);
		if (outside && dragging.length === 1 && event.dataTransfer?.dropEffect === 'none')
			player.drop('queued', dragging[0]);
		gap = null;
		dragging = [];
	}

	const mask = $derived(
		`linear-gradient(to bottom, transparent 0, #000 ${offset > 0.5 ? PAD * 2 : 0}px, #000 calc(100% - ${fade}px), transparent 100%)`
	);

	onDestroy(drop);
</script>

{#snippet label(name: string)}
	<span class="label" role="heading" aria-level="3"><span class="eyebrow">{name}</span></span>
{/snippet}

{#snippet card(entry: Entry)}
	<Card
		title={entry.track.title}
		meta={entry.track.artist}
		cover={entry.track.cover}
		tint={entry.list === 'past' ? 'var(--m-muted-foreground)' : ''}
		chosen={picked.includes(entry.key)}
		collapsed
		onplay={() => start(entry)}
		onpress={(event) => press(entry, event)}
		oncontext={(event: MouseEvent) =>
			menu.at(event, `track-${entry.track.id}`, () => trackMenu(entry.track))}
	>
		{#snippet action()}
			<span class="shove">
				<Control
					icon="x"
					title="Remove from queue"
					small
					tint="muted"
					onclick={(event: MouseEvent) => {
						event.stopPropagation();
						player.drop(entry.list, entry.index);
					}}
				/>
			</span>
		{/snippet}
	</Card>
{/snippet}

{#snippet rows(list: Entry[])}
	{#each list as entry (entry.key)}
		<div class="slot" role="listitem">{@render card(entry)}</div>
	{/each}
{/snippet}

{#snippet next(list: Entry[])}
	{#each list as entry (entry.key)}
		<div
			class="slot"
			role="listitem"
			draggable="true"
			class:lifted={dragging.includes(entry.index)}
			ondragstart={(event) => lift(event, entry)}
			ondragover={(event) => over(event, entry.index)}
			ondragend={end}
		>
			{@render card(entry)}
			{#if gap === entry.index}
				<span class="marker above"></span>
			{:else if gap === queued.length && entry.index + 1 === queued.length}
				<span class="marker below"></span>
			{/if}
		</div>
	{/each}
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="queue"
	bind:this={panel}
	onkeydown={(event) => {
		if (event.key !== 'Escape' || !picked.length || menu.open) return;
		event.stopPropagation();
		drop();
	}}
>
	<header class="head" class:stripped>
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
				small
				tint="muted"
				disabled={!player.reordered}
				onclick={() => player.resetQueue()}
			/>
			<Control
				label="Clear"
				small
				tint="muted"
				disabled={queued.length === 0}
				onclick={() => player.clearQueue()}
			/>
		</div>
	</header>

	<div
		class="list"
		role="list"
		bind:this={list}
		bind:clientHeight={height}
		onscroll={measure}
		ondragover={(event) => {
			if (!dragging.length) return;
			event.preventDefault();
			gap = null;
		}}
		ondrop={land}
		style:mask-image={mask}
	>
		{#if past.length}
			{@render label('History')}
			{@render rows(past)}
		{/if}

		<span class="label" role="heading" aria-level="3">
			<span class="eyebrow">Now playing</span>
			{#if player.from}
				<span class="bullet">·</span>
				<span class="eyebrow">From</span>
				<button type="button" class="source" onclick={() => source && route.go(source)}>
					<Runout
						text={player.from.kind === 'Radio' ? `${player.from.name} radio` : player.from.name}
					/>
				</button>
			{/if}
		</span>
		<div class="slot" role="listitem">
			<Card
				title={player.track.title}
				meta={player.track.artist}
				cover={player.track.cover}
				tint="var(--m-primary)"
				marquee
				playing={player.playing}
				onplay={() => player.toggle()}
				oncontext={(event: MouseEvent) =>
					menu.at(event, `track-${player.id}`, () => trackMenu(player.track))}
			/>
		</div>

		{#if added.length}
			{@render label('Next in queue')}
			{@render next(added)}
		{/if}
		{#if upcoming.length}
			{@render label('Up next')}
			{@render next(upcoming)}
		{/if}
		{#if suggested.length}
			{@render label('Similar tracks')}
			{@render rows(suggested)}
		{/if}
		<span class="tail" style:margin-bottom="{foot}px"></span>
	</div>

	{#if strayed && !stripped}
		<Perch
			title="Back to now playing"
			bottom={perch}
			onclick={() => list?.scrollTo({ top: home, behavior: still() ? 'auto' : 'smooth' })}
		/>
	{/if}
</div>

<style>
	.queue {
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

	.head.stripped {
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

	.bullet {
		flex: none;
		font-size: 12px;
		line-height: 1.25;
		color: var(--m-muted-foreground);
	}

	.source {
		min-width: 0;
		flex-shrink: 1;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: 12px;
		font-weight: 600;
		line-height: 1.25;
		color: var(--m-muted-foreground);
		cursor: pointer;
		transition: color var(--m-dim) var(--m-ease-out-quad);
	}

	.source:hover {
		color: var(--m-foreground);
		text-decoration: underline;
		transition-duration: 0s;
	}

	.tail {
		flex: none;
		height: 52px;
	}
</style>
