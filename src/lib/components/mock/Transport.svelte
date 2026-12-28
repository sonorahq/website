<script lang="ts">
	import { player } from '$lib/mock/player.svelte';
	import Control from './Control.svelte';

	/** The five playback buttons, the desktop's `Transport`. A `big` one has a larger play button. */
	let { big = false, frosted = false }: { big?: boolean; frosted?: boolean } = $props();
</script>

<div class="transport">
	<Control
		icon="shuffle"
		title={player.shuffle ? 'Shuffle on' : 'Shuffle'}
		small
		barred
		swap="blend"
		perch="above"
		{frosted}
		indicator={player.shuffle}
		tint={player.shuffle ? 'primary' : 'muted'}
		onclick={() => player.toggleShuffle()}
	/>
	<Control
		icon="skip-back"
		title="Previous track"
		small
		barred
		perch="above"
		{frosted}
		belt="left"
		onclick={() => player.previous()}
	/>
	<Control
		icon={player.playing ? 'pause' : 'play'}
		title={player.playing ? 'Pause' : 'Resume'}
		small={!big}
		barred
		perch="above"
		{frosted}
		onclick={() => player.toggle()}
	/>
	<Control
		icon="skip-forward"
		title="Next track"
		small
		barred
		perch="above"
		{frosted}
		belt="right"
		onclick={() => player.next()}
	/>
	<Control
		icon={player.repeat === 2 ? 'repeat-one' : 'repeat'}
		title={player.repeat === 0 ? 'Repeat' : player.repeat === 1 ? 'Repeat all' : 'Repeat one'}
		small
		barred
		swap="blend"
		perch="above"
		{frosted}
		indicator={player.repeat !== 0}
		tint={player.repeat === 0 ? 'muted' : 'primary'}
		onclick={() => player.cycleRepeat()}
	/>
</div>

<style>
	.transport {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
	}
</style>
