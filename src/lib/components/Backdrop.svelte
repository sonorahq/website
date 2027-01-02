<script lang="ts">
	import { onMount } from 'svelte';
	import { scheme } from '$lib/scheme.svelte';
	import Ambient from './mock/Ambient.svelte';

	let {
		until
	}: {
		/** The id of the last section the field stays lit behind. It thins out as that one scrolls away. */
		until: string;
	} = $props();

	/** Pixels of scroll that move the waves as far as a second of their own motion does. */
	const STIR = 700;
	/** Screen heights of scroll over which the field blurs out into the page colour. */
	const GONE = 1;
	/** Screen heights from the end of the page at which the field starts to come back behind the footer. */
	const BACK = 1;
	/** Screen pixels per drawn pixel. The field is a soft blur, so a coarse grid costs little and looks the same. */
	const COARSE = 6;
	/** Frames a second, plenty for waves this slow. */
	const RATE = 30;

	let scrolled = $state(0);
	let fade = $state(0);
	/** How much of the field shows again at the end of the page, from 0 to 1. */
	let rise = $state(0);

	onMount(() => {
		let pending = 0;
		const read = () => {
			pending = 0;
			scrolled = scrollY;
			const end = document.getElementById(until)?.getBoundingClientRect().bottom ?? 0;
			fade = Math.min(Math.max((innerHeight - end) / (innerHeight * GONE), 0), 1);
			const left = document.documentElement.scrollHeight - innerHeight - scrollY;
			rise = Math.min(Math.max(1 - left / (innerHeight * BACK), 0), 1);
		};
		const queue = () => {
			if (!pending) pending = requestAnimationFrame(read);
		};

		read();
		addEventListener('scroll', queue, { passive: true });
		addEventListener('resize', queue);
		return () => {
			cancelAnimationFrame(pending);
			removeEventListener('scroll', queue);
			removeEventListener('resize', queue);
		};
	});

	const smooth = (t: number) => t * t * (3 - 2 * t);
	/** Holds behind the sections up to `until`, thins out past them and returns at the end of the page. */
	const opacity = $derived(Math.max(1 - smooth(fade), smooth(rise)));
</script>

<div class="backdrop" aria-hidden="true" style:opacity>
	<Ambient
		tint={scheme.tint}
		downscale={COARSE}
		fps={RATE}
		drift={scrolled / STIR}
		soften={Math.min(fade, 1 - rise)}
		vivid={1}
		paused={opacity < 0.002}
		upscale
	/>
</div>

<style>
	.backdrop {
		position: fixed;
		inset: 0;
		z-index: -1;
		pointer-events: none;
	}

	/* the field is drawn on a dark stage, so a light scheme flips it to a pale wash of the same hue */
	:global(:root[data-theme='light']) .backdrop > :global(*) {
		filter: invert(1) hue-rotate(180deg);
		opacity: 0.55;
	}
</style>
