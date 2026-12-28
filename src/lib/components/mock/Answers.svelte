<script module lang="ts">
	import { getContext, setContext } from 'svelte';

	const KEY = Symbol('answers');

	/** Whether the buttons made here are the answers of a dialog, which draw large and filled. */
	export const answering = (): boolean => getContext<boolean>(KEY) ?? false;
</script>

<script lang="ts">
	import type { Snippet } from 'svelte';

	/** Makes every `Control` inside one of a dialog's answers. */
	let { children }: { children: Snippet } = $props();

	setContext(KEY, true);
</script>

{@render children()}
