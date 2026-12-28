<script lang="ts">
	import { ABOUT_FALLBACK } from '$lib/mock/screens';
	import Cover from './Cover.svelte';

	/** The artist's portrait beside the start of their biography, which a press opens in full. */
	let {
		name = '',
		cover = '',
		biography = '',
		onpress = undefined
	}: { name?: string; cover?: string; biography?: string; onpress?: () => void } = $props();
</script>

<button type="button" class="about" onclick={onpress}>
	<Cover src={cover} size={112} circle fallback="user-round" />
	<span class="text">
		<span class="name">{name}</span>
		<span class="blurb">{biography || ABOUT_FALLBACK}</span>
	</span>
</button>

<style>
	.about {
		display: flex;
		min-width: 0;
		align-items: flex-start;
		gap: 17.5px;
		padding: 0;
		border: 0;
		background: none;
		color: var(--m-foreground);
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	.text {
		display: flex;
		max-width: 560px;
		min-width: 0;
		flex-direction: column;
		gap: 3.5px;
	}

	.name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 19px;
		font-weight: 600;
	}

	.blurb {
		display: -webkit-box;
		min-width: 0;
		overflow: hidden;
		-webkit-line-clamp: 5;
		line-clamp: 5;
		-webkit-box-orient: vertical;
		line-height: 1.618;
		color: var(--m-muted-foreground);
	}
</style>
