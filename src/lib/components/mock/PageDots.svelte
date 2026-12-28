<script module lang="ts">
	const DOT = 6;
	const GAP = 6;
	/** How long the dot of the page shown stretches. */
	const PILL = 20;
	/** How many dots show at once before the row slides along. */
	const SHOWN = 7;
	/** The sizes of the last two dots at an end with more pages past it. */
	const TAPER = [0.5, 0.75];

	const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);

	/** How large a dot `place` steps in from an end draws while `waiting` pages lie past that end. */
	function taper(place: number, waiting: number) {
		const steps = [0, ...TAPER, 1];
		const along = clamp(place + 1, 0, steps.length - 1);
		const low = Math.min(Math.floor(along), steps.length - 2);
		const size = steps[low] + (steps[low + 1] - steps[low]) * (along - low);
		return 1 - (1 - size) * clamp(waiting, 0, 1);
	}
</script>

<script lang="ts">
	/**
	 * A dot for each page of a deck, the desktop's `PageDots`. The dot of the page shown is a pill,
	 * and with more pages than fit the row slides along under it.
	 */
	let {
		pages,
		at = 0,
		label = '',
		onpick
	}: {
		pages: number;
		/** The page the deck stands on, by fractions as it moves between two. */
		at?: number;
		/** What screen readers hear the pages belong to. */
		label?: string;
		onpick: (page: number) => void;
	} = $props();

	const shown = $derived(Math.min(pages, SHOWN));
	const slid = $derived(clamp(at - (SHOWN - 1) / 2, 0, Math.max(pages - SHOWN, 0)));
	const after = $derived(Math.max(pages - SHOWN, 0) - slid);
	const dots = $derived(
		Array.from({ length: pages }, (_, page) => {
			const slot = page - slid;
			const stretch = Math.max(1 - Math.abs(page - at), 0);
			const scale = Math.min(taper(slot, slid), taper(shown - 1 - slot, after));
			const pushed = clamp(page - at, 0, 1);
			return {
				page,
				stretch,
				scale,
				left: (DOT + GAP) * slot + (PILL - DOT) * pushed,
				width: DOT + (PILL - DOT) * stretch
			};
		}).filter((dot) => dot.scale > 0.01)
	);
</script>

<div
	class="dots"
	role="tablist"
	aria-label={label ? `Pages of ${label}` : 'Pages'}
	style:width="{shown * DOT + (shown - 1) * GAP + PILL - DOT}px"
>
	{#each dots as dot (dot.page)}
		<button
			type="button"
			role="tab"
			aria-label="Page {dot.page + 1} of {pages}"
			aria-selected={Math.round(at) === dot.page}
			style:left="{dot.left - GAP / 2}px"
			style:width="{dot.width + GAP}px"
			onclick={() => onpick(dot.page)}
		>
			<span
				style:width="{dot.width * dot.scale}px"
				style:height="{DOT * dot.scale}px"
				style:--lit="{dot.stretch * 100}%"
			></span>
		</button>
	{/each}
</div>

<style>
	.dots {
		position: relative;
		flex: none;
		height: 26px;
	}

	button {
		position: absolute;
		top: 0;
		bottom: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
	}

	span {
		--quiet: 30%;
		flex: none;
		border-radius: 3px;
		background: color-mix(
			in srgb,
			var(--m-foreground) var(--lit),
			color-mix(in srgb, var(--m-foreground) var(--quiet), transparent)
		);
	}

	button:hover span {
		--quiet: 60%;
	}
</style>
