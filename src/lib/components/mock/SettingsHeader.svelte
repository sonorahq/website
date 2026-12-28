<script lang="ts">
	import { search, tabs, type Hit } from '$lib/mock/catalog';
	import { accounts } from '$lib/mock/accounts.svelte';
	import { fade, rise } from '$lib/mock/motion';
	import { route } from '$lib/mock/route.svelte';
	import { coverRadius, holds, settingsLayout, settingsSearch } from '$lib/mock/settings.svelte';
	import Control from './Control.svelte';
	import Icon from './Icon.svelte';
	import Runout from './Runout.svelte';
	import Segmented from './Segmented.svelte';

	/**
	 * The search field, with its panel of suggested settings, and the pill bar of tabs that float
	 * over every settings page and the equalizer, as the desktop's `SettingsHeader`. It measures
	 * its own height into `height`, so the page under it starts below it. A tab click opens that
	 * tab, Enter lists every match in place of the page, and a suggestion opens its setting.
	 */
	let {
		room = 640,
		tab = null,
		height = $bindable(128)
	}: { room?: number; tab?: string | null; height?: number } = $props();

	/** How many settings the panel under the field suggests. */
	const SUGGESTED = 6;

	const layout = $derived(settingsLayout(room));
	let field = $state<HTMLInputElement | null>(null);
	let focused = $state(false);
	let dismissed = $state(false);
	let pick = $state<number | null>(null);

	const shown = (row: Hit['row']) => holds(row.needs, accounts.active);
	const offers = $derived(search(settingsSearch.typed, shown).slice(0, SUGGESTED));
	const open = $derived(focused && !dismissed && settingsSearch.typed.trim().length > 0);
	const iconOf = (id: string) => tabs.find((one) => one.id === id)?.icon ?? 'settings';

	$effect(() => {
		void settingsSearch.typed;
		pick = null;
	});

	function choose(hit: Hit) {
		settingsSearch.reveal = hit.row.key;
		settingsSearch.typed = '';
		settingsSearch.listed = '';
		dismissed = true;
		field?.blur();
		route.go({ screen: 'settings', tab: hit.tab, id: hit.drill ?? undefined });
	}

	function submit() {
		const picked = pick !== null && open ? offers[pick] : undefined;
		if (picked) return choose(picked);
		settingsSearch.listed = settingsSearch.typed.trim();
		dismissed = true;
		if (route.now.screen !== 'settings') route.go({ screen: 'settings', tab: tab ?? 'General' });
	}

	function keydown(event: KeyboardEvent) {
		if (event.key === 'Enter') {
			event.preventDefault();
			submit();
		} else if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (!open) dismissed = false;
			else if (offers.length) pick = Math.min((pick ?? -1) + 1, offers.length - 1);
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (open && pick !== null) pick = pick === 0 ? null : pick - 1;
		} else if (event.key === 'Escape') {
			if (open) dismissed = true;
			else clear();
		}
	}

	function clear() {
		settingsSearch.typed = '';
		settingsSearch.listed = '';
	}

	function goTo(id: string) {
		clear();
		route.go({ screen: 'settings', tab: id });
	}
</script>

<svelte:window
	onkeydown={(event) => {
		const target = event.target as HTMLElement | null;
		if (event.key !== '/' || target?.closest('input, textarea, [contenteditable]')) return;
		event.preventDefault();
		field?.focus();
	}}
/>

<header class="header" bind:clientHeight={height} style:--margin="{layout.margin}px">
	<div class="haze"></div>
	<div class="column" style:width="{layout.width}px">
		<div class="search">
			<label class="field" class:focused>
				<Icon name="search" size={14} />
				<input
					bind:this={field}
					placeholder="Search settings"
					aria-label="Search settings"
					bind:value={settingsSearch.typed}
					onfocus={() => (focused = true)}
					onblur={() => {
						focused = false;
						dismissed = true;
					}}
					onpointerdown={() => (dismissed = false)}
					oninput={() => (dismissed = false)}
					onkeydown={keydown}
				/>
				{#if settingsSearch.typed}
					<span class="clear" role="presentation" onpointerdown={(event) => event.preventDefault()}>
						<Control small icon="x" title="Clear" onclick={clear} />
					</span>
				{:else}
					<kbd><span>/</span></kbd>
				{/if}
			</label>
			{#if open}
				<div class="panel" role="listbox" aria-label="Search results" in:rise out:rise>
					{#each offers as hit, at (`${hit.tab}-${hit.drill}-${hit.row.key}`)}
						<button
							type="button"
							role="option"
							class="offer"
							class:chosen={pick === at}
							aria-selected={pick === at}
							in:fade={{ span: 120 }}
							onpointerdown={(event) => event.preventDefault()}
							onclick={() => choose(hit)}
						>
							<span class="tile" style:--tile="{coverRadius(36)}px"
								><Icon name={iconOf(hit.tab)} size={16} /></span
							>
							<span class="words">
								<span class="name"><Runout text={hit.row.title} /></span>
								<span class="place"><Runout text={hit.place} /></span>
							</span>
						</button>
					{:else}
						<p class="none">No matches</p>
					{/each}
				</div>
			{/if}
		</div>
		<div class="tabs">
			<Segmented
				name="Settings"
				blurred
				named={layout.roomy}
				options={tabs.map((one) => ({ id: one.id, label: one.id, icon: one.icon }))}
				value={settingsSearch.listed ? null : tab}
				onpick={goTo}
			/>
		</div>
	</div>
</header>

<style>
	.header {
		position: absolute;
		top: 0;
		right: 0;
		left: 0;
		z-index: 3;
		display: flex;
		justify-content: center;
		padding: 0 var(--margin);
		pointer-events: none;
	}

	/* the rows passing under the header blur a little, on the desktop's steep ramp */
	.haze {
		position: absolute;
		inset: 0;
		backdrop-filter: blur(1px);
		mask-image: linear-gradient(
			to top,
			transparent,
			rgb(0 0 0 / 0.23) 10%,
			rgb(0 0 0 / 0.43) 20%,
			rgb(0 0 0 / 0.72) 40%,
			rgb(0 0 0 / 0.9) 60%,
			#000
		);
	}

	.column {
		position: relative;
		display: flex;
		flex-direction: column;
		align-items: center;
		gap: 7px;
		padding: 24px 0;
	}

	.search {
		position: relative;
		width: 100%;
		pointer-events: auto;
	}

	.field {
		display: flex;
		align-items: center;
		gap: 7px;
		height: 36px;
		padding: 0 10.5px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: color-mix(in srgb, var(--m-popover) 20%, transparent);
		backdrop-filter: blur(8px);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
		color: var(--m-muted-foreground);
		cursor: text;
		transition:
			border-color var(--m-control) var(--m-ease-in-out),
			box-shadow var(--m-control) var(--m-ease-in-out);
	}

	.field.focused {
		border-color: color-mix(in srgb, var(--m-primary) 60%, transparent);
		box-shadow:
			0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent),
			0 1px 2px rgb(0 0 0 / 0.05);
	}

	.field input {
		flex: 1;
		min-width: 0;
		height: 100%;
		padding: 0 0 2px;
		border: 0;
		background: none;
		color: var(--m-foreground);
		font: inherit;
		outline: none;
	}

	.field input::placeholder {
		color: var(--m-muted-foreground);
	}

	/* a key cap, its face over the deeper side that makes it read as a key */
	kbd {
		--cap: min(max(var(--m-radius) - 4.5px, 0px), 9px);
		display: flex;
		flex: none;
		min-width: 18px;
		height: 18px;
		padding: 1px 1px 2px;
		border-radius: calc(var(--cap) * var(--m-smooth));
		corner-shape: var(--m-corner);
		background: linear-gradient(var(--m-border), var(--m-border)) var(--m-background);
		color: var(--m-muted-foreground);
		font: inherit;
		font-size: 11px;
		font-weight: 500;
	}

	kbd span {
		display: flex;
		flex: 1;
		align-items: center;
		justify-content: center;
		border-radius: calc(max(var(--cap) - 1px, 0px) * var(--m-smooth));
		corner-shape: var(--m-corner);
		background: var(--m-secondary);
	}

	.clear {
		display: flex;
		flex: none;
		color: var(--m-foreground);
	}

	.panel {
		position: absolute;
		top: calc(100% + 6px);
		right: 0;
		left: 0;
		z-index: 4;
		display: flex;
		flex-direction: column;
		gap: 1px;
		padding: 3.5px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-round-panel);
		corner-shape: var(--m-corner);
		background: color-mix(in srgb, var(--m-popover) 82%, transparent);
		backdrop-filter: blur(8px);
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
		color: var(--m-popover-foreground);
	}

	.offer {
		display: flex;
		align-items: center;
		gap: 10.5px;
		height: 52px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--m-round-tucked);
		corner-shape: var(--m-corner);
		background: transparent;
		color: inherit;
		font: inherit;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.offer:hover,
	.offer.chosen {
		background: var(--m-secondary-hover);
		transition-duration: 0s;
	}

	.tile {
		display: flex;
		width: 36px;
		height: 36px;
		flex: none;
		align-items: center;
		justify-content: center;
		border-radius: calc(var(--tile) * var(--m-smooth));
		corner-shape: var(--m-corner);
		box-shadow: inset 0 0 0 1px var(--m-cover-outline);
		background: var(--m-secondary);
		color: var(--m-muted-foreground);
	}

	.words {
		display: flex;
		min-width: 0;
		flex-direction: column;
		gap: 1px;
		line-height: 1.4;
	}

	.name,
	.place {
		display: flex;
		min-width: 0;
	}

	.place {
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.none {
		margin: 0;
		padding: 10px 8px;
		color: var(--m-muted-foreground);
		font-size: 13px;
	}

	.tabs {
		display: flex;
		justify-content: center;
		max-width: 100%;
		pointer-events: auto;
	}
</style>
