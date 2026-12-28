<script lang="ts">
	import type { Snippet } from 'svelte';
	import { clock, shelf } from '$lib/mock/album';
	import type { Hit } from '$lib/mock/screens';
	import { player } from '$lib/mock/player.svelte';
	import Card from './Card.svelte';

	/**
	 * A search hit as a listed card. A `compact` one stands in the panel under the search field and
	 * names its kind before what it is by.
	 */
	let {
		hit,
		compact = false,
		chosen = false,
		onopen,
		onplay = undefined,
		oncontext = undefined,
		action = undefined
	}: {
		hit: Hit;
		compact?: boolean;
		/** Marks the row the keyboard stands on. */
		chosen?: boolean;
		onopen: () => void;
		/** Plays the hit from its cover. */
		onplay?: () => void;
		oncontext?: (event: MouseEvent) => void;
		/** A control at the end of the row that comes with the pointer. */
		action?: Snippet;
	} = $props();

	const current = $derived(!!hit.track && player.id === hit.track.id);
	const meta = $derived(
		compact
			? [hit.kind, hit.meta, hit.track && shelf.get(hit.track.album)?.title]
					.filter(Boolean)
					.join(' · ')
			: hit.meta
	);
</script>

<Card
	circle={hit.circle}
	tint={current ? 'var(--m-primary)' : ''}
	title={hit.title}
	{meta}
	cover={hit.cover}
	fallback={hit.fallback}
	trailing={hit.track && !compact ? clock(hit.track.length) : ''}
	playing={current && player.playing}
	{chosen}
	collapsed={!!action}
	{onplay}
	onpress={onopen}
	{oncontext}
	{action}
/>
