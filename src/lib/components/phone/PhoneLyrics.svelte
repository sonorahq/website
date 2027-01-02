<script lang="ts">
	import { player } from '$lib/mock/player.svelte';
	import { sight, spot } from '$lib/mock/sight.svelte';
	import { site } from '$lib/tint.svelte';
	import Ambient from '../mock/Ambient.svelte';
	import Icon from '../mock/Icon.svelte';
	import Lyrics from '../mock/Lyrics.svelte';

	/** The full-screen player of the phone apps on its lyrics, over the same shader as the desktop's. */
	const track = $derived(player.track);
	const liked = $derived(player.likes(track.id));

	let root = $state<HTMLElement | null>(null);
	let near = $state(true);

	$effect(() => (root ? spot(root, (shown) => (near = shown)) : undefined));
</script>

<div class="player" bind:this={root}>
	<Ambient
		tint={site.cover}
		vivid={0.5}
		fps={30}
		moving={player.playing}
		paused={!sight.seen || !near}
	/>
	<span class="grabber"></span>
	<div class="head">
		<img src={track.cover} width="70" height="70" alt="" />
		<div class="names">
			<b>{track.title}</b>
			<span>{track.artist}</span>
		</div>
		<button
			type="button"
			aria-label={liked ? 'Remove from favorites' : 'Add to favorites'}
			onclick={() => player.toggleLike(track.id)}
		>
			<Icon name={liked ? 'heart-filled' : 'heart'} size={23} />
		</button>
		<span class="more"><Icon name="ellipsis" size={23} /></span>
	</div>
	<div class="verses"><Lyrics stripped phone /></div>
</div>

<style>
	.player {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		padding: 0 24px;
	}

	.player > :global(*) {
		flex: none;
	}

	.grabber {
		position: relative;
		width: 58px;
		height: 4px;
		margin: 67px auto 20px;
		border-radius: 2px;
		background: rgb(255 255 255 / 0.4);
	}

	.head {
		position: relative;
		display: flex;
		align-items: center;
		gap: 13px;
		padding: 0 6px;
	}

	img {
		flex: none;
		border-radius: 17px;
		object-fit: cover;
		box-shadow: 0 8px 24px rgb(0 0 0 / 0.35);
	}

	.names {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		color: rgb(255 255 255 / 0.72);
		white-space: nowrap;
		mask-image: linear-gradient(to right, #000 84%, transparent);
	}

	.names b {
		font-size: 17px;
		font-weight: 600;
		letter-spacing: -0.01em;
		color: #fff;
	}

	button,
	.more {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 38px;
		height: 38px;
	}

	.verses {
		position: relative;
		display: flex;
		flex: 1;
		flex-direction: column;
		min-height: 0;
		margin-top: 8px;
	}
</style>
