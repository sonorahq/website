<script lang="ts">
	import type { Action } from 'svelte/action';
	import { press } from '$lib/mock/motion';
	import { belt as beltIn, beltOut, blend, popIn, popOut } from '$lib/mock/chrome-motion';
	import { settings } from '$lib/mock/settings.svelte';
	import { tip, type Perch } from '$lib/mock/tip';
	import { answering } from './Answers.svelte';
	import Icon from './Icon.svelte';
	import Runout from './Runout.svelte';

	/**
	 * The desktop's `Button`. It stands 32 pixels tall, 26 when `small` and 36 as an answer of a
	 * dialog, and is a capsule at the Rounded setting, or a circle when it holds only an icon.
	 */
	let {
		icon = '',
		label = '',
		title = '',
		name = '',
		variant = 'ghost',
		small = false,
		barred = false,
		row = false,
		quiet = false,
		frosted = false,
		tint = '',
		fill = '',
		fillHover = '',
		selected = false,
		expanded = undefined,
		disabled = false,
		size = 0,
		trailing = '',
		wide = false,
		reserve = [],
		swap = 'pop',
		belt = undefined,
		indicator = false,
		status = '',
		seam = undefined,
		held = false,
		perch = 'below',
		turn = 0,
		accent = '',
		bare = false,
		onclick = undefined
	}: {
		icon?: string;
		label?: string;
		/** Names the button in its tooltip, and for screen readers when it has no label. */
		title?: string;
		/** Names the button for screen readers alone, where a tooltip would cover what it opens. */
		name?: string;
		/**
		 * `ghost` has no fill at rest, `secondary` the translucent control grey, `filled` the theme's
		 * primary colour and `destructive` its danger colour. `outline` is another name for `secondary`.
		 */
		variant?: string;
		small?: boolean;
		/** An icon of a bar such as the player's. Its circle is wider than its row is tall. */
		barred?: boolean;
		/** A line of a list, which keeps the theme's radius in place of round ends. */
		row?: boolean;
		/** Quiets the fill of a secondary button that lies wide or often on the page. */
		quiet?: boolean;
		/** Hovers with a white tint over a blur, for a button that floats over a picture. */
		frosted?: boolean;
		tint?: string;
		/** A colour of the button's own in place of the variant's, with the one it hovers and presses with. */
		fill?: string;
		fillHover?: string;
		selected?: boolean;
		/** Whether what the button opens is showing, which also keeps its tooltip away. */
		expanded?: boolean;
		disabled?: boolean;
		/** A square of this many pixels, for the title bar's buttons. */
		size?: number;
		trailing?: string;
		wide?: boolean;
		/** Every label the button may show, so it keeps the room of the longest one. */
		reserve?: string[];
		/** How a new icon takes the old one's place: popping in over it, fading through it, or at once. */
		swap?: 'pop' | 'blend' | 'snap';
		/** Moves the icon on along a belt towards this side on every click, as the skip buttons do. */
		belt?: 'left' | 'right';
		/** Draws a dot under the icon, marking a mode that is on. */
		indicator?: boolean;
		/** Draws a dot of this colour over the icon's corner, marking something under way. */
		status?: string;
		/** Squares this side, where the button meets the other half of a `SplitButton`. */
		seam?: 'left' | 'right';
		/** Leaves the press to the owner, which shrinks with all its parts. */
		held?: boolean;
		/** The side the tooltip prefers. */
		perch?: Perch;
		/** Turns the icon by this much of a full turn, for an owner that spins it. */
		turn?: number;
		/** The fill the button hovers and presses with in place of the variant's. */
		accent?: string;
		/** Leaves the hover and press without a fill, as the player's heart does. */
		bare?: boolean;
		onclick?: (event: MouseEvent) => void;
	} = $props();

	const looks: Record<string, string> = { outline: 'secondary', filled: 'primary' };

	/** An answer of a dialog is as tall as a text field with a heavier label, and always filled. */
	const large = answering();
	const look = $derived(large && variant === 'ghost' ? 'secondary' : (looks[variant] ?? variant));
	/** Whether the button is an icon and nothing else, which draws as a circle or a square. */
	const lone = $derived(!!icon && !label && !trailing && !row);
	const height = $derived(
		size || (lone && barred ? (small ? 32 : 40) : large ? 36 : small ? 26 : 32)
	);

	/** How many clicks the belt has carried the icon on. */
	let sent = $state(0);

	const enter = (node: Element) => (swap === 'blend' ? blend(node) : popIn(node));
	const leave = (node: Element) => (swap === 'blend' ? blend(node) : popOut(node));

	/** The desktop's press, which a disabled button does not take. */
	const pressable: Action<HTMLElement, boolean> = (node, on) => {
		let handle = on ? press(node) : undefined;
		return {
			update(next: boolean) {
				if (next && !handle) handle = press(node);
				else if (!next && handle) {
					handle.destroy?.();
					handle = undefined;
				}
			},
			destroy() {
				handle?.destroy?.();
			}
		};
	};

	function click(event: MouseEvent) {
		if (belt) sent += 1;
		onclick?.(event);
	}
</script>

{#snippet content()}
	{#if icon}
		<span class="glyph" style:rotate={turn ? `${turn}turn` : undefined}>
			{#if belt}
				{#key sent}
					<span class="icon" in:beltIn={{ side: belt }} out:beltOut={{ side: belt }}
						><Icon name={icon} /></span
					>
				{/key}
			{:else if swap === 'snap'}
				<span class="icon"><Icon name={icon} /></span>
			{:else}
				{#key icon}
					<span class="icon" in:enter out:leave><Icon name={icon} /></span>
				{/key}
			{/if}
		</span>
	{/if}
	{#if label}<Runout text={label} />{/if}
	{#if trailing}<Icon name={trailing} />{/if}
{/snippet}

<button
	type="button"
	class="look-{look} {tint}"
	class:small
	class:large
	class:row
	class:spread={row && !!trailing}
	class:quiet
	class:frosted
	class:blurred={frosted && settings.blur}
	class:selected
	class:lone
	class:hung={lone && barred && !size}
	class:wide
	class:bare
	class:reserving={reserve.length > 0}
	class:seam-left={seam === 'left'}
	class:seam-right={seam === 'right'}
	style:--h="{height}px"
	style:width={size ? `${size}px` : undefined}
	style:padding={size ? '0' : undefined}
	style:--rest={fill || undefined}
	style:--picked={fill || undefined}
	style:--hover={accent || fillHover || fill || undefined}
	style:--active={accent || fillHover || fill || undefined}
	aria-label={name || (!label && title) || undefined}
	aria-pressed={selected || undefined}
	aria-expanded={expanded}
	aria-haspopup={expanded === undefined ? undefined : 'menu'}
	{disabled}
	onclick={click}
	use:pressable={!disabled && !held}
	use:tip={title && title !== label && !disabled && !expanded ? { text: title, perch } : undefined}
>
	{#if reserve.length}
		<span class="content">{@render content()}</span>
		{#each reserve as slot (slot)}
			<span class="slot" aria-hidden="true">
				{#if icon}<span class="glyph"></span>{/if}
				<span>{slot}</span>
				{#if trailing}<span class="glyph"></span>{/if}
			</span>
		{/each}
	{:else}
		{@render content()}
	{/if}
	{#if indicator}<span class="dot"></span>{/if}
	{#if status}<span class="status" style:background={status}></span>{/if}
</button>

<style>
	/* a look sets its fills at rest, hovered, pressed and selected, and the rules under it use them */
	button {
		--rest: transparent;
		--hover: var(--m-secondary-hover);
		--active: var(--m-secondary-active);
		--picked: var(--m-secondary-active);
		--inset: 12px;
		--gap: 6px;
		position: relative;
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: var(--gap);
		height: var(--h);
		padding: 0 var(--inset);
		border: 0;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--rest);
		color: var(--m-foreground);
		font: inherit;
		white-space: nowrap;
		cursor: pointer;
		/* the hover fill comes on at once and fades out once the pointer leaves */
		transition: background-color var(--m-dim, 100ms) var(--m-ease-out-quad, ease-out);
	}

	.small {
		--inset: 8px;
		--gap: 4px;
		font-size: 13px;
	}

	.large {
		--inset: 16px;
		--gap: 8px;
		font-weight: 500;
	}

	.row {
		border-radius: var(--m-round-row);
		corner-shape: var(--m-corner-row);
	}

	.lone {
		width: var(--h);
		padding: 0;
	}

	/* a row keeps its label at one end and what trails it at the other */
	.spread {
		justify-content: space-between;
	}

	/* the circle reaches past the height its row gives the button */
	.hung {
		margin-block: -4px;
	}

	.hung.small {
		margin-block: -3px;
	}

	.wide {
		min-width: 96px;
	}

	.look-ghost.lone {
		--hover: var(--m-control-rest);
		--active: var(--m-control-hover);
		--picked: var(--m-control-hover);
	}

	.look-ghost.quiet {
		--picked: var(--m-control-wide);
	}

	.look-ghost.frosted {
		--hover: color-mix(in srgb, var(--m-overlay-foreground) 14%, transparent);
		--active: color-mix(in srgb, var(--m-overlay-foreground) 24%, transparent);
	}

	.look-secondary {
		--rest: var(--m-control-rest);
		--hover: var(--m-control-hover);
		--active: var(--m-control-active);
		--picked: var(--m-control-active);
	}

	.look-secondary.quiet {
		--rest: var(--m-control-wide);
		--hover: var(--m-control-rest);
		--active: var(--m-control-hover);
	}

	.look-primary {
		--rest: var(--m-primary);
		--hover: var(--m-primary-hover);
		--active: var(--m-primary-hover);
		--picked: var(--m-primary-hover);
		color: var(--m-primary-foreground);
	}

	.look-destructive {
		--rest: var(--m-danger);
		--hover: var(--m-danger-hover);
		--active: var(--m-danger-hover);
		color: var(--m-danger-foreground);
	}

	/* a fill needs a little more room between the label and the round ends */
	.look-secondary:not(.lone),
	.look-primary:not(.lone),
	.look-destructive:not(.lone) {
		padding-inline: calc(var(--inset) + 2px);

		&.small,
		&.large {
			padding-inline: calc(var(--inset) + 1px);
		}
	}

	.muted {
		color: var(--m-muted-foreground);
	}

	.primary {
		color: var(--m-primary);
	}

	.selected {
		background: var(--picked);
	}

	button:hover:not(:disabled) {
		background: var(--hover);
		transition-duration: 0s;
	}

	button:active:not(:disabled) {
		background: var(--active);
	}

	.blurred:hover:not(:disabled) {
		backdrop-filter: blur(8px);
	}

	button.bare,
	button.bare:hover:not(:disabled),
	button.bare:active:not(:disabled) {
		background: none;
		backdrop-filter: none;
	}

	button:disabled {
		color: color-mix(in srgb, var(--m-muted-foreground) 55%, transparent);
		cursor: default;
	}

	.look-secondary:disabled,
	.look-primary:disabled,
	.look-destructive:disabled {
		background: var(--m-control-wide);
		color: color-mix(in srgb, var(--m-muted-foreground) 70%, transparent);
	}

	.seam-left {
		border-top-left-radius: 0;
		border-bottom-left-radius: 0;
	}

	.seam-right {
		border-top-right-radius: 0;
		border-bottom-right-radius: 0;
	}

	.glyph {
		position: relative;
		display: flex;
		flex: none;
		width: 16px;
		height: 16px;
	}

	.icon {
		position: absolute;
		inset: 0;
		display: flex;
	}

	/* every reserved label lies unseen in the one cell, which so takes the width of the longest */
	.reserving {
		display: inline-grid;
	}

	.content,
	.slot {
		display: flex;
		grid-area: 1 / 1;
		min-width: 0;
		align-items: center;
		justify-content: center;
		gap: var(--gap);
	}

	.slot {
		height: 0;
		visibility: hidden;
	}

	/* the desktop's indicator, a dot under the icon in the button's own ink */
	.dot {
		position: absolute;
		bottom: calc((var(--h) - 16px) / 2 - 4px);
		left: 50%;
		width: 3px;
		height: 3px;
		margin-left: -1.5px;
		border-radius: 50%;
		background: currentColor;
	}

	.status {
		position: absolute;
		top: calc((var(--h) - 16px) / 2 - 1.8px);
		left: calc(var(--inset) - 4.8px);
		width: 6px;
		height: 6px;
		border-radius: 50%;
	}

	.lone .status {
		left: calc((var(--h) - 16px) / 2 - 4.8px);
	}
</style>
