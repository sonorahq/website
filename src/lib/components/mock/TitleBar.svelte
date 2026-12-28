<script lang="ts">
	import { accounts } from '$lib/mock/accounts.svelte';
	import { providers } from '$lib/mock/catalog';
	import { slot, unfoldSlot } from '$lib/mock/chrome-motion';
	import { createSheet, library as shelf } from '$lib/mock/library.svelte';
	import { menu, type Sheet } from '$lib/mock/menu.svelte';
	import { keyed, panels, type Slot } from '$lib/mock/panels.svelte';
	import { route } from '$lib/mock/route.svelte';
	import { settings } from '$lib/mock/settings.svelte';
	import { YOU } from '$lib/mock/together.svelte';
	import { tip } from '$lib/mock/tip';
	import { press } from '$lib/mock/motion';
	import { filterSheet, sortSheet, tools } from '$lib/mock/tools.svelte';
	import Arranged from './Arranged.svelte';
	import Control from './Control.svelte';
	import Downloads from './Downloads.svelte';
	import Face from './Face.svelte';
	import Icon from './Icon.svelte';
	import PanelItem from './PanelItem.svelte';
	import SearchField from './SearchField.svelte';
	import SplitButton from './SplitButton.svelte';

	let {
		left = $bindable(),
		right = $bindable()
	}: {
		/** Whether each sidebar is open. */
		left: boolean;
		right: boolean;
	} = $props();

	/** The least width of the account menu, the desktop's `Picker::REGULAR`. */
	const ACCOUNT_WIDTH = 190;
	/** The room between the title bar's buttons, a quarter rem. */
	const GAP = 3.5;
	/** The widest the toolbar's search field opens, the desktop's `WIDEST`. */
	const FIELD = 280;
	/** The provider's logo and the profile picture on the account button. */
	const LOGO = 14;
	const PICTURE = 20;
	/** The widest the search field of the bar's middle draws, and the room it keeps from the runs beside it. */
	const CENTRE = 432;
	const CLEAR = 10.5;

	const at = $derived(route.now);
	const library = $derived(at.screen === 'library');
	const section = $derived(at.tab ?? 'Songs');
	/** The pages whose toolbar offers a search field, the desktop's `Searchable` views. */
	const searchable = $derived(
		library || ['album', 'playlist', 'artist-songs', 'history'].includes(at.screen)
	);
	/** The pages of cards alone, which only offer to list them instead. */
	const carded = $derived(at.screen === 'artist' || at.screen === 'genre');
	const tooled = $derived(searchable || carded);
	const next = $derived(tools.mode === 'Grid' ? 'List' : 'Grid');
	/** What the toolbar's search field asks for, by the page it narrows. */
	const hint = $derived(
		library
			? 'Filter your library'
			: at.screen === 'history'
				? 'Filter listening history'
				: at.screen === 'artist-songs'
					? "Filter this artist's songs"
					: 'Filter album tracks'
	);
	/**
	 * Which toolbar the page shows. The library keeps one toolbar across its sections, so its
	 * tools grow and fold as the sections change, and every other page brings its own.
	 */
	const toolbar = $derived(library ? 'library' : `${at.screen}-${at.id ?? ''}`);

	/** The bar's middle stands on the window's middle unless a run beside it reaches that far. */
	let bar = $state(0);
	let start = $state(0);
	let end = $state(0);
	let middle = $state(0);
	const room = $derived(Math.max(bar - start - end - CLEAR * 4, 0));
	const lead = $derived(
		Math.max(Math.min((bar - middle) / 2, bar - end - CLEAR * 2 - middle), start + CLEAR * 2)
	);
	const accountOpen = $derived(menu.owner === 'account');

	let searching = $state(false);
	$effect(() => {
		void toolbar;
		close();
	});

	const focus = (node: HTMLElement) => node.focus({ preventScroll: true });

	/** Folds the toolbar's search away, which lets go of what it narrowed. */
	function close() {
		searching = false;
		tools.query = '';
	}

	/**
	 * The account menu: the account's own page, the signed-in services and Offline to switch between,
	 * a way to manage them, then Settings.
	 */
	const accountSheet = (): Sheet => ({
		least: ACCOUNT_WIDTH,
		items: [
			...(accounts.active
				? [
						{ id: 'account-view', label: 'View account', icon: 'user' },
						{ id: 'account-view-rule', separator: true }
					]
				: []),
			...providers
				.filter((one) => accounts.stored(one.glyph))
				.map((one) => ({
					id: `account-${one.glyph}`,
					label: one.name,
					icon: one.glyph,
					selected: accounts.active === one.glyph,
					onclick: () => accounts.use(one.glyph)
				})),
			{ id: 'account-offline', label: 'Offline', icon: 'file-music' },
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

	function toAccount(event: MouseEvent) {
		menu.from(event.currentTarget as Element, 'account', accountSheet, { align: 'end' });
	}

	/** The bar's own menu: the sidebars to show or hide, and the page that arranges the bars. */
	const barSheet = (): Sheet => ({
		items: [
			{ id: 'toolbar-sidebar', label: 'Sidebar', checked: left, onclick: () => (left = !left) },
			{
				id: 'toolbar-sidebar-right',
				label: 'Lyrics and queue',
				checked: right,
				onclick: () => (right = !right)
			},
			{ id: 'toolbar-rule', separator: true },
			{
				id: 'toolbar-customize',
				label: 'Customize panels',
				icon: 'pencil',
				onclick: () => route.go({ screen: 'customize' })
			}
		]
	});
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && searching && close()} />

{#snippet run(place: Slot)}
	{#if panels.arranging}
		<Arranged slot={place} />
	{:else}
		{#each keyed(panels.slots[place]) as { item, key } (key)}
			{#if item === 'search' && place === 'titleCenter'}
				<span class="wide"><SearchField compact /></span>
			{:else}
				<PanelItem {item} slot={place} />
			{/if}
		{/each}
	{/if}
{/snippet}

{#snippet views()}
	<Control
		icon={next === 'List' ? 'list' : 'layout-grid'}
		title={next}
		small
		barred
		onclick={() => (tools.mode = next)}
	/>
{/snippet}

{#snippet picker(id: string, icon: string, title: string, on: boolean, sheet: () => Sheet)}
	<Control
		{icon}
		{title}
		small
		barred
		tint={on ? 'primary' : 'muted'}
		selected={menu.owner === id}
		expanded={menu.owner === id}
		onclick={(event) => menu.from(event.currentTarget as Element, id, sheet, { align: 'end' })}
	/>
{/snippet}

<!-- a right click on the bar opens its menu, as the desktop's does -->
<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<div
	class="bar"
	role="banner"
	bind:clientWidth={bar}
	oncontextmenu={(event) => {
		if (panels.arranging) return event.preventDefault();
		if ((event.target as Element).closest('button, input')) return;
		menu.at(event, 'title-bar', barSheet);
	}}
>
	<div class="run" role="toolbar" aria-label="Navigation" bind:clientWidth={start}>
		<Control
			icon={left ? 'panel-left-close' : 'panel-left-open'}
			title="Toggle sidebar"
			small
			barred
			onclick={() => (left = !left)}
		/>
		{@render run('titleStart')}
	</div>

	<span class="spacer"></span>
	{#if panels.arranging || panels.slots.titleCenter.length}
		<div
			class="run centre"
			bind:clientWidth={middle}
			style:left="{lead}px"
			style:max-width="{room}px"
			style:--wide="{CENTRE}px"
		>
			{@render run('titleCenter')}
		</div>
	{/if}

	<div class="far" bind:clientWidth={end}>
		<div class="run">
			<Downloads />

			{#if tooled}
				{#key toolbar}
					<div class="run tools" role="toolbar" aria-label="Page">
						{#if library}
							{#if section === 'Playlists'}
								<span class="slot" transition:slot={{ gap: GAP }}>
									<SplitButton
										icon="plus"
										label="New playlist"
										small
										name="More to create"
										onclick={() => shelf.name('playlist')}
										sheet={createSheet}
									/>
								</span>
							{/if}
							{#if section !== 'Songs'}
								<span class="slot" transition:slot={{ gap: GAP }}>
									{@render views()}
								</span>
							{/if}
						{/if}
						{#if carded}
							{@render views()}
						{:else if at.screen !== 'history'}
							{@render picker('filters', 'funnel', 'Filters', tools.here.narrowed, filterSheet)}
							{@render picker('sorts', 'arrow-up-down', 'Sort', tools.sorted, sortSheet)}
						{/if}
						{#if searchable}
							{#if searching}
								<span class="slot field" transition:unfoldSlot={{ width: FIELD, gap: GAP }}>
									<label class="input">
										<Icon name="search" />
										<input
											placeholder={hint}
											aria-label={hint}
											bind:value={tools.query}
											use:focus
										/>
									</label>
								</span>
							{/if}
							<Control
								icon={searching ? 'x' : 'search'}
								title={searching ? 'Dismiss' : 'Search'}
								small
								barred
								onclick={() => (searching ? close() : (searching = true))}
							/>
						{/if}
					</div>
				{/key}
				<span class="rule"></span>
			{/if}
		</div>

		<div class="run end">
			{@render run('titleEnd')}
			{#if settings.accountIcon === 'Profile picture' && accounts.active}
				<button
					type="button"
					class="account"
					class:open={accountOpen}
					aria-label="Account"
					aria-haspopup="menu"
					aria-expanded={accountOpen}
					use:press
					use:tip={accountOpen ? undefined : 'Account'}
					onclick={toAccount}
				>
					<Face person={YOU} size={PICTURE} />
				</button>
			{:else if settings.accountIcon === 'Provider logo' && accounts.active}
				<button
					type="button"
					class="account"
					class:open={accountOpen}
					aria-label="Account"
					aria-haspopup="menu"
					aria-expanded={accountOpen}
					use:press
					use:tip={accountOpen ? undefined : 'Account'}
					onclick={toAccount}
				>
					<Icon name={accounts.active} size={LOGO} />
				</button>
			{:else}
				<Control
					icon="circle-user-round"
					title="Account"
					small
					barred
					selected={accountOpen}
					expanded={accountOpen}
					onclick={toAccount}
				/>
			{/if}
			<Control
				icon={right ? 'panel-right-close' : 'panel-right-open'}
				title="Show or hide lyrics and queue"
				small
				barred
				onclick={() => (right = !right)}
			/>
		</div>
	</div>
</div>

<style>
	/* the height is a border box, so the transparent edge sits inside it and the controls centre a pixel high, as gpui lays them */
	.bar {
		position: relative;
		display: flex;
		flex: none;
		box-sizing: border-box;
		align-items: center;
		height: 36px;
		padding: 0 10.5px 1px;
		background: var(--m-sidebar);
		border-bottom: 1px solid transparent;
	}

	.run {
		display: flex;
		flex: none;
		align-items: center;
		gap: 3.5px;
	}

	/* the page's tools keep a gap from the segment past the rule, where the desktop has a slot of its own */
	.run.end {
		padding-left: 7px;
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
		border: 1px solid transparent;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-wide);
		color: var(--m-muted-foreground);
		cursor: text;
	}

	/* the bar's middle stands over the page, so the panel of its search drops over it */
	.centre {
		position: absolute;
		z-index: 2;
		min-width: 0;
	}

	.wide {
		flex: 0 1 var(--wide);
		width: var(--wide);
		min-width: 0;
	}

	.far {
		display: flex;
		flex: none;
		align-items: center;
	}

	.input:focus-within {
		border-color: color-mix(in srgb, var(--m-primary) 60%, transparent);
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

	/* a barred button that wears a picture in place of its icon */
	.account {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 0;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: none;
		color: var(--m-foreground);
		cursor: pointer;
		transition: background-color var(--m-dim) var(--m-ease-out-quad);
	}

	.account:hover,
	.account.open {
		background: var(--m-control-hover);
		transition-duration: 0s;
	}
</style>
