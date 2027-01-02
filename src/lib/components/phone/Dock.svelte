<script lang="ts">
	import { player } from '$lib/mock/player.svelte';
	import Icon from '../mock/Icon.svelte';

	/** The floating bar at the foot of a phone: the playing song over the four tabs. */
	let { tab }: { tab: 'house' | 'layout-grid' | 'library-big' | 'search' } = $props();

	const tabs = ['house', 'layout-grid', 'library-big', 'search'] as const;
	const track = $derived(player.track);
	const liked = $derived(player.likes(track.id));
</script>

<div class="dock">
	<div class="now">
		<img src={track.cover} width="38" height="38" alt="" />
		<div class="names">
			<b>{track.title}</b>
			<span>{track.artist}</span>
		</div>
		<button
			type="button"
			aria-label={liked ? 'Remove from favorites' : 'Add to favorites'}
			onclick={() => player.toggleLike(track.id)}
		>
			<Icon name={liked ? 'heart-filled' : 'heart'} size={22} />
		</button>
		<button
			type="button"
			aria-label={player.playing ? 'Pause' : 'Play'}
			onclick={() => player.toggle()}
		>
			<Icon name={player.playing ? 'pause-filled' : 'play-filled'} size={22} />
		</button>
	</div>
	<div class="tabs" aria-hidden="true">
		{#each tabs as name (name)}
			<span class:on={name === tab}><Icon {name} size={23} /></span>
		{/each}
	</div>
</div>

<style>
	.dock {
		position: absolute;
		left: 14px;
		right: 14px;
		bottom: 14px;
		z-index: 3;
		padding: 14px;
		border-radius: 36px;
		background: color-mix(in srgb, var(--m-popover) 78%, transparent);
		box-shadow:
			inset 0 0 0 1px rgb(255 255 255 / 0.07),
			0 14px 40px rgb(0 0 0 / 0.45);
		backdrop-filter: blur(26px) saturate(1.4);
	}

	.now {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 5px 8px 5px 12px;
		border-radius: 24px;
		background: rgb(0 0 0 / 0.24);
	}

	img {
		flex: none;
		border-radius: 10px;
		object-fit: cover;
	}

	.names {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-width: 0;
		font-size: 13px;
		text-align: left;
		white-space: nowrap;
		mask-image: linear-gradient(to right, #000 84%, transparent);
	}

	.names b {
		font-size: 14px;
		font-weight: 600;
	}

	.names span {
		color: var(--m-muted-foreground);
	}

	button {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 36px;
		height: 36px;
	}

	.tabs {
		display: flex;
		justify-content: space-between;
		padding: 18px 20px 6px;
	}

	.tabs span {
		display: flex;
		opacity: 0.8;
	}

	.tabs .on {
		color: var(--m-primary);
		opacity: 1;
	}
</style>
