<script lang="ts">
	import { player } from '$lib/mock/player.svelte';
	import Control from './Control.svelte';

	/** The heart of a song. In the player's bar it is `barred`, as its neighbours are. */
	let {
		id,
		small = false,
		barred = false
	}: { id: string; small?: boolean; barred?: boolean } = $props();

	const on = $derived(player.likes(id));
</script>

<!-- the desktop's heart has no fill of its own, and its two glyphs pop one into the other -->
<Control
	icon={on ? 'heart-filled' : 'heart'}
	title={on ? 'Remove from Favorites' : 'Add to Favorites'}
	{small}
	{barred}
	bare
	tint={on ? 'primary' : 'muted'}
	onclick={(event: MouseEvent) => {
		event.stopPropagation();
		player.toggleLike(id);
	}}
/>
