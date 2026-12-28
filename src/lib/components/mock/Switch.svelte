<script lang="ts">
	/**
	 * The desktop's switch: a track 22 by 39 pixels with a 16 pixel thumb that travels across
	 * and changes colour over `CONTROL`, its track lit the moment the pointer reaches it and
	 * dimming over `DIM` once it leaves. A disabled switch fades and ignores the pointer.
	 */
	let {
		checked = false,
		onchange = undefined,
		label = '',
		disabled = false
	}: {
		checked?: boolean;
		onchange?: (value: boolean) => void;
		label?: string;
		disabled?: boolean;
	} = $props();
</script>

<button
	type="button"
	class="switch"
	class:on={checked}
	role="switch"
	aria-checked={checked}
	aria-label={label}
	{disabled}
	onclick={(event) => {
		event.stopPropagation();
		onchange?.(!checked);
	}}
>
	<span class="thumb"></span>
</button>

<style>
	.switch {
		display: flex;
		flex: none;
		align-items: center;
		width: 39px;
		height: 22px;
		padding: 2px;
		border: 1px solid var(--m-border);
		border-radius: 11px;
		background: var(--m-control-wide);
		cursor: pointer;
		transition:
			background-color var(--m-dim) var(--m-ease-out-quad),
			border-color var(--m-control) var(--m-ease-in-out);
	}

	.switch.on {
		border-color: var(--m-primary);
		background: var(--m-primary);
	}

	.switch:hover:not(:disabled) {
		background: var(--m-secondary-hover);
		transition-duration: 0s, var(--m-control);
	}

	.switch.on:hover:not(:disabled) {
		background: var(--m-primary-hover);
	}

	.switch:disabled {
		opacity: 0.4;
		cursor: default;
	}

	.thumb {
		width: 16px;
		height: 16px;
		flex: none;
		border-radius: 8px;
		background: var(--m-muted-foreground);
		transition:
			margin-left var(--m-control) var(--m-ease-in-out),
			background-color var(--m-control) var(--m-ease-in-out);
	}

	.switch.on .thumb {
		margin-left: 17px;
		background: var(--m-primary-foreground);
	}
</style>
