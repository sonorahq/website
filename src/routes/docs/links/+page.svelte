<script lang="ts">
	import Code from '$lib/components/docs/Code.svelte';

	const bookmark =
		"javascript:void(location.href='sonora://open?url='+encodeURIComponent(location.href))";
</script>

<svelte:head>
	<title>Opening links · Sonora docs</title>
</svelte:head>

<h1>Opening links</h1>
<p class="summary">Paste a music service link into Sonora's search field to open it.</p>

<h2 id="browser">From your browser</h2>
<p>
	Make a bookmark with this as its address. Clicking it on a music page opens that page in Sonora.
</p>
<Code text={bookmark} />

<h2 id="other-apps">From other apps</h2>
<p>
	Link to <code>sonora://open?url=&lt;encoded-url&gt;</code>, or pass the link to the
	<a href="/docs/command-line">command line</a>.
</p>
<Code text={'sonora "https://music.youtube.com/channel/UCJls2FMEbRYxi28jcuKe2vA"'} />
