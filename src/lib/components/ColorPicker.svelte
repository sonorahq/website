<script lang="ts">
	import { onMount } from 'svelte';
	import { normal } from '$lib/color';

	/**
	 * A colour picker with an alpha slider, the `<hex-alpha-color-picker>` element of
	 * vanilla-colorful. The element is loaded in the browser only, since it defines itself on
	 * `customElements`.
	 */
	let {
		value,
		onchange
	}: {
		/** The colour shown, as theme file hex. */
		value: string;
		/** Called with every colour the visitor picks, as theme file hex. */
		onchange: (value: string) => void;
	} = $props();

	let element = $state<HTMLElement & { color: string }>();
	let ready = $state(false);

	onMount(() => {
		import('vanilla-colorful/hex-alpha-color-picker.js').then(() => (ready = true));
	});

	$effect(() => {
		const picker = element;
		if (!picker || !ready) return;
		const picked = (event: Event) =>
			onchange(normal((event as CustomEvent<{ value: string }>).detail.value));
		picker.addEventListener('color-changed', picked);
		return () => picker.removeEventListener('color-changed', picked);
	});

	$effect(() => {
		if (element && ready && normal(element.color ?? '') !== value) element.color = value;
	});
</script>

<hex-alpha-color-picker bind:this={element} class="picker"></hex-alpha-color-picker>

<style>
	.picker {
		width: 100%;
		height: 190px;
	}

	.picker::part(saturation) {
		border-radius: 8px 8px 0 0;
	}

	.picker::part(hue),
	.picker::part(alpha) {
		flex-basis: 14px;
		margin-top: 10px;
		border-radius: 7px;
	}

	.picker::part(hue-pointer),
	.picker::part(alpha-pointer),
	.picker::part(saturation-pointer) {
		width: 16px;
		height: 16px;
	}
</style>
