<script lang="ts">
	import { clock, records, runtime, shelf, type Track } from '$lib/mock/album';
	import { player } from '$lib/mock/player.svelte';
	import { artists } from '$lib/mock/screens';
	import Icon from '../mock/Icon.svelte';
	import Dock from './Dock.svelte';

	/** The page of the playing song's album or artist on a phone. A tap on a row plays it. */
	let { of, kind }: { of: 'album' | 'artist'; kind: 'ios' | 'android' } = $props();

	const album = $derived(shelf.get(player.track.album));
	const artist = $derived(artists.find((entry) => entry.name === player.track.artist));
	const plays = (track: Track) => Number(track.plays.replaceAll(',', ''));
	const listed = $derived(
		of === 'album'
			? (records.get(player.track.album) ?? [])
			: [...records.values()]
					.flat()
					.filter((track) => track.artist === player.track.artist)
					.sort((a, b) => plays(b) - plays(a))
	);
	/** The rows above the dock, with the playing song always among an artist's. */
	const rows = $derived.by(() => {
		const top = listed.slice(0, 7);
		if (of === 'album' || top.some((track) => track.id === player.id)) return top;
		return [...top.slice(0, 2), player.track, ...top.slice(2, 6)];
	});
	const picture = $derived(of === 'artist' ? artist?.image || album?.cover : album?.cover);
	const length = $derived(listed.reduce((sum, track) => sum + track.length, 0));
	const back = $derived(kind === 'ios' ? 'chevron-left' : 'arrow-left');
</script>

<div class="view {kind} {of}">
	{#key picture}
		<div class="wash" style:background-image="url('{picture}')"></div>
	{/key}

	<div class="top" aria-hidden="true">
		<span><Icon name={back} size={21} /></span>
		<span class="more"><Icon name="ellipsis" size={21} /></span>
	</div>

	<img class="cover" src={picture} alt="" />
	<h3>{of === 'album' ? album?.title : player.track.artist}</h3>
	{#if of === 'album'}
		<p class="by">{album?.artist}</p>
		<p class="meta">
			{album?.release} · {album?.released} · {listed.length}
			{listed.length === 1 ? 'song' : 'songs'} · {runtime(length)}
		</p>
	{/if}

	<div class="actions">
		<button type="button" aria-label="Shuffle" onclick={() => player.toggleShuffle()}>
			<Icon name="shuffle" size={19} />
		</button>
		<button type="button" class="play" onclick={() => player.toggle()}>
			<Icon name={player.playing ? 'pause-filled' : 'play-filled'} size={18} />
			{player.playing ? 'Pause' : 'Play'}
		</button>
		<span><Icon name="heart-filled" size={19} /></span>
	</div>

	{#if of === 'artist'}<h4>Popular</h4>{/if}
	<ul>
		{#each rows as track, index (track.id)}
			{@const on = track.id === player.id}
			<li>
				<button type="button" class:on onclick={() => player.select(track.id)}>
					{#if of === 'artist'}
						<img src={track.cover} width="48" height="48" alt="" />
					{:else if on}
						<span class="place"><Icon name="audio-lines" size={17} /></span>
					{:else}
						<span class="place">{index + 1}</span>
					{/if}
					<span class="title">{track.title}</span>
					<span class="length">{clock(track.length)}</span>
				</button>
			</li>
		{/each}
	</ul>

	<Dock tab="library-big" />
</div>

<style>
	.view {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-top: 80px;
		text-align: center;
	}

	.view > :global(*) {
		flex: none;
	}

	.android {
		padding-top: 62px;
	}

	.wash {
		position: absolute;
		top: -60px;
		left: -60px;
		right: -60px;
		z-index: -1;
		height: 560px;
		background-size: cover;
		background-position: center;
		opacity: 0.62;
		filter: blur(52px) saturate(1.5) brightness(0.72);
		mask-image: linear-gradient(#000 35%, transparent 88%);
		animation: wash 0.8s ease;
	}

	@keyframes wash {
		from {
			opacity: 0;
		}
	}

	.top {
		position: absolute;
		top: 66px;
		left: 16px;
		right: 16px;
		display: flex;
		justify-content: space-between;
	}

	.top span {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 40px;
		height: 40px;
	}

	.ios .top span {
		border-radius: 50%;
		background: rgb(255 255 255 / 0.1);
		box-shadow: inset 0 0 0 1px rgb(255 255 255 / 0.1);
	}

	.android .top {
		top: 58px;
	}

	.android .more {
		rotate: 90deg;
	}

	.cover {
		width: 230px;
		height: 230px;
		border-radius: 30px;
		object-fit: cover;
		box-shadow: 0 16px 50px rgb(0 0 0 / 0.4);
	}

	.artist .cover {
		width: 172px;
		height: 172px;
		border-radius: 50%;
	}

	h3 {
		max-width: 340px;
		margin-top: 20px;
		overflow: hidden;
		font-size: 22px;
		font-weight: 650;
		line-height: 1.25;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.artist h3 {
		font-size: 27px;
	}

	.by {
		margin-top: 3px;
	}

	.meta {
		margin-top: 5px;
		font-size: 13px;
		color: var(--m-muted-foreground);
	}

	.actions {
		display: flex;
		align-items: center;
		gap: 12px;
		margin: 16px 0 18px;
	}

	.actions > * {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 44px;
		height: 44px;
		border-radius: 22px;
		background: rgb(255 255 255 / 0.11);
	}

	.actions .play {
		gap: 9px;
		width: 136px;
		background: var(--m-primary);
		color: var(--m-primary-foreground);
		font-weight: 600;
	}

	h4 {
		align-self: flex-start;
		margin: 4px 20px 6px;
		font-size: 19px;
		font-weight: 600;
		letter-spacing: -0.01em;
	}

	ul {
		align-self: stretch;
		margin: 0;
		padding: 0 18px;
		list-style: none;
	}

	.album li + li {
		border-top: 1px solid rgb(255 255 255 / 0.05);
	}

	li button {
		display: flex;
		align-items: center;
		gap: 14px;
		width: 100%;
		height: 51px;
		padding: 0;
		text-align: left;
	}

	.artist li button {
		height: 62px;
	}

	li img {
		flex: none;
		border-radius: 13px;
		object-fit: cover;
	}

	.place {
		display: flex;
		flex: none;
		width: 18px;
		color: var(--m-muted-foreground);
	}

	.title {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		white-space: nowrap;
		mask-image: linear-gradient(to right, #000 90%, transparent);
	}

	.length {
		font-size: 14px;
		font-variant-numeric: tabular-nums;
		color: var(--m-muted-foreground);
	}

	.on .title,
	.on .place {
		color: var(--m-primary);
	}
</style>
