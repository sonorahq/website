<script lang="ts">
	import { player } from '$lib/mock/player.svelte';
	import { fading, rise } from '$lib/mock/motion';
	import { settings } from '$lib/mock/settings.svelte';
	import Control from './Control.svelte';
	import Scrubber from './Scrubber.svelte';

	/**
	 * The desktop's volume button whose slider rises over it while the pointer is on either.
	 * `frosted` draws both as glass, for a player whose background is a picture.
	 */
	let { frosted = false }: { frosted?: boolean } = $props();

	/** How tall the slider stands, and how far around the button the pointer may stray. */
	const RISE = 132;
	const ZONE = 14;
	const LEAVE = 160;
	/** How far one wheel notch turns the volume. */
	const NOTCH = 0.05;

	let open = $state(false);
	let restore = 0.7;
	let leave = 0;

	const hazy = $derived(frosted && settings.blur);
	const level = $derived(player.volume);
	const icon = $derived(
		level <= 0.0001 ? 'volume-x' : level < 0.25 ? 'volume' : level < 0.5 ? 'volume-1' : 'volume-2'
	);

	function enter() {
		clearTimeout(leave);
		open = true;
	}

	function exit() {
		clearTimeout(leave);
		leave = window.setTimeout(() => (open = false), LEAVE);
	}

	function wheel(event: WheelEvent) {
		event.preventDefault();
		player.setVolume(Math.min(Math.max(level - Math.sign(event.deltaY) * NOTCH, 0), 1));
	}
</script>

<div
	class="sound"
	role="group"
	style:--zone="{ZONE}px"
	onmouseenter={enter}
	onmouseleave={exit}
	onwheel={wheel}
>
	{#if open}
		<div class="riser">
			<!-- a backdrop inside a filtered layer shows nothing, so the frost lies under the panel -->
			{#if hazy}<div class="frost" in:fading></div>{/if}
			<div class="panel" class:hazy role="group" aria-label="Volume" in:rise>
				<div style:height="{RISE}px">
					<Scrubber
						fraction={level}
						label="Volume"
						level
						vertical
						onseek={(to: number) => player.setVolume(to)}
					/>
				</div>
			</div>
		</div>
	{/if}
	<Control
		{icon}
		name={level <= 0.001 ? 'Unmute' : 'Mute'}
		small
		barred
		{frosted}
		swap="snap"
		tint={open ? '' : 'muted'}
		onclick={() => {
			if (level <= 0.001) player.setVolume(restore);
			else {
				restore = level;
				player.setVolume(0);
			}
		}}
	/>
</div>

<style>
	.sound {
		position: relative;
		display: flex;
		padding: var(--zone);
		margin: calc(var(--zone) * -1);
	}

	.riser {
		position: absolute;
		bottom: calc(100% - var(--zone) + 4px);
		left: 50%;
		translate: -50%;
	}

	.frost,
	.panel {
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
	}

	.frost {
		position: absolute;
		inset: 0;
		backdrop-filter: blur(8px);
	}

	.panel {
		position: relative;
		display: flex;
		justify-content: center;
		padding: 7px 3.5px;
		border: 1px solid var(--m-border);
		background: var(--m-popover);
	}

	.panel.hazy {
		background: color-mix(in srgb, var(--m-popover) 20%, transparent);
	}
</style>
