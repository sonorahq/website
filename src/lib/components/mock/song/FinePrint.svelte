<script lang="ts">
	/** The foot of a song's page: its genres as chips, and under a line the facts few look for. */
	let {
		chips,
		facts,
		notice = ''
	}: {
		chips: string[];
		facts: { name: string; value: string }[];
		/** Ends the facts, as a copyright line does. */
		notice?: string;
	} = $props();
</script>

<section>
	{#if chips.length}
		<div class="chips">
			{#each chips as chip (chip)}<span>{chip}</span>{/each}
		</div>
	{/if}
	{#if facts.length || notice}
		<hr />
		<div class="facts">
			{#each facts as { name, value } (name)}
				<span class="fact">{name} <span class="value">{value}</span></span>
			{/each}
			{#if notice}<span>{notice}</span>{/if}
		</div>
	{/if}
</section>

<style>
	section {
		display: flex;
		flex: none;
		flex-direction: column;
		gap: 17.5px;
		min-width: 0;
		font-size: 12px;
		line-height: 1.618;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 7px;
	}

	.chips span {
		padding: 2px 8px;
		border-radius: 999px;
		background: var(--m-secondary);
	}

	hr {
		width: 100%;
		height: 1px;
		margin: 0;
		border: 0;
		background: var(--m-border);
	}

	.facts {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 3.5px 17.5px;
		color: var(--m-muted-foreground);
	}

	.fact {
		display: flex;
		align-items: baseline;
		gap: 5.25px;
	}

	.value {
		color: var(--m-foreground);
	}
</style>
