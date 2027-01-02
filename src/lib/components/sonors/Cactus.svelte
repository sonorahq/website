<script lang="ts">
	/** The sono.rs logo. `size` is its height. */
	let { size = 28 }: { size?: number } = $props();
</script>

<svg
	width={(size * 24) / 28}
	height={size}
	viewBox="0 0 24 28"
	fill="none"
	stroke="currentColor"
	stroke-width="4.8"
	stroke-linecap="round"
	aria-hidden="true"
>
	<path
		d="M8 4a4 4 0 0 1 8 0v23.3a.7.7 0 0 1-.7.7H8.7a.7.7 0 0 1-.7-.7Z"
		fill="currentColor"
		stroke="none"
	/>
	<path d="M12 18.4H6a3.6 3.6 0 0 1-3.6-3.6V11M12 14.4h6a3.6 3.6 0 0 0 3.6-3.6V7" />
</svg>

<style>
	svg {
		flex: none;
		overflow: visible;
	}
</style>
