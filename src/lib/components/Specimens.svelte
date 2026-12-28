<script lang="ts">
	import { radius } from '$lib/mock/settings.svelte';

	/**
	 * The parts of Sonora the mock's first screen does not show, painted with the theme being
	 * made: a menu, toasts and a tooltip, a dialog over the dim layer, rows and fields in every
	 * state, artwork and a window without a page sheet. The token map labels them like the mock.
	 */
	let { colors }: { colors: Record<string, string> } = $props();

	/** The status marks of a toast, as Lucide draws them. */
	const STATUS: { token: string; text: string; icon: string }[] = [
		{
			token: 'status_success',
			text: 'Theme installed',
			icon: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'
		},
		{
			token: 'status_error',
			text: 'Playback failed',
			icon: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>'
		},
		{
			token: 'status_warning',
			text: 'No sound output',
			icon: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>'
		},
		{
			token: 'status_info',
			text: 'Update ready',
			icon: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>'
		}
	];

	const style = $derived(
		[
			...Object.entries(colors).map(([name, value]) => `--m-${name.replaceAll('_', '-')}:${value}`),
			`--m-radius:${radius()}px`
		].join(';')
	);
</script>

<div class="specimens" data-paint {style}>
	<section class="card">
		<div class="row">
			<div class="menu">
				<span class="item">Play next</span>
				<span class="item hover">Add to queue</span>
				<span class="item checked">
					Shuffle <span class="mark">✓</span>
				</span>
				<span class="rule"></span>
				<span class="item quiet">Go to artist</span>
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="stack">
				{#each STATUS as status (status.token)}
					<div class="toast">
						<svg
							style:color="var(--m-{status.token.replaceAll('_', '-')})"
							width="16"
							height="16"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							stroke-width="2"
							stroke-linecap="round"
							stroke-linejoin="round">{@html status.icon}</svg
						>
						{status.text}
					</div>
				{/each}
				<div class="tooltip-line">
					<span class="icon-button"
						><svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"
							><path
								d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"
							/></svg
						></span
					>
					<span class="tooltip">Like</span>
					<span class="key"><kbd>L</kbd></span>
				</div>
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="dim">
				<div class="page">
					<span class="line"></span><span class="line short"></span><span class="line"></span>
				</div>
				<div class="overlay"></div>
				<div class="dialog">
					<strong>Delete playlist?</strong>
					<span class="buttons">
						<span class="button secondary">Cancel</span>
						<span class="button danger">Delete</span>
					</span>
				</div>
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<span class="buttons">
				<span class="button primary">Play</span>
				<span class="button primary hover">Play</span>
				<span class="button danger hover">Delete</span>
			</span>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="rows">
				<span class="track head">Title</span>
				<span class="track"><span>The Water Is Wide</span></span>
				<span class="track hover"><span>Wild Mountain Thyme</span></span>
				<span class="track selected"><span>Loch Lomond</span></span>
				<span class="track playing"><span>The Lark in the Clear Air</span></span>
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="fields">
				<span class="field">Search <mark>songs</mark></span>
				<span class="switch"><span></span></span>
				<span class="switch off"><span></span></span>
				<span class="badge">EP</span>
				<span class="side">
					<span class="nav">Home</span>
				</span>
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="art">
				<div class="shade"></div>
				<div class="over">
					<strong>Airs and Ballads</strong>
					<span>Traditional</span>
				</div>
				<span class="glass"
					><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"
						><path
							d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z"
						/></svg
					></span
				>
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="bare">
				<span class="bar">
					<span class="dot"></span><span class="dot"></span><span class="dot"></span>
				</span>
				<span class="sign">Sign in to Sonora</span>
			</div>
		</div>
	</section>
</div>

<style>
	.specimens {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(270px, 1fr));
		gap: 16px;
		margin-top: 16px;
		font-size: 13px;
		line-height: 1.3;
	}

	.card {
		display: flex;
		flex-direction: column;
		justify-content: center;
		gap: 16px;
		padding: 20px 16px;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--m-background);
		color: var(--m-foreground);
	}

	.art {
		position: relative;
		width: 220px;
		height: 130px;
		overflow: hidden;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		background: linear-gradient(135deg, #2f6f73, #9fc9b8 45%, #e2c58f 70%, #6b4a7a);
	}

	.shade {
		position: absolute;
		inset: 0;
		background: linear-gradient(transparent 20%, var(--m-overlay));
	}

	.over {
		position: absolute;
		left: 12px;
		bottom: 10px;
		display: flex;
		flex-direction: column;
		gap: 2px;
		color: var(--m-overlay-foreground);
	}

	.over span {
		font-size: 12px;
		opacity: 0.8;
	}

	.glass {
		position: absolute;
		top: 10px;
		right: 10px;
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: 50%;
		background: color-mix(in srgb, var(--m-overlay-foreground) 20%, transparent);
		color: var(--m-overlay-foreground);
	}

	.bare {
		display: flex;
		flex-direction: column;
		width: 220px;
		height: 130px;
		overflow: hidden;
		border: 1px solid var(--m-border);
		border-radius: 12px;
		background: var(--m-background);
	}

	.bare .bar {
		display: flex;
		align-items: center;
		gap: 5px;
		height: 28px;
		padding: 0 10px;
		border-bottom: 1px solid var(--m-title-bar-border);
	}

	.dot {
		width: 8px;
		height: 8px;
		border-radius: 50%;
		background: var(--m-muted-foreground);
		opacity: 0.5;
	}

	.sign {
		margin: auto;
		font-weight: 600;
	}

	.row {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
	}

	.menu,
	.toast,
	.tooltip,
	.dialog {
		border: 1px solid var(--m-border);
		background: var(--m-popover);
		color: var(--m-popover-foreground);
		box-shadow: 0 4px 12px rgb(0 0 0 / 0.18);
	}

	.menu {
		display: flex;
		flex-direction: column;
		gap: 3.5px;
		width: 190px;
		padding: 3.5px;
		border-radius: var(--m-round-panel);
		corner-shape: var(--m-corner);
	}

	.item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 29px;
		padding: 0 10.5px;
		border-radius: var(--m-round-tucked);
		corner-shape: var(--m-corner-row);
	}

	.item.hover {
		background: var(--m-secondary-hover);
	}

	.item.checked {
		background: var(--m-secondary-active);
	}

	.item.quiet {
		color: var(--m-muted-foreground);
	}

	.rule {
		height: 1px;
		margin: 2px 0;
		background: var(--m-border);
	}

	.stack {
		display: flex;
		flex-direction: column;
		gap: 6px;
	}

	.toast {
		display: flex;
		align-items: center;
		gap: 9px;
		width: 200px;
		padding: 9px 12px;
		border-radius: var(--m-round-panel);
		corner-shape: var(--m-corner);
	}

	.toast svg {
		flex: none;
	}

	.tooltip-line {
		display: flex;
		align-items: center;
		gap: 8px;
		margin-top: 4px;
	}

	.icon-button {
		display: grid;
		place-items: center;
		width: 28px;
		height: 28px;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-hover);
		color: var(--m-primary);
	}

	.tooltip {
		padding: 3.5px 7px;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
		font-size: 12px;
	}

	/* the side of a key shows under its cap */
	.key {
		display: inline-flex;
		padding: 1px 1px 3px;
		border-radius: 7px;
		background: linear-gradient(var(--m-border), var(--m-border)) var(--m-background);
	}

	kbd {
		padding: 2px 7px;
		border-radius: 6px;
		background: var(--m-secondary);
		color: var(--m-foreground);
		font: inherit;
		font-size: 12px;
	}

	.dim {
		position: relative;
		width: 220px;
		height: 130px;
		overflow: hidden;
		border-radius: var(--m-round);
		corner-shape: var(--m-corner);
		border: 1px solid var(--m-sidebar-border);
	}

	.page {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		gap: 10px;
		padding: 16px;
		background: var(--m-background);
	}

	.line {
		height: 8px;
		border-radius: 4px;
		background: var(--m-muted-foreground);
		opacity: 0.6;
	}

	.line.short {
		width: 60%;
	}

	.overlay {
		position: absolute;
		inset: 0;
		background: var(--m-overlay);
	}

	.dialog {
		position: absolute;
		inset: 22px 18px;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		padding: 12px;
		border-radius: var(--m-round-dialog);
		corner-shape: var(--m-corner);
	}

	.buttons {
		display: flex;
		justify-content: flex-end;
		gap: 6px;
	}

	.button {
		display: inline-flex;
		align-items: center;
		height: 32px;
		padding: 0 14px;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		font-weight: 500;
	}

	.button.secondary {
		background: var(--m-control-rest);
		color: var(--m-foreground);
	}

	.button.danger {
		background: var(--m-danger);
		color: var(--m-danger-foreground);
	}

	.button.danger.hover {
		background: var(--m-danger-hover);
	}

	.button.primary {
		background: var(--m-primary);
		color: var(--m-primary-foreground);
	}

	.button.primary.hover {
		background: var(--m-primary-hover);
	}

	.rows {
		display: flex;
		flex-direction: column;
		width: 230px;
	}

	.track {
		display: flex;
		align-items: center;
		height: 32px;
		padding: 0 10px;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
	}

	/* the rule under a row spans its text, not its padding */
	.track span {
		display: flex;
		flex: 1;
		align-items: center;
		align-self: stretch;
		border-bottom: 1px solid var(--m-table-row-border);
	}

	.track.head {
		color: var(--m-table-head-foreground);
		font-size: 12px;
	}

	.track.hover {
		background: var(--m-table-hover);
	}

	.track.selected {
		background: var(--m-table-active);
	}

	.track.playing {
		background: var(--m-muted);
	}

	.fields {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		align-items: center;
		gap: 10px;
	}

	.field {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		height: 36px;
		padding: 0 12px;
		border: 1px solid color-mix(in srgb, var(--m-primary) 60%, transparent);
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-wide);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}

	mark {
		background: color-mix(in srgb, var(--m-selection) 40%, transparent);
		color: inherit;
	}

	.switch {
		position: relative;
		width: 39px;
		height: 22px;
		border: 1px solid var(--m-primary);
		border-radius: 11px;
		background: var(--m-primary);
	}

	.switch span {
		position: absolute;
		top: 2px;
		right: 2px;
		width: 16px;
		height: 16px;
		border-radius: 50%;
		background: var(--m-primary-foreground);
	}

	.switch.off {
		border-color: var(--m-border);
		background: var(--m-control-wide);
	}

	.switch.off span {
		right: auto;
		left: 2px;
		background: var(--m-muted-foreground);
	}

	.badge {
		padding: 1px 6px;
		border-radius: 6px;
		background: var(--m-muted);
		color: var(--m-muted-foreground);
		font-size: 11px;
	}

	.nav {
		display: inline-flex;
		align-items: center;
		height: 32px;
		padding: 0 12px;
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
		background: var(--m-sidebar-accent);
	}

	.side {
		display: inline-flex;
		padding: 6px;
		border-radius: calc(var(--m-round-row) + 6px);
		corner-shape: var(--m-corner-row);
		background: var(--m-sidebar);
	}
</style>
