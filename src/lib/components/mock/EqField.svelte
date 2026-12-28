<script lang="ts">
	/**
	 * One of the equalizer's compact number fields, as the desktop's `Input` with `compact`,
	 * `align_end` and a unit `suffix`: 26 pixels tall, its number against its end and the unit
	 * muted inside. Enter or leaving the field commits what it holds, Escape puts it back, and a
	 * value `oncommit` refuses is put back too. The focus ring grows out of the edge over CONTROL.
	 */
	let {
		value,
		suffix,
		label,
		oncommit
	}: {
		/** What the field shows for the playing curve, rewritten whenever that changes. */
		value: string;
		suffix: string;
		label: string;
		/** Applies the typed number. Returns false when the model refuses it. */
		oncommit: (number: number) => boolean;
	} = $props();

	let text = $state('');
	let field = $state<HTMLInputElement | null>(null);

	$effect.pre(() => {
		text = value;
	});

	function commit() {
		const typed = text.trim();
		if (typed === value) return;
		const number = Number(typed.replace(',', '.'));
		if (!typed || !Number.isFinite(number) || !oncommit(number)) text = value;
	}
</script>

<label class="field">
	<input
		bind:this={field}
		bind:value={text}
		aria-label={label}
		inputmode="decimal"
		onblur={commit}
		onkeydown={(event) => {
			if (event.key === 'Enter') commit();
			else if (event.key === 'Escape') {
				text = value;
				field?.blur();
			}
		}}
	/>
	<span class="unit">{suffix}</span>
</label>

<style>
	.field {
		display: flex;
		width: 100%;
		min-width: 0;
		height: 26px;
		align-items: center;
		gap: 7px;
		padding: 0 10.5px 0 14px;
		border: 1px solid transparent;
		border-radius: var(--m-capsule);
		corner-shape: var(--m-corner-capsule);
		background: var(--m-control-wide);
		box-shadow: 0 0 0 0 transparent;
		cursor: text;
		transition:
			border-color var(--m-control) var(--m-ease-in-out),
			box-shadow var(--m-control) var(--m-ease-in-out);
	}

	.field:focus-within {
		border-color: color-mix(in srgb, var(--m-primary) 60%, transparent);
		box-shadow: 0 0 0 2px color-mix(in srgb, var(--m-primary) 25%, transparent);
	}

	input {
		flex: 1;
		min-width: 0;
		height: 100%;
		padding: 0 0 2px;
		border: 0;
		background: none;
		color: var(--m-foreground);
		font: inherit;
		text-align: right;
		outline: none;
	}

	.unit {
		flex: none;
		font-size: 13px;
		color: var(--m-muted-foreground);
	}
</style>
