<script lang="ts" generics="T extends string">
	import Control from './Control.svelte';

	let {
		options,
		chosen,
		label = '',
		onpick
	}: {
		options: { id: T; label: string }[];
		chosen: T;
		/** What screen readers call the bar. */
		label?: string;
		onpick: (id: T) => void;
	} = $props();
</script>

<!-- the desktop's segmented `TabBar`: small ghost segments in one pill, the chosen one lit -->
<div class="bar" role="tablist" aria-label={label || undefined}>
	{#each options as option (option.id)}
		<span class="segment" role="presentation">
			<Control
				small
				label={option.label}
				title={option.label}
				selected={option.id === chosen}
				onclick={() => {
					if (option.id !== chosen) onpick(option.id);
				}}
			/>
		</span>
	{/each}
</div>

<style>
	.bar {
		display: flex;
		flex: none;
		align-items: center;
		gap: 3.5px;
		max-width: 100%;
		padding: 3.5px;
		box-sizing: border-box;
		border: 1px solid var(--m-border);
		border-radius: var(--m-radius);
		background: var(--m-secondary);
	}

	.segment {
		display: flex;
		flex: none;
	}

	.segment :global(button) {
		border-radius: max(calc(var(--m-radius) - 3.5px), 0px);
	}
</style>
