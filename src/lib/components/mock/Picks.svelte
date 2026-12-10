<script lang="ts" generics="T">
	import type { Snippet } from 'svelte';
	import Control from './Control.svelte';

	let {
		title,
		items,
		row,
		key
	}: {
		title: string;
		items: T[];
		/** Draws one listed card. */
		row: Snippet<[T, number]>;
		key: (item: T) => string;
	} = $props();

	/** The desktop's `Picks`: five rows to a column, up to three columns at least this wide each. */
	const ROWS = 5;
	const MAX_COLUMNS = 3;
	const MIN_COLUMN = 280;

	let width = $state(0);
	let page = $state(0);

	const columns = $derived(Math.min(Math.max(Math.floor(width / MIN_COLUMN), 1), MAX_COLUMNS));
	const slots = $derived(columns * ROWS);
	const pages = $derived(Math.max(Math.ceil(items.length / slots), 1));
	const shown = $derived(Math.min(page, pages - 1));
	const lane = (column: number) => {
		const start = shown * slots + column * ROWS;
		return items.slice(start, start + ROWS).map((item, at) => ({ item, place: start + at }));
	};

	$effect(() => {
		void columns;
		page = 0;
	});
</script>

<section class="picks" bind:clientWidth={width}>
	<div class="head">
		<h2>{title}</h2>
		<div class="steps">
			<Control
				icon="chevron-left"
				title="Previous"
				variant="outline"
				small
				disabled={shown === 0}
				onclick={() => (page = Math.max(shown - 1, 0))}
			/>
			<Control
				icon="chevron-right"
				title="Next"
				variant="outline"
				small
				disabled={shown + 1 >= pages}
				onclick={() => (page = Math.min(shown + 1, pages - 1))}
			/>
		</div>
	</div>
	<div class="box">
		{#each { length: columns } as _, column (column)}
			<div class="lane" class:ruled={column > 0}>
				{#each lane(column) as { item, place } (key(item))}
					{@render row(item, place)}
				{/each}
				{#each { length: ROWS - lane(column).length } as _, gap (gap)}
					<div class="vacant"></div>
				{/each}
			</div>
		{/each}
	</div>
</section>

<style>
	.picks {
		display: flex;
		flex: none;
		flex-direction: column;
		width: 100%;
		min-width: 0;
	}

	.head {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 14px;
		padding-bottom: 10.5px;
	}

	h2 {
		min-width: 0;
		margin: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		font-size: 24px;
		font-weight: 600;
		line-height: 1.618;
		letter-spacing: normal;
	}

	.steps {
		display: flex;
		flex: none;
		align-items: center;
		gap: 3.5px;
		height: 39px;
	}

	/* the rows stand framed together, each column parted from the one before it by a rule */
	.box {
		display: flex;
		gap: 7px;
		padding: 7px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-radius);
	}

	.lane {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 3.5px;
	}

	.vacant {
		flex: none;
		height: 52px;
	}

	.lane.ruled {
		padding-left: 7px;
		border-left: 1px solid var(--m-border);
	}
</style>
