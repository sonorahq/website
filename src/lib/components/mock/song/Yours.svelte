<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { Track } from '$lib/mock/album';
	import { downloads } from '$lib/mock/downloads.svelte';
	import { library } from '$lib/mock/library.svelte';
	import { player } from '$lib/mock/player.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { playlists } from '$lib/mock/screens';
	import { historyOf } from '$lib/mock/song';
	import Icon from '../Icon.svelte';

	/** What the listener has to do with a song: plays, the like, their playlists and the download. */
	let { track }: { track: Track } = $props();

	const past = $derived(historyOf(track));
	/** The day a song liked here was liked on, written as the library writes its dates. */
	const today = new Date().toLocaleDateString('en-US', {
		month: 'short',
		day: 'numeric',
		year: 'numeric'
	});
	const holding = $derived(playlists.filter((list) => library.holds(list.id, track.id)));
</script>

{#snippet fact(icon: string, text: Snippet, caption: string)}
	<div class="fact">
		<span class="icon"><Icon name={icon} size={14} /></span>
		<div class="text">
			<span class="line">{@render text()}</span>
			{#if caption}<span class="caption">{caption}</span>{/if}
		</div>
	</div>
{/snippet}

{#snippet plays()}{past.plays === 1 ? 'Played once' : `Played ${past.plays} times`}{/snippet}
{#snippet liked()}Liked on {past.liked || today}{/snippet}
{#snippet lists()}
	{#each holding as list, at (list.id)}{at ? ', ' : ''}<button
			type="button"
			onclick={() => route.go({ screen: 'playlist', id: list.id })}>{list.name}</button
		>{/each}
{/snippet}
{#snippet kept()}Downloaded{/snippet}

<section>
	<h3>Yours</h3>
	<div class="facts">
		{#if past.plays}{@render fact('play', plays, past.last)}{/if}
		{#if player.likes(track.id)}{@render fact('heart', liked, '')}{/if}
		{#if holding.length}
			{@render fact(
				'list-music',
				lists,
				holding.length === 1 ? 'In your playlist' : 'In your playlists'
			)}
		{/if}
		{#if downloads.state(track.id) === 'done'}{@render fact('download', kept, '')}{/if}
	</div>
</section>

<style>
	h3 {
		margin: 0;
		padding-bottom: 10.5px;
		color: var(--m-muted-foreground);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: normal;
		line-height: 1.618;
	}

	.facts {
		display: flex;
		flex-direction: column;
		gap: 10.5px;
	}

	.fact {
		display: flex;
		gap: 10.5px;
	}

	.icon {
		display: flex;
		flex: none;
		align-items: center;
		height: 22.65px;
		color: var(--m-muted-foreground);
	}

	.text {
		display: flex;
		min-width: 0;
		flex-direction: column;
		line-height: 1.618;
	}

	.line {
		font-weight: 500;
	}

	button {
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	button:hover {
		text-decoration: underline;
	}

	.caption {
		color: var(--m-muted-foreground);
		font-size: 12px;
	}
</style>
