<script lang="ts">
	import { player } from '$lib/mock/player.svelte';
	import { engaged, playShuffled } from '$lib/mock/screens';
	import Control from './Control.svelte';

	/** The two buttons every playable hero starts with: Play, which pauses while its list plays, and Shuffle. */
	let {
		ids,
		name,
		kind
	}: {
		/** The songs of the page in the order it lists them. */
		ids: string[];
		/** What the queue says the songs play from. */
		name: string;
		kind: string;
	} = $props();

	const current = $derived(engaged(name, kind));
	const holding = $derived(current && player.playing);
</script>

<Control
	variant="filled"
	icon={holding ? 'pause-filled' : 'play-filled'}
	label={holding ? 'Pause' : 'Play'}
	reserve={['Play', 'Pause']}
	disabled={!ids.length}
	onclick={() => (current ? player.toggle() : player.play(ids, name, kind))}
/>
<Control
	variant="secondary"
	icon="shuffle"
	title="Shuffle"
	disabled={!ids.length}
	onclick={() => playShuffled(ids, name, kind)}
/>
