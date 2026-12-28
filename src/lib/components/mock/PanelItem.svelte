<script lang="ts">
	import { onDestroy } from 'svelte';
	import { slot as opening, spin } from '$lib/mock/chrome-motion';
	import { press } from '$lib/mock/motion';
	import { panels, toolOf, type Slot } from '$lib/mock/panels.svelte';
	import { tip } from '$lib/mock/tip';
	import Control from './Control.svelte';
	import Icon from './Icon.svelte';
	import Sessions from './Sessions.svelte';

	/**
	 * An item the listener can move between the bars, drawn as its slot draws one: a row in the
	 * sidebar and a round button in the title and player bars. A `still` one only shows itself, for
	 * the page that arranges them.
	 */
	let {
		item,
		slot,
		rail = false,
		still = false
	}: {
		item: string;
		slot: Slot;
		/** Leaves the name off a sidebar row, as the folded sidebar does. */
		rail?: boolean;
		still?: boolean;
	} = $props();

	/** The room between two buttons of a bar, which one that comes or goes takes along. */
	const GAP = 3.5;

	const tool = $derived(toolOf(item));
	const stacks = $derived(slot === 'sidebar' || slot === 'library');
	const lit = $derived(!still && panels.lit(item));
	/** The desktop's `bright`: the full ink of a bar's plain actions, where a page and a panel rest muted. */
	const bright = $derived(
		slot === 'playerEnd' || (slot.startsWith('title') && !tool.page && !tool.panel)
	);

	let turn = $state(0);
	const spinner = spin((angle) => (turn = angle));
	onDestroy(() => spinner.destroy());

	function run() {
		if (item === 'refresh') {
			// the mock's pages hold their data already, so the icon settles at once
			spinner.start();
			spinner.stop();
		}
		panels.run(item);
	}
</script>

{#if item === 'separator'}
	<span class="rule" class:level={stacks} role="separator"><span></span></span>
{:else if stacks}
	{#if still}
		<span class="row" class:rail>
			<Icon name={tool.icon} />
			{#if !rail}<span class="label">{tool.label}</span>{/if}
		</span>
	{:else if panels.offers(item)}
		<button
			type="button"
			class="row"
			class:rail
			class:on={lit}
			disabled={panels.disabled(item)}
			aria-label={rail ? tool.label : undefined}
			aria-current={lit && tool.page ? 'page' : undefined}
			use:press
			use:tip={rail ? { text: tool.label, perch: 'trailing' } : undefined}
			onclick={run}
		>
			<Icon name={tool.icon} />
			{#if !rail}<span class="label">{tool.label}</span>{/if}
		</button>
	{/if}
{:else if still}
	<span class="face" class:muted={!bright}><Icon name={tool.icon} /></span>
{:else if panels.offers(item)}
	<span class="slot" transition:opening={{ gap: GAP }}>
		{#if item === 'sessions'}
			<Sessions onmembers={panels.members} />
		{:else}
			<Control
				icon={tool.icon}
				title={tool.label}
				small
				barred
				perch={slot.startsWith('title') ? 'below' : 'above'}
				{turn}
				tint={bright || lit ? '' : 'muted'}
				selected={lit}
				disabled={panels.disabled(item)}
				onclick={run}
			/>
		{/if}
	</span>
{/if}

<style>
	.slot {
		display: flex;
		flex: none;
		justify-content: center;
	}

	/* what a round button of a bar shows, in the room it takes */
	.face {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 26px;
		color: var(--m-foreground);
	}

	.face.muted {
		color: var(--m-muted-foreground);
	}

	/* a ghost button with its label at the start, lit with the accent while its page shows */
	.row {
		display: flex;
		flex: none;
		align-items: center;
		box-sizing: border-box;
		gap: 8.75px;
		height: 32px;
		padding: 0 12px;
		border: 0;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
		background: none;
		color: var(--m-muted-foreground);
		font: inherit;
		text-align: left;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	button.row {
		cursor: pointer;
	}

	.row.rail {
		align-self: center;
	}

	button.row:hover:not(:disabled) {
		background: var(--m-table-hover);
		transition-duration: 0s;
	}

	button.row.on,
	button.row.on:hover:not(:disabled),
	button.row:active:not(:disabled) {
		background: var(--m-sidebar-accent);
	}

	.row.on {
		color: var(--m-foreground);
	}

	button.row:disabled {
		color: color-mix(in srgb, var(--m-muted-foreground) 55%, transparent);
		cursor: default;
	}

	.label {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.rule {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		height: 26px;
		padding: 0 3.5px;
	}

	.rule span {
		width: 1px;
		height: 13px;
		background: var(--m-border);
	}

	.rule.level {
		align-self: stretch;
		height: 8px;
		padding: 0 7px;
	}

	.rule.level span {
		width: 100%;
		height: 1px;
	}
</style>
