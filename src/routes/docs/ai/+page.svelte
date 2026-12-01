<svelte:head>
	<title>AI · Sonora docs</title>
</svelte:head>

<h1>How we use AI</h1>
<p>by <a href="https://github.com/nolight132">@nolight132</a>, while listening to Sonora</p>

<h2 id="tl-dr">TL;DR</h2>
<p>
	Most code is written by AI agents. A human decides what to build and chooses the approach, then
	judges the result. We don't read every line. Visual changes are judged by looks and behaviour. We
	take a closer look at changes to the logic, making sure the structure stays the way we intended.
	Our codebase is pleasant to work in, with or without AI.
</p>

<h2 id="what-we-use">What we use</h2>
<p>
	We use frontier models — mainly Claude, but GPT and Gemini models are also used in review loops.
</p>
<p>
	T3 Code is amazing even despite being Electron. If the TL;DR resonated with you, you should give
	it a try (not an ad, it's open source).
</p>
<p>
	We have a dedicated VPS where we run all of our compilation and testing during development. It's
	enough to get around 5 concurrent incremental builds at a decent speed. T3 Code containers are
	also deployed there.
</p>
<p>
	We make use of a number of custom harnesses to test new ideas and iterate on them as quickly as
	possible in order to find the best solutions. For the pace we are at, doing a manual
	<code>cargo run</code> after editing a single line of code simply doesn't cut it.
</p>
<p>
	Instead, a set of shared skills is set up for this environment: for example, <code>gui</code>
	allows the agent to drive the app on its own and iterate on its work before presenting it to the human.
	<code>desk</code> opens a built Sonora on the developer's desktop to test manually.
</p>

<h2 id="how-it-fits-into-the-work">How it fits into the work</h2>
<p>
	Let's take a look at a small example.
	<a href="https://github.com/sonorahq/sonora/pull/1899">#1899</a> addresses an annoying behavior in v0.51.0
	and earlier where resizing one column in a table would affect unrelated ones, instead of just those
	next to it.
</p>
<p>
	Initially, the agent decided to avoid complicating the <code>ColumnSpec</code> struct, rightfully so.
	It ended up with a version that worked, but resizing the window would keep the columns the same size,
	which looked terrible! Of course, I never told the agent to consider window resizing, and promptly redeemed
	myself by doing so.
</p>
<p>
	It's worth mentioning that while the agent was iterating on this change, a discussion was taking
	place under <a href="https://github.com/sonorahq/sonora/issues/1895">#1895</a> linked to that PR. A
	better way forward was established, and additional changes took place in the PR as a result. This is
	why you can see the # column becoming sortable in the same PR, along with the Clock icon change.
</p>
<p>
	Going back to the agent, it took a better approach after trying multiple. To avoid having the
	Length column be resized when the viewport does, it introduced a new <code>rigid</code> field to the
	struct. It was needed because Length shouldn't stretch with the viewport, but you can still drag it
	manually.
</p>
<p>
	The agent verified that reordering works, resizing the window keeps the column the same size, and
	returned to me with images confirming this. I told it to launch the fixed build on my computer,
	verified it myself, and skimmed the diff briefly. For the record, I only read it because an ~80
	line diff seemed too large for this change and because tables have been a personal point of
	struggle for me when initially implementing them.
</p>
<p>
	Of course, this is a very small change in the grand scheme of things, but I hope it gives you a
	glimpse at how we develop Sonora.
</p>

<h2 id="if-you-contribute">If you contribute</h2>
<p>
	First of all, thank you! A lot of progress has been made with the help of external contributors,
	and your interest is what keeps this project going.
</p>
<p>
	AI-written pull requests are welcome. You don't have to disclose the tools you used. What you have
	to do is stand behind the change: run it, check that it does what you intend, and be able to
	answer questions about it.
</p>
<p>
	Visual changes need a screenshot, preferably before and after. Descriptions must be your own words
	unless clearly communicated otherwise. Summaries for trivial changes are fine to generate.
</p>
<p>
	The source of truth for these rules is
	<a href="https://github.com/sonorahq/sonora/blob/main/.github/CONTRIBUTING.md">CONTRIBUTING.md</a>
	in the repo.
</p>
