<script lang="ts">
	import { discord, matrix, repo } from '$lib/data/links';
</script>

<svelte:head>
	<title>Getting help · Sonora docs</title>
</svelte:head>

<h1>Getting help</h1>
<p class="summary">
	Ask questions in the chat and report bugs on GitHub. The <a href="/faq">FAQ</a> may already have the
	answer.
</p>

<h2 id="chat">Chat</h2>
<p>
	Join us on <a href={discord}>Discord</a> or the bridged <a href={matrix}>Matrix</a> space.
</p>

<h2 id="bugs">Reporting a bug</h2>
<p>
	Check the <a href="{repo}/issues">existing issues</a> and make sure you're on the latest release.
	Then <a href="{repo}/issues/new/choose">open an issue</a> and paste the end of the
	<a href="/docs/logs">log</a> as text.
</p>

<h2 id="features">Asking for a feature</h2>
<p>
	Read the <a href="/docs/vision">Vision</a> first to see whether your idea fits, then open a
	<a href="{repo}/issues/new/choose">feature request</a> that starts with the problem you want solved.
</p>
