<script lang="ts">
	import type { Action } from 'svelte/action';
	import { press } from '$lib/mock/motion';
	import { belt as beltIn, beltOut, blend, popIn, popOut } from '$lib/mock/chrome-motion';
	import Icon from './Icon.svelte';

	let {
		icon = '',
		label = '',
		title = '',
		variant = 'ghost',
		small = false,
		tint = '',
		selected = false,
		disabled = false,
		size = 0,
		trailing = '',
		wide = false,
		swap = 'pop',
		belt = undefined,
		indicator = false,
		turn = 0,
		accent = '',
		bare = false,
		onclick = undefined
	}: {
		icon?: string;
		label?: string;
		title?: string;
		variant?: string;
		small?: boolean;
		tint?: string;
		selected?: boolean;
		disabled?: boolean;
		/** A square of this many pixels, for the title bar's buttons. */
		size?: number;
		trailing?: string;
		wide?: boolean;
		/** How a new icon takes the old one's place: popping in over it, fading through it, or at once. */
		swap?: 'pop' | 'blend' | 'snap';
		/** Moves the icon on along a belt towards this side on every click, as the skip buttons do. */
		belt?: 'left' | 'right';
		/** Draws a dot under the icon, marking a mode that is on. */
		indicator?: boolean;
		/** Turns the icon by this much of a full turn, for an owner that spins it. */
		turn?: number;
		/** The fill the button hovers and presses with in place of the secondary one. */
		accent?: string;
		/** Leaves the hover and press without a fill, as the player's heart does. */
		bare?: boolean;
		onclick?: (event: MouseEvent) => void;
	} = $props();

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

<button
	type="button"
	class="{variant} {tint}"
	class:small
	class:selected
	class:squared={!label}
	class:wide
	class:bare
	style:width={size ? `${size}px` : undefined}
	style:height={size ? `${size}px` : undefined}
	style:padding={size ? '0' : undefined}
	style:--accent={accent || undefined}
	aria-label={title}
	aria-pressed={selected || undefined}
	{disabled}
	onclick={click}
	use:pressable={!disabled}
>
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
	{#if label}<span class="label">{label}</span>{/if}
	{#if trailing}<Icon name={trailing} />{/if}
	{#if indicator}<span class="dot"></span>{/if}
</button>

<style>
	button {
		position: relative;
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 6px;
		height: 32px;
		padding: 0 12px;
		border: 0;
		border-radius: var(--m-radius);
		background: none;
		color: var(--m-foreground);
		font: inherit;
		cursor: pointer;
		/* the hover fill comes on at once and fades out once the pointer leaves */
		transition: background-color var(--m-dim, 100ms) var(--m-ease-out-quad, ease-out);
	}

	button:hover {
		transition-duration: 0s;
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

	.label {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.small {
		height: 26px;
		gap: 4px;
		padding: 0 8px;
		font-size: 12.88px;
	}

	.squared {
		width: 40px;
	}

	.wide {
		min-width: 96px;
	}

	.small.squared {
		width: 32px;
	}

	.muted {
		color: var(--m-muted-foreground);
	}

	.primary {
		color: var(--m-primary);
	}

	button:disabled {
		color: color-mix(in srgb, var(--m-muted-foreground) 55%, transparent);
		cursor: default;
	}

	.selected {
		background: var(--m-secondary-active);
	}

	.ghost:hover:not(:disabled),
	.outline:hover:not(:disabled) {
		background: var(--accent, var(--m-secondary-hover));
	}

	.ghost:active:not(:disabled),
	.outline:active:not(:disabled) {
		background: var(--accent, var(--m-secondary-active));
	}

	.bare.bare {
		background: none;
	}

	.outline {
		border: 1px solid var(--m-border);
	}

	.filled {
		background: var(--m-primary);
		color: var(--m-primary-foreground);
	}

	.destructive {
		background: var(--m-danger);
		color: var(--m-danger-foreground);
	}

	.destructive:hover {
		background: var(--m-danger-hover);
	}

	.filled:hover {
		background: var(--m-primary-hover);
	}

	/* the desktop's indicator, a dot under the icon in the button's own ink */
	.dot {
		position: absolute;
		bottom: 1px;
		left: 50%;
		width: 3px;
		height: 3px;
		margin-left: -1.5px;
		border-radius: 50%;
		background: currentColor;
	}
</style>
