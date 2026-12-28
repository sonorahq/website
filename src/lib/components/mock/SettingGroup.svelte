<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * A group's body laid out beside its label where the column has the room and under it where
	 * it does not, as the desktop's `Beside`. With no label the body takes the whole width unless
	 * `indent` keeps the label's column empty, so it lines up with the named groups around it.
	 * A `centred` label stands level with the body's first row rather than at its top.
	 */
	let {
		label = '',
		indent = false,
		centred = true,
		roomy = true,
		children
	}: {
		label?: string;
		indent?: boolean;
		centred?: boolean;
		roomy?: boolean;
		children: Snippet;
	} = $props();
</script>

{#if !roomy}
	<div class="stacked">
		{#if label}<h2 class="eyebrow">{label}</h2>{/if}
		{@render children()}
	</div>
{:else if !label && !indent}
	{@render children()}
{:else}
	<div class="beside">
		<div class="side" class:centred>
			{#if label}<h2 class="eyebrow">{label}</h2>{/if}
		</div>
		<div class="body">{@render children()}</div>
	</div>
{/if}

<style>
	.beside {
		display: flex;
		align-items: flex-start;
		gap: 16px;
	}

	/* the label column is two and a bit list rows wide, as the desktop's LABEL_COLUMN */
	.side {
		display: flex;
		width: 124.8px;
		flex: none;
		padding-top: 8px;
	}

	.side.centred {
		min-height: 52px;
		align-items: center;
		padding-top: 0;
	}

	.body {
		flex: 1;
		min-width: 0;
	}

	.stacked .eyebrow {
		margin-bottom: 8px;
	}

	.eyebrow {
		flex: 1;
		min-width: 0;
		margin: 0;
		font-size: 12px;
		font-weight: 600;
		line-height: 1.618;
		color: var(--m-muted-foreground);
	}
</style>
