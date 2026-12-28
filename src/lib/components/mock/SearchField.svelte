<script lang="ts">
	import { rise } from '$lib/mock/motion';
	import type { Hit } from '$lib/mock/screens';
	import { hitMenu, openHit, queueHit, search } from '$lib/mock/searching.svelte';
	import { coverGround, settings } from '$lib/mock/settings.svelte';
	import { find } from '$lib/mock/song';
	import Control from './Control.svelte';
	import HitRow from './HitRow.svelte';
	import Icon from './Icon.svelte';

	/**
	 * The search field with the panel that drops from it: what was opened from it before, or the
	 * closest hits to what is typed. It stands over the Search page or, `compact`, in the title bar.
	 */
	let {
		compact = false,
		shade = 0,
		onenter = undefined
	}: {
		compact?: boolean;
		/** How far the page has passed under the field, from 0 to 1, which turns it to glass. */
		shade?: number;
		/** Hears the keyboard come to the field. */
		onenter?: () => void;
	} = $props();

	/** How many past searches and how many hits the panel lists. */
	const PAST = 8;
	const SUGGESTED = 6;
	/** The room a listed card keeps round its cover, and the panel round its cards. */
	const PAD = 8;
	const PANEL_PAD = 4.5;

	let input = $state<HTMLInputElement>();
	let focused = $state(false);
	let dismissed = $state(true);
	let pick = $state(-1);

	const recalling = $derived(!search.typed.trim());
	const offers = $derived(
		recalling ? search.recent.slice(0, PAST) : find(search.typed).slice(0, SUGGESTED)
	);
	const panel = $derived(focused && !dismissed && offers.length > 0);

	$effect(() => {
		const field = input ?? null;
		search.field = field;
		return () => {
			if (search.field === field) search.field = null;
		};
	});

	$effect(() => {
		void search.typed;
		pick = -1;
	});

	function clear() {
		search.typed = '';
		input?.focus({ preventScroll: true });
	}

	function open(hit: Hit) {
		dismissed = true;
		openHit(hit);
		if (focused) input?.blur();
	}

	/** The arrow keys walk the panel while it is open and the results otherwise. */
	function typing(event: KeyboardEvent) {
		if (event.key === 'ArrowDown') {
			event.preventDefault();
			if (panel) pick = Math.min(pick + 1, offers.length - 1);
			else if (search.walk) search.walk();
			else dismissed = false;
		} else if (event.key === 'ArrowUp') {
			event.preventDefault();
			if (panel) pick = Math.max(pick - 1, -1);
		} else if (event.key === 'Enter') {
			event.preventDefault();
			const picked = panel ? offers[pick] : undefined;
			if (event.shiftKey) {
				if (picked) queueHit(picked);
				dismissed = true;
			} else if (picked) open(picked);
			else {
				search.ask(search.typed);
				dismissed = true;
			}
		} else if (event.key === 'Escape') {
			event.stopPropagation();
			dismissed = true;
			input?.blur();
		}
	}
</script>

<div class="drop" class:compact>
	<div
		class="field"
		role="presentation"
		style:--shade={shade}
		class:glass={settings.blur}
		class:shaded={shade > 0}
		onpointerdown={(event) => {
			if (event.button !== 0 || (event.target as Element).closest('button')) return;
			dismissed = false;
			if (event.target === input) return;
			event.preventDefault();
			input?.focus({ preventScroll: true });
		}}
	>
		<span class="lens"><Icon name="search" size={14} /></span>
		<input
			bind:this={input}
			type="text"
			bind:value={search.typed}
			placeholder="What do you want to listen to?"
			aria-label="Search"
			role="combobox"
			aria-controls="search-offers"
			aria-expanded={panel}
			aria-autocomplete="list"
			aria-activedescendant={panel && pick >= 0 ? `search-offer-${pick}` : undefined}
			autocomplete="off"
			spellcheck="false"
			onfocus={() => {
				focused = true;
				onenter?.();
			}}
			onblur={() => {
				focused = false;
				dismissed = true;
			}}
			oninput={() => (dismissed = false)}
			onkeydown={typing}
		/>
		{#if search.typed}
			<Control small size={compact ? 20 : 0} icon="x" title="Clear" onclick={clear} />
		{/if}
	</div>
	{#if panel}
		<div
			class="panel"
			class:glass={settings.blur}
			style:--card-round="calc({coverGround(36, PAD)}px * var(--m-smooth, 1))"
			style:--panel-round="calc({coverGround(36, PAD) + PANEL_PAD}px * var(--m-smooth, 1))"
			role="presentation"
			onpointerdown={(event) => event.preventDefault()}
			onmousedown={(event) => event.preventDefault()}
			in:rise
		>
			{#if recalling}<h2>Recent searches</h2>{/if}
			<div
				class="offers"
				id="search-offers"
				role="listbox"
				aria-label={recalling ? 'Recent searches' : 'Results'}
			>
				{#each offers as hit, place (hit.id)}
					<div id="search-offer-{place}" role="option" aria-selected={place === pick}>
						<HitRow
							{hit}
							compact
							chosen={place === pick}
							onopen={() => open(hit)}
							onplay={hit.track ? () => open(hit) : undefined}
							oncontext={(event) => hitMenu(event, hit)}
							action={recalling ? forget : undefined}
						/>
						{#snippet forget()}
							<Control
								small
								icon="x"
								tint="muted"
								title="Remove from history"
								onclick={(event) => {
									event.stopPropagation();
									search.forget(hit);
								}}
							/>
						{/snippet}
					</div>
				{/each}
			</div>
		</div>
	{/if}
</div>

<style>
	.drop {
		position: relative;
		pointer-events: auto;
	}

	.field {
		position: relative;
		display: flex;
		align-items: center;
		gap: 7px;
		height: 36px;
		box-sizing: border-box;
		padding: 0 10.5px;
		border: 1px solid color-mix(in srgb, var(--m-border) calc(var(--shade) * 100%), transparent);
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background:
			linear-gradient(var(--m-control-wide), var(--m-control-wide)),
			color-mix(in srgb, var(--m-popover) calc(var(--shade) * 100%), transparent);
		cursor: text;
	}

	.field.glass {
		background:
			linear-gradient(var(--m-control-wide), var(--m-control-wide)),
			color-mix(in srgb, var(--m-popover) calc(var(--shade) * 60%), transparent);
	}

	.field.glass.shaded {
		backdrop-filter: blur(calc(var(--shade) * 12px));
	}

	.field:focus-within {
		border-color: color-mix(in srgb, var(--m-primary) 60%, transparent);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}

	/* the field of the title bar, as tall as its buttons and always on a ground of its own */
	.compact .field {
		height: 26px;
		border-color: var(--m-border);
		background: var(--m-popover);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.05);
	}

	.compact .field.glass {
		background: color-mix(in srgb, var(--m-popover) 82%, transparent);
		backdrop-filter: blur(8px);
	}

	.compact .field:focus-within {
		border-color: color-mix(in srgb, var(--m-primary) 60%, transparent);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}

	.lens {
		display: flex;
		flex: none;
		color: var(--m-muted-foreground);
	}

	input {
		flex: 1;
		min-width: 0;
		padding: 0;
		border: 0;
		outline: none;
		background: none;
		color: var(--m-foreground);
		font: inherit;
		font-size: 14px;
	}

	input::placeholder {
		color: var(--m-muted-foreground);
		opacity: 1;
	}

	.panel {
		position: absolute;
		top: calc(100% + 4px);
		right: 0;
		left: 0;
		padding: 3.5px;
		border: 1px solid var(--m-border);
		border-radius: var(--panel-round);
		corner-shape: var(--m-corner);
		background: var(--m-popover);
		color: var(--m-popover-foreground);
		box-shadow:
			0 4px 6px -1px rgb(0 0 0 / 0.1),
			0 2px 4px -2px rgb(0 0 0 / 0.1);
	}

	.panel.glass {
		background: color-mix(in srgb, var(--m-popover) 82%, transparent);
		backdrop-filter: blur(8px);
	}

	h2 {
		margin: 0;
		padding: 3.5px 8px 7px;
		color: var(--m-muted-foreground);
		font-size: 12px;
		font-weight: 600;
		letter-spacing: normal;
		line-height: 1.618;
	}

	.offers {
		display: flex;
		flex-direction: column;
		gap: 1px;
	}
</style>
