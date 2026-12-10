<script lang="ts">
	import { onDestroy } from 'svelte';
	import { accounts } from '$lib/mock/accounts.svelte';
	import { providers } from '$lib/mock/catalog';
	import { slot, spin, unfoldSlot } from '$lib/mock/chrome-motion';
	import { menu, type Sheet } from '$lib/mock/menu.svelte';
	import { route } from '$lib/mock/route.svelte';
	import Control from './Control.svelte';
	import Downloads from './Downloads.svelte';
	import Icon from './Icon.svelte';

	let {
		left,
		ontoggle,
		right = $bindable()
	}: {
		/** Whether the left sidebar shows, docked beside the page or laid over it. */
		left: boolean;
		ontoggle: () => void;
		right: boolean;
	} = $props();

	/** The width of the account menu, the desktop's `Picker::REGULAR`. */
	const ACCOUNT_WIDTH = 190;
	/** The room between the title bar's buttons, a quarter rem as the desktop snaps it. */
	const GAP = 3;
	/** The widest the toolbar's search field opens, the desktop's `WIDEST`. */
	const FIELD = 280;

	const at = $derived(route.now);
	const library = $derived(at.screen === 'library');
	const section = $derived(at.tab ?? 'Songs');
	/** The pages whose toolbar offers a search field, the desktop's `Searchable` views. */
	const searchable = $derived(
		library || at.screen === 'album' || at.screen === 'playlist' || at.screen === 'history'
	);
	const tooled = $derived(searchable || at.screen === 'artist');
	/** The desktop's `Destination::refreshes`. */
	const refreshes = $derived(
		at.screen !== 'search' && at.screen !== 'settings' && at.screen !== 'equalizer'
	);
	/**
	 * Which toolbar the page shows. The library keeps one toolbar across its sections, so its
	 * tools grow and fold as the sections change, and every other page brings its own.
	 */
	const toolbar = $derived(library ? 'library' : `${at.screen}-${at.id ?? ''}`);

	let searching = $state(false);
	let turn = $state(0);
	const spinner = spin((angle) => (turn = angle));

	$effect(() => {
		void toolbar;
		searching = false;
	});

	onDestroy(() => spinner.destroy());

	/** Reloads the page. The mock's pages hold their data already, so the icon settles at once. */
	function refresh() {
		spinner.start();
		spinner.stop();
	}

	/**
	 * The account menu: the signed-in services to switch between, a way to manage them, then
	 * Settings.
	 */
	const accountSheet = (): Sheet => ({
		width: ACCOUNT_WIDTH,
		items: [
			...providers
				.filter((one) => accounts.stored(one.glyph))
				.map((one) => ({
					id: `account-${one.glyph}`,
					label: one.name,
					icon: one.glyph,
					selected: accounts.active === one.glyph,
					onclick: () => accounts.use(one.glyph)
				})),
			{ id: 'account-services', separator: true },
			{
				id: 'account-manage',
				label: 'Manage accounts',
				icon: 'user-round',
				onclick: () => route.go({ screen: 'settings', tab: 'General', id: 'accounts' })
			},
			{ id: 'account-pages', separator: true },
			{
				id: 'account-settings',
				label: 'Settings',
				icon: 'settings',
				onclick: () => route.go({ screen: 'settings' })
			}
		]
	});

	/** The bar's own menu: the sidebars to show or hide. */
	const barSheet = (): Sheet => ({
		items: [
			{ id: 'toolbar-sidebar', label: 'Sidebar', checked: left, onclick: ontoggle },
			{
				id: 'toolbar-sidebar-right',
				label: 'Lyrics and queue',
				checked: right,
				onclick: () => (right = !right)
			},
			{ id: 'toolbar-rule', separator: true },
			{ id: 'toolbar-customize', label: 'Customize panels', icon: 'pencil' }
		]
	});
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (searching = false)} />

<!-- a right click on the bar opens its menu, as the desktop's does -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class="bar"
	role="banner"
	oncontextmenu={(event) => {
		if ((event.target as Element).closest('button, input')) return;
		menu.at(event, 'title-bar', barSheet);
	}}
>
	<div class="leading">
		<Control
			icon={left ? 'panel-left-close' : 'panel-left-open'}
			title="Toggle sidebar"
			small
			onclick={ontoggle}
		/>
	</div>

	<div class="middle">
		<div class="slot-row" role="toolbar" aria-label="Navigation">
			<Control
				icon="chevron-left"
				title="Back"
				size={28}
				accent="var(--m-sidebar-accent)"
				disabled={!route.behind}
				onclick={() => route.back()}
			/>
			<Control
				icon="chevron-right"
				title="Forward"
				size={28}
				accent="var(--m-sidebar-accent)"
				disabled={!route.ahead}
				onclick={() => route.forward()}
			/>
			{#if refreshes}
				<span class="slot" transition:slot={{ gap: GAP }}>
					<Control
						icon="refresh-cw"
						title="Refresh"
						size={28}
						accent="var(--m-sidebar-accent)"
						{turn}
						onclick={refresh}
					/>
				</span>
			{/if}
		</div>

		<span class="spacer"></span>

		<Downloads />

		{#if tooled}
			{#key toolbar}
				<div class="tools" role="toolbar" aria-label="Search">
					{#if library}
						{#if section === 'Playlists'}
							<span class="slot" transition:slot={{ gap: GAP }}>
								<Control icon="plus" title="New playlist" small />
							</span>
						{/if}
						{#if section !== 'Songs'}
							<span class="slot" transition:slot={{ gap: GAP }}>
								<Control icon="list" title="List view" small />
							</span>
						{/if}
					{/if}
					{#if at.screen === 'artist'}
						<Control icon="list" title="List view" small />
					{:else if at.screen !== 'history'}
						<Control icon="funnel" title="Filters" small tint="muted" />
						<Control icon="arrow-up-down" title="Sort" small tint="muted" />
					{/if}
					{#if searchable}
						{#if searching}
							<span class="slot field" transition:unfoldSlot={{ width: FIELD, gap: GAP }}>
								<label class="input">
									<Icon name="search" />
									<!-- svelte-ignore a11y_autofocus -->
									<input placeholder="Search" aria-label="Search" autofocus />
								</label>
							</span>
						{/if}
						<Control
							icon={searching ? 'x' : 'search'}
							title={searching ? 'Dismiss' : 'Search'}
							small
							onclick={() => (searching = !searching)}
						/>
					{/if}
				</div>
			{/key}
			<span class="rule"></span>
		{/if}
	</div>

	<div class="trail">
		<Control
			icon="circle-user-round"
			title="Account"
			small
			selected={menu.owner === 'account'}
			onclick={(event) =>
				menu.from(event.currentTarget as Element, 'account', accountSheet, { align: 'end' })}
		/>
		<Control
			icon={right ? 'panel-right-close' : 'panel-right-open'}
			title="Lyrics and queue"
			small
			onclick={() => (right = !right)}
		/>
	</div>
</div>

<style>
	/* the height is a border box, so the transparent edge sits inside it and the controls centre a pixel high, as gpui lays them */
	.bar {
		display: flex;
		flex: none;
		box-sizing: border-box;
		align-items: center;
		height: 36px;
		padding-bottom: 1px;
		background: var(--m-sidebar);
		border-bottom: 1px solid transparent;
	}

	/* the sidebar toggle sits as close to the history buttons as they sit to each other */
	.leading {
		display: flex;
		flex: none;
		align-items: center;
		padding-left: 10px;
		padding-right: 3px;
	}

	.middle {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: 3px;
		padding-right: 3px;
	}

	.slot-row,
	.tools,
	.trail {
		display: flex;
		align-items: center;
		gap: 3px;
	}

	.slot {
		display: flex;
		flex: none;
		justify-content: center;
	}

	.spacer {
		flex: 1;
	}

	.tools {
		flex: none;
		min-width: 0;
		justify-content: flex-end;
	}

	.field {
		min-width: 0;
		width: 280px;
		flex: 0 1 280px;
	}

	/* the toolbar's compact search field, a control tall with its glyph leading */
	.input {
		display: flex;
		flex: 1;
		min-width: 0;
		align-items: center;
		gap: 7px;
		height: 26px;
		padding: 0 10.5px;
		border: 1px solid var(--m-border);
		border-radius: var(--m-radius);
		background: color-mix(in srgb, var(--m-foreground) 4.5%, transparent);
		color: var(--m-muted-foreground);
		cursor: text;
	}

	.input:focus-within {
		border-color: color-mix(in srgb, var(--m-primary) 60%, var(--m-border));
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}

	.input input {
		flex: 1;
		min-width: 0;
		padding: 0;
		border: 0;
		background: none;
		color: var(--m-foreground);
		font: inherit;
		font-size: 12.88px;
		outline: none;
	}

	.input input::placeholder {
		color: var(--m-muted-foreground);
	}

	/* sets the account and sidebar segment apart from the controls of the page */
	.rule {
		flex: none;
		width: 1px;
		height: 13px;
		margin: 0 3.5px;
		background: var(--m-border);
	}

	.trail {
		flex: none;
		padding-right: 11px;
	}
</style>
