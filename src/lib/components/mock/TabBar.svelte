<script lang="ts" generics="T extends string">
	import Segmented from './Segmented.svelte';

	/** A row of tabs over a list on a page, the desktop's `TabBar`. */
	let {
		options,
		chosen,
		label = '',
		onpick
	}: {
		options: { id: T; label: string }[];
		chosen: T;
		/** What screen readers call the bar. */
		label?: string;
		/** Hears of a tab other than the chosen one. */
		onpick: (id: T) => void;
	} = $props();
</script>

<Segmented {options} value={chosen} name={label} onpick={(id) => id !== chosen && onpick(id)} />
