<script lang="ts">
	import type { Snippet } from 'svelte';
	import { tip } from '$lib/mock/tip';
	import Icon from './Icon.svelte';

	/**
	 * A setting's label and its control, as the desktop's settings `Row`: at least one list row
	 * tall, the label taking what room the control leaves. `detail` stands behind an info mark
	 * after the label, `warning` behind a red mark before the control, and `status` in muted text
	 * under the label. A `yielding` row lets its control give up width before the label does.
	 */
	let {
		title,
		detail = '',
		warning = '',
		status = '',
		disabled = false,
		yielding = false,
		children
	}: {
		title: string;
		detail?: string;
		warning?: string;
		status?: string;
		disabled?: boolean;
		yielding?: boolean;
		children?: Snippet;
	} = $props();
</script>

<div class="row" class:disabled>
	<div class="text" class:yielding>
		<div class="label">
			<span class="title">{title}</span>
			{#if detail}
				<span class="hint" use:tip={{ text: detail, delay: 0 }} role="img" aria-label={detail}
					><Icon name="info" size={13} /></span
				>
			{/if}
		</div>
		{#if status}<span class="status">{status}</span>{/if}
	</div>
	<div class="control" class:yielding>
		{#if warning}
			<span
				class="hint warning"
				use:tip={{ text: warning, delay: 0 }}
				role="img"
				aria-label={warning}><Icon name="triangle-alert" size={13} /></span
			>
		{/if}
		{@render children?.()}
	</div>
</div>

<style>
	.row {
		display: flex;
		min-height: 52px;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
	}

	.row.disabled {
		color: var(--m-muted-foreground);
	}

	.text {
		display: flex;
		flex: 1;
		min-width: 0;
		flex-direction: column;
		gap: 3.5px;
	}

	.text.yielding {
		flex: none;
	}

	.label {
		display: flex;
		min-width: 0;
		align-items: center;
		gap: 5.25px;
	}

	.title {
		min-width: 0;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.status {
		padding-right: 28px;
		font-size: 12px;
		color: var(--m-muted-foreground);
	}

	.hint {
		display: flex;
		flex: none;
		align-items: center;
		color: var(--m-muted-foreground);
		cursor: default;
	}

	.hint.warning {
		color: var(--m-status-error);
	}

	.control {
		display: flex;
		flex: none;
		align-items: center;
		gap: 7px;
	}

	.control.yielding {
		flex: 1;
		min-width: 0;
		justify-content: flex-end;
	}
</style>
