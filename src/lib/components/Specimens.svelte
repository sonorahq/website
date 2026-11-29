<script lang="ts">
	/**
	 * The parts of Sonora the mock's first screen does not show, painted with the theme being
	 * made: a menu, a dialog over the dim layer, toasts, a tooltip, and rows and fields in every
	 * state. Each part names the tokens it wears and lights up like the mock when one is focused.
	 */
	let {
		colors,
		focus = $bindable(null),
		onpick
	}: {
		/** Every colour token by name. */
		colors: Record<string, string>;
		/** The token whose every use is outlined. */
		focus?: string | null;
		/** Called with a tag's token when it is clicked. */
		onpick?: (token: string) => void;
	} = $props();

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
		Object.entries(colors)
			.map(([name, value]) => `--m-${name.replaceAll('_', '-')}:${value}`)
			.join(';')
	);

	/** Whether the focused token is one of `tokens`, a space-separated list. */
	const lit = (tokens: string) => !!focus && tokens.split(' ').includes(focus);
</script>

{#snippet tag(token: string)}
	<button
		type="button"
		class="tag"
		class:on={focus === token}
		style:--swatch={colors[token]}
		onpointerenter={() => (focus = token)}
		onpointerleave={() => (focus = null)}
		onfocus={() => (focus = token)}
		onblur={() => (focus = null)}
		onclick={() => onpick?.(token)}
	>
		<span class="chip"></span>{token}
	</button>
{/snippet}

<div class="specimens" {style}>
	<section class="card">
		<div class="row">
			<div class="menu" class:lit={lit('popover popover_foreground border')}>
				<span class="item">Play next</span>
				<span class="item hover" class:lit={lit('secondary_hover')}>Add to queue</span>
				<span class="item checked" class:lit={lit('secondary_active')}>
					Shuffle <span class="mark">✓</span>
				</span>
				<span class="rule" class:lit={lit('border')}></span>
				<span class="item quiet" class:lit={lit('muted_foreground')}>Go to artist</span>
			</div>
			<div class="tags">
				{@render tag('popover')}
				{@render tag('popover_foreground')}
				{@render tag('secondary_hover')}
				{@render tag('secondary_active')}
				{@render tag('border')}
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="stack">
				{#each STATUS as status (status.token)}
					<div class="toast" class:lit={lit('popover popover_foreground')}>
						<svg
							class:lit={lit(status.token)}
							style:color={colors[status.token]}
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
					<span class="tooltip" class:lit={lit('popover popover_foreground')}>Like</span>
				</div>
			</div>
			<div class="tags">
				{#each STATUS as status (status.token)}{@render tag(status.token)}{/each}
				{@render tag('popover')}
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="dim">
				<div class="page" class:lit={lit('background')}>
					<span class="line"></span><span class="line short"></span><span class="line"></span>
				</div>
				<div class="overlay" class:lit={lit('overlay')}></div>
				<div class="dialog" class:lit={lit('popover popover_foreground')}>
					<strong>Delete playlist?</strong>
					<span class="buttons">
						<span class="button secondary" class:lit={lit('secondary border foreground')}
							>Cancel</span
						>
						<span class="button danger" class:lit={lit('danger danger_foreground')}>Delete</span>
					</span>
				</div>
			</div>
			<div class="tags">
				{@render tag('overlay')}
				{@render tag('secondary')}
				{@render tag('danger')}
				{@render tag('danger_foreground')}
			</div>
		</div>
		<div class="row">
			<span class="buttons">
				<span class="button primary" class:lit={lit('primary primary_foreground')}>Play</span>
				<span class="button primary hover" class:lit={lit('primary_hover')}>Play</span>
				<span class="button danger hover" class:lit={lit('danger_hover')}>Delete</span>
			</span>
			<div class="tags">
				{@render tag('primary_hover')}
				{@render tag('danger_hover')}
			</div>
		</div>
	</section>

	<section class="card">
		<div class="row">
			<div class="rows" class:lit={lit('background')}>
				<span class="track" class:lit={lit('table_row_border')}>1 · The Water Is Wide</span>
				<span class="track hover" class:lit={lit('table_hover')}>2 · Wild Mountain Thyme</span>
				<span class="track selected" class:lit={lit('table_active')}>3 · Loch Lomond</span>
				<span class="track playing" class:lit={lit('muted')}>4 · The Lark in the Clear Air</span>
			</div>
			<div class="tags">
				{@render tag('table_row_border')}
				{@render tag('table_hover')}
				{@render tag('table_active')}
				{@render tag('muted')}
			</div>
		</div>
		<div class="row">
			<div class="fields">
				<span class="field" class:lit={lit('primary border')}
					>Search <mark class:lit={lit('selection')}>songs</mark></span
				>
				<span class="switch" class:lit={lit('primary')}><span></span></span>
				<span class="switch off" class:lit={lit('muted')}><span></span></span>
				<span class="side" class:lit={lit('sidebar')}>
					<span class="nav" class:lit={lit('sidebar_accent')}>Home</span>
				</span>
			</div>
			<div class="tags">
				{@render tag('selection')}
				{@render tag('sidebar_accent')}
			</div>
		</div>
	</section>

	<section class="card wide">
		<div class="row">
			<div class="art">
				<div class="shade" class:lit={lit('overlay')}></div>
				<div class="over" class:lit={lit('overlay_foreground')}>
					<strong>Airs and Ballads</strong>
					<span>Traditional</span>
				</div>
				<span class="glass" class:lit={lit('overlay_foreground')}
					><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"
						><path
							d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z"
						/></svg
					></span
				>
			</div>
			<div class="bare" class:lit={lit('background')}>
				<span class="bar" class:lit={lit('title_bar_border')}>
					<span class="dot"></span><span class="dot"></span><span class="dot"></span>
				</span>
				<span class="sign">Sign in to Sonora</span>
			</div>
			<div class="tags">
				{@render tag('overlay_foreground')}
				{@render tag('title_bar_border')}
			</div>
		</div>
	</section>
</div>

<style>
	.specimens {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
		margin-top: 20px;
		font-size: 13px;
		line-height: 1.3;
		--m-radius: 10px;
		--lit: #ff2bd6;
	}

	@media (max-width: 900px) {
		.specimens {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	.card {
		display: flex;
		flex-direction: column;
		gap: 16px;
		padding: 16px;
		border: 1px solid var(--border);
		border-radius: var(--radius-lg);
		background: var(--m-background);
		color: var(--m-foreground);
	}

	.card.wide {
		grid-column: 1 / -1;
	}

	.art {
		position: relative;
		width: 220px;
		height: 130px;
		overflow: hidden;
		border-radius: var(--m-radius);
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
		width: 260px;
		height: 130px;
		overflow: hidden;
		border: 1px solid var(--m-border);
		border-radius: var(--m-radius);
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
		justify-content: space-between;
		gap: 12px;
	}

	.tags {
		display: flex;
		flex-direction: column;
		align-items: flex-end;
		gap: 2px;
		flex: none;
	}

	.tag {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 20px;
		padding: 0 6px;
		border-radius: 6px;
		font-family: var(--mono);
		font-size: 11px;
		color: color-mix(in srgb, var(--m-foreground) 70%, transparent);
	}

	.tag:hover,
	.tag.on {
		color: var(--m-foreground);
		background: color-mix(in srgb, var(--m-foreground) 12%, transparent);
	}

	.chip {
		width: 10px;
		height: 10px;
		border-radius: 3px;
		background:
			linear-gradient(var(--swatch), var(--swatch)),
			repeating-conic-gradient(#bbb 0% 25%, #fff 0% 50%) 0 0 / 6px 6px;
		box-shadow: inset 0 0 0 1px rgb(127 127 127 / 0.45);
	}

	.lit {
		outline: 2px solid var(--lit);
		outline-offset: 1px;
	}

	svg.lit {
		outline-offset: 2px;
		border-radius: 50%;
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
		gap: 2px;
		width: 180px;
		padding: 4px;
		border-radius: var(--m-radius);
	}

	.item {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 30px;
		padding: 0 9px;
		border-radius: 6px;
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
		border-radius: var(--m-radius);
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
		border-radius: 6px;
		background: var(--m-secondary-hover);
		color: var(--m-primary);
	}

	.tooltip {
		padding: 4px 8px;
		border-radius: 6px;
		font-size: 12px;
	}

	.dim {
		position: relative;
		width: 220px;
		height: 130px;
		overflow: hidden;
		border-radius: var(--m-radius);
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
		border-radius: var(--m-radius);
	}

	.buttons {
		display: flex;
		justify-content: flex-end;
		gap: 6px;
	}

	.button {
		display: inline-flex;
		align-items: center;
		height: 28px;
		padding: 0 12px;
		border-radius: 6px;
		font-weight: 500;
	}

	.button.secondary {
		border: 1px solid var(--m-border);
		background: var(--m-secondary);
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
		border-bottom: 1px solid var(--m-table-row-border);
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
		align-items: center;
		gap: 10px;
	}

	.field {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		height: 30px;
		padding: 0 10px;
		border: 1px solid color-mix(in srgb, var(--m-primary) 60%, var(--m-border));
		border-radius: 6px;
		box-shadow: 0 0 0 3px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}

	mark {
		background: color-mix(in srgb, var(--m-selection) 40%, transparent);
		color: inherit;
	}

	.switch {
		position: relative;
		width: 32px;
		height: 18px;
		border-radius: 9px;
		background: var(--m-primary);
	}

	.switch span {
		position: absolute;
		top: 2px;
		right: 2px;
		width: 14px;
		height: 14px;
		border-radius: 50%;
		background: var(--m-primary-foreground);
	}

	.switch.off {
		background: var(--m-muted);
	}

	.switch.off span {
		right: auto;
		left: 2px;
		background: var(--m-foreground);
	}

	.nav {
		display: inline-flex;
		align-items: center;
		height: 28px;
		padding: 0 10px;
		border-radius: 6px;
		background: var(--m-sidebar-accent);
	}

	.side {
		display: inline-flex;
		padding: 5px;
		border-radius: 9px;
		background: var(--m-sidebar);
	}
</style>
