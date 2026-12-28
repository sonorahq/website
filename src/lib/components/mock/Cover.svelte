<script lang="ts">
	import { coverRadius } from '$lib/mock/settings.svelte';
	import Icon from './Icon.svelte';

	/**
	 * A cover, avatar or station picture, the desktop's `Artwork`, with a thin line just inside its
	 * edge that keeps a dark picture apart from a dark page. Its corners follow its size.
	 */
	let {
		src = '',
		size = 36,
		radius = '',
		fallback = 'music',
		circle = false,
		accent = false
	}: {
		src?: string;
		size?: number;
		/** A corner radius of the caller's own, as a CSS length. */
		radius?: string;
		fallback?: string;
		circle?: boolean;
		accent?: boolean;
	} = $props();

	const corner = $derived(
		circle ? '50%' : `calc(${radius || `${coverRadius(size)}px`} * var(--m-smooth, 1))`
	);
</script>

{#if src}
	<img {src} width={size} height={size} class:circle style:border-radius={corner} alt="" />
{:else}
	<span
		class="blank"
		class:accent
		class:circle
		style:width="{size}px"
		style:height="{size}px"
		style:border-radius={corner}
	>
		<Icon name={fallback} size={size * 0.46} />
	</span>
{/if}

<style>
	img,
	.blank {
		flex: none;
		corner-shape: var(--m-corner);
		outline: 1px solid var(--m-cover-outline);
		outline-offset: -1px;
	}

	.circle {
		corner-shape: round;
	}

	img {
		object-fit: cover;
	}

	.blank {
		display: flex;
		align-items: center;
		justify-content: center;
		background: color-mix(in srgb, var(--m-muted-foreground) 12%, transparent);
		color: color-mix(in srgb, var(--m-muted-foreground) 50%, transparent);
	}

	.blank.accent {
		color: var(--m-primary);
	}
</style>
