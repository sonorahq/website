<script lang="ts">
	/**
	 * A short code with a slot for each of its characters, parted by a dash between two groups. The
	 * `active` slot is ringed and holds the caret while it is empty.
	 */
	let {
		value = '',
		length = 6,
		group = 3,
		active = -1
	}: { value?: string; length?: number; group?: number; active?: number } = $props();

	const groups = $derived(
		Array.from({ length: Math.ceil(length / group) }, (_, at) =>
			Array.from({ length: Math.min(group, length - at * group) }, (_, step) => at * group + step)
		)
	);
</script>

<div class="slots" aria-label={value.split('').join(' ')}>
	{#each groups as places, at (at)}
		{#if at}<span class="dash"></span>{/if}
		<span class="group">
			{#each places as place (place)}
				<span class="slot" class:active={place === active}>
					{value[place] ?? ''}
					{#if place === active && !value[place]}<span class="caret"></span>{/if}
				</span>
			{/each}
		</span>
	{/each}
</div>

<style>
	.slots {
		display: flex;
		align-items: center;
		gap: 7px;
	}

	.group {
		display: flex;
	}

	.slot {
		position: relative;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 47px;
		height: 47px;
		border: 1px solid var(--m-border);
		border-left: 0;
		background: var(--m-secondary);
		color: var(--m-foreground);
		font-size: 19px;
		font-variant-numeric: tabular-nums;
	}

	.slot:first-child {
		border-left: 1px solid var(--m-border);
		border-radius: var(--m-round) 0 0 var(--m-round);
		corner-shape: var(--m-corner);
	}

	.slot:last-child {
		border-radius: 0 var(--m-round) var(--m-round) 0;
		corner-shape: var(--m-corner);
	}

	/* the ring covers the edge the slot before drew on this one's left */
	.slot.active::after {
		content: '';
		position: absolute;
		inset: -1px -1px -1px -2px;
		border: 2px solid var(--m-muted-foreground);
		border-radius: inherit;
		corner-shape: inherit;
	}

	.slot.active:first-child::after {
		left: -1px;
	}

	.caret {
		width: 1.5px;
		height: 19px;
		background: var(--m-foreground);
	}

	.dash {
		width: 8px;
		height: 2px;
		border-radius: 1px;
		background: var(--m-muted-foreground);
	}
</style>
