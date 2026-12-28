<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { glide, goal } from '$lib/mock/glide';
	import { panels } from '$lib/mock/panels.svelte';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import type { Hit } from '$lib/mock/screens';
	import {
		hitMenu as context,
		openHit as open,
		playHit as play,
		queueHit,
		running,
		search
	} from '$lib/mock/searching.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import { find, kinds } from '$lib/mock/song';
	import Card from '../Card.svelte';
	import Heading from '../Heading.svelte';
	import HitRow from '../HitRow.svelte';
	import Icon from '../Icon.svelte';
	import { smoothstep } from '../page.svelte';
	import PageScroll from '../PageScroll.svelte';
	import Picks from '../Picks.svelte';
	import Plate from '../Plate.svelte';
	import Rail, { cardLayout } from '../Rail.svelte';
	import SearchField from '../SearchField.svelte';

	/** A part of the results in the order they stand, and how many of its hits stand under one another. */
	type Part = { title: string; kind: string; deep: number; hits: Hit[] };
	/** Where the content starts under the field, and the room over it without one and over the player bar. */
	const FIELD = 24 * 2 + 36;
	const INSET = 24;
	/** How far the page scrolls until the field is glass. */
	const SHADED = 30;
	const ROWS = 5;
	/** The cover of the best match. */
	const BEST_ART = 76;
	let screen = $state<HTMLDivElement>();
	let region = $state<HTMLDivElement>();
	let width = $state(0);
	let scrolled = $state(0);
	/** Where the arrow keys stand in the results, and the hit each part was left on. */
	let at = $state<{ part: number; hit: number } | null>(null);
	let left: number[] = [];

	const asked = $derived(search.query.trim().length > 0);
	const hits = $derived(find(search.query));
	const best = $derived(hits[0]);
	const parts = $derived(
		(
			[
				['Best match', '', 1],
				['Songs', 'Song', ROWS],
				['Artists', 'Artist', 1],
				['Albums', 'Album', 1],
				['Playlists', 'Playlist', 1]
			] as const
		)
			.map(([title, kind, deep]): Part => {
				const own = kind ? hits.slice(1).filter((hit) => hit.kind === kind) : hits.slice(0, 1);
				return { title, kind, deep, hits: own };
			})
			.filter((part) => part.hits.length)
	);
	/** The field stands in the title bar instead when the listener keeps it there. */
	const bare = $derived(panels.searches);
	const top = $derived(bare ? INSET : FIELD);
	const shade = $derived(smoothstep(scrolled / SHADED));
	const grid = $derived(cardLayout(width, 'plates'));

	$effect(() => {
		void search.query;
		leave();
		if (region) region.scrollTop = 0;
	});

	$effect(() => {
		search.walk = asked && parts.length ? () => step('ArrowDown') : null;
		return () => (search.walk = null);
	});

	/** The page opens ready to type, unless that would call up a phone's keyboard or pull a page the visitor only scrolls past to the mock. */
	onMount(() => {
		const app = screen?.closest('.app');
		if (!app?.contains(document.activeElement) || !matchMedia('(pointer: fine)').matches) return;
		search.field?.focus({ preventScroll: true });
	});

	function leave() {
		at = null;
		left = [];
	}

	/** Enters a part in the column it was left on, at its foot when coming from below. */
	function enter(part: number, below = false) {
		const { deep, hits } = parts[part];
		const column = Math.floor(Math.min(left[part] ?? 0, hits.length - 1) / deep) * deep;
		stand(part, below ? Math.min(column + deep, hits.length) - 1 : column);
	}

	function stand(part: number, hit: number) {
		left[part] = hit;
		at = { part, hit };
	}

	/**
	 * Takes the arrow keys a step through the results: up and down a column and on to the next part,
	 * left and right by a column. Up from the first part goes back to the field.
	 */
	async function step(way: string) {
		if (!parts.length) return;
		if (!at) {
			if (way !== 'ArrowDown') return;
			enter(0);
		} else {
			const { part, hit } = at;
			const { deep, hits } = parts[part];
			const count = hits.length;
			if (way === 'ArrowDown') {
				if ((hit + 1) % deep !== 0 && hit + 1 < count) stand(part, hit + 1);
				else if (part + 1 < parts.length) enter(part + 1);
			} else if (way === 'ArrowUp') {
				if (hit % deep !== 0) stand(part, hit - 1);
				else if (part > 0) enter(part - 1, true);
				else return back();
			} else if (way === 'ArrowLeft') {
				if (hit >= deep) stand(part, hit - deep);
			} else if ((Math.floor(hit / deep) + 1) * deep < count)
				stand(part, Math.min(hit + deep, count - 1));
		}
		await tick();
		reveal();
	}

	function back() {
		at = null;
		search.field?.focus({ preventScroll: true });
		if (region) glide(region, 'y', 0);
	}

	const cardsOf = (part: Element) => [...part.querySelectorAll<HTMLElement>('.card')];

	/**
	 * Hands the keyboard to the card the arrow keys stand on and scrolls until it shows between the
	 * field and the player bar. The heading comes along when it is the first under that.
	 */
	function reveal() {
		if (!at || !region) return;
		const part = region.querySelectorAll('[data-part]')[at.part];
		const card = part && cardsOf(part)[at.hit];
		if (!card) return;
		card.focus({ preventScroll: true });

		const frame = region.getBoundingClientRect();
		const scale = frame.width / region.offsetWidth || 1;
		const inside = (edge: number) => (edge - frame.top) / scale + region!.scrollTop - top;
		const { deep } = parts[at.part];
		const box = part.getBoundingClientRect();
		const spot = card.getBoundingClientRect();
		const from = inside(at.hit % deep === 0 ? box.top : spot.top);
		const to = inside(deep === 1 ? box.bottom : spot.bottom);
		const foot = parseFloat(getComputedStyle(region).getPropertyValue('--m-bottom')) || 0;
		const now = goal(region, 'y');
		const aim = Math.min(Math.max(now, to + top + INSET + foot - region.clientHeight), from);
		if (aim !== now) glide(region, 'y', aim);

		const shelf = card.closest<HTMLElement>('.scroller');
		if (!shelf) return;
		const lane = shelf.getBoundingClientRect();
		const along = (spot.left - lane.left) / scale + shelf.scrollLeft;
		const wide = spot.width / scale;
		const there = goal(shelf, 'x');
		const side = parseFloat(getComputedStyle(shelf).paddingLeft);
		const slide = Math.min(Math.max(there, along + wide + side - shelf.clientWidth), along - side);
		if (slide !== there) glide(shelf, 'x', slide);
	}

	/** The keys over the results. A walk that starts on a card the Tab key or a press reached goes on from there. */
	function walking(event: KeyboardEvent) {
		if (!asked) return;
		if (event.key.startsWith('Arrow')) {
			const held = [...(region?.querySelectorAll('[data-part]') ?? [])];
			const part = held.findIndex((one) => one.contains(event.target as Node));
			const hit = part < 0 ? -1 : cardsOf(held[part]).indexOf(event.target as HTMLElement);
			if (hit < 0) return;
			event.preventDefault();
			stand(part, hit);
			step(event.key);
		} else if (event.key === 'Escape' && at) {
			event.stopPropagation();
			back();
		} else if (event.key === 'Enter' && event.shiftKey && at) {
			event.preventDefault();
			event.stopPropagation();
			queueHit(parts[at.part].hits[at.hit]);
		}
	}

	const stands = (part: number, hit: number) => at?.part === part && at.hit === hit;
</script>

{#snippet spotlight(hit: Hit, part: number)}
	<Card
		filled
		flat
		art={BEST_ART}
		size={19.3}
		weight={600}
		circle={hit.circle}
		title={hit.title}
		tint={hit.track && running(hit) ? 'var(--m-primary)' : ''}
		meta={[hit.kind, hit.meta].filter(Boolean).join(' · ')}
		cover={hit.cover}
		fallback={hit.fallback}
		chosen={stands(part, 0)}
		playing={running(hit) && player.playing}
		onplay={() => play(hit)}
		onpress={() => open(hit)}
		oncontext={(event) => context(event, hit)}
	/>
{/snippet}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div class="screen" bind:this={screen} onkeydowncapture={walking}>
	{#snippet page()}
		{#if !asked}
			<Heading title="Browse" />
			<div
				class="grid"
				style:grid-template-columns="repeat({grid.columns}, {grid.card}px)"
				style:column-gap="{grid.gap}px"
			>
				{#each width ? kinds : [] as kind (kind.id)}
					<Plate
						name={kind.name}
						width={grid.card}
						onpress={() => route.go({ screen: 'genre', id: kind.id })}
					/>
				{/each}
			</div>
		{:else if best}
			<div class="results">
				{#each parts as { title, kind, hits }, part (title)}
					<section data-part aria-label={title}>
						{#if !kind}
							<Heading {title} />
							{@render spotlight(hits[0], part)}
						{:else if kind === 'Song'}
							<Picks {title} items={hits} key={(hit) => hit.id} rows={ROWS}>
								{#snippet row(hit, place)}
									<HitRow
										{hit}
										chosen={stands(part, place)}
										onopen={() => open(hit)}
										onplay={() => open(hit)}
										oncontext={(event) => context(event, hit)}
									/>
								{/snippet}
							</Picks>
						{:else}
							<Rail
								{title}
								items={hits}
								key={(hit) => hit.id}
								tiles={kind === 'Artist' ? 'faces' : 'covers'}
							>
								{#snippet card(hit, tile)}
									<Card
										flat
										{tile}
										circle={hit.circle}
										centered={hit.circle}
										weight={hit.circle ? 400 : 500}
										title={hit.title}
										meta={hit.meta}
										cover={hit.cover}
										fallback={hit.fallback}
										chosen={at?.part === part && hits[at.hit] === hit}
										playing={running(hit) && player.playing}
										onplay={() => play(hit)}
										onpress={() => open(hit)}
										oncontext={(event) => context(event, hit)}
									/>
								{/snippet}
							</Rail>
						{/if}
					</section>
				{/each}
			</div>
		{/if}
	{/snippet}

	{#if asked && !best}
		<div class="none" class:bare role="status">
			<Icon name="search" size={70} />
			<span>No matches</span>
		</div>
	{:else}
		<PageScroll
			lead={top}
			trail={asked ? 0 : INSET}
			children={page}
			bind:region
			bind:width
			bind:scrolled
		/>
	{/if}

	{#if !bare}
		<div class="bar" style:--shade={asked && !best ? 0 : shade}>
			{#if settings.blur}<span class="frost" aria-hidden="true"></span>{/if}
			<span class="haze" aria-hidden="true"></span>
			<div class="line">
				<SearchField {shade} onenter={() => (at = null)} />
			</div>
		</div>
	{/if}
</div>

<style>
	.screen {
		position: relative;
		display: flex;
		flex: 1;
		min-width: 0;
		min-height: 0;
		height: 100%;
	}

	.grid {
		display: grid;
		flex: none;
		row-gap: 12px;
		margin-top: 10.5px;
	}

	.results,
	section {
		display: flex;
		flex: none;
		flex-direction: column;
		min-width: 0;
	}

	section {
		gap: 10.5px;
		padding-bottom: 32px;
	}

	/* the card the arrow keys stand on wears its own mark */
	.results :global(.card.chosen:focus-visible) {
		outline: none;
	}

	.none {
		display: flex;
		flex: 1;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		padding: 84px 0 var(--m-bottom, 0px);
		color: var(--m-muted-foreground);
	}

	.none.bare {
		padding-top: 0;
	}

	.none > :global(:first-child) {
		opacity: 0.35;
	}

	.none span {
		padding: 16px;
		font-size: 13px;
	}

	/* the field floats over the page, whose colour comes up behind it as things pass under it */
	.bar {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		z-index: 6;
		height: 84px;
		pointer-events: none;
	}

	.frost,
	.haze {
		position: absolute;
		inset: 0;
		opacity: var(--shade);
	}

	.frost {
		backdrop-filter: blur(1px);
		mask-image: linear-gradient(180deg, #000, transparent);
	}

	.haze {
		background: linear-gradient(180deg, var(--m-background) 35%, transparent);
	}

	.line {
		position: relative;
		max-width: 1280px;
		box-sizing: border-box;
		margin: 0 auto;
		padding: 24px 24px 0;
	}
</style>
