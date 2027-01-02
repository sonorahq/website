<script lang="ts">
	import { onMount } from 'svelte';
	import { fade, fly } from 'svelte/transition';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { repo } from '$lib/data/links';
	import Logo from './Logo.svelte';
	import Mark from './Mark.svelte';

	let { stars = null }: { stars?: number | null } = $props();

	let live = $state(null);
	let open = $state(false);
	let header = $state<HTMLElement | null>(null);
	let duration = $state(200);
	let scrolled = $state(0);

	/** Prefix for the home page anchors, so they still resolve from other routes. */
	const home = $derived(page.url.pathname === '/' ? '' : '/');

	/** Site links shared by the inline nav and the narrow screen menu. */
	const links = $derived([
		{ href: `${home}#mobile`, label: 'Mobile' },
		{ href: `${home}#sonors`, label: 'sono.rs' },
		{ href: `${home}#about`, label: 'Features' },
		{ href: '/docs', label: 'Docs' },
		{ href: '/themes', label: 'Themes' },
		{ href: '/faq', label: 'FAQ' },
		{ href: '/changelog', label: 'Changelog' }
	]);

	const label = $derived.by(() => {
		const count = live ?? stars;
		if (count === null) return null;
		if (count < 1000) return String(count);
		return (count / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
	});

	afterNavigate(() => (open = false));

	onMount(async () => {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) duration = 0;

		try {
			const res = await fetch('https://api.github.com/repos/sonorahq/sonora');
			if (res.ok) live = (await res.json()).stargazers_count;
		} catch {
			live = null;
		}
	});
</script>

<svelte:window
	bind:scrollY={scrolled}
	onkeydown={(event) => {
		if (open && event.key === 'Escape') open = false;
	}}
	onclick={(event) => {
		if (open && header && !event.composedPath().includes(header)) open = false;
	}}
	onscroll={() => {
		// the menu hangs off the header, which scrolls away with every page but the home one
		if (open && home && scrollY > 0) open = false;
	}}
/>

<div class="slot"></div>

<header bind:this={header} class:stays={!home} class:lifted={scrolled > 24} class:open>
	{#if !home}
		<div class="veil" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
	{/if}
	<div class="bar">
		<a href="{home}#top" class="brand">
			<Logo size={22} />
			<span>Sonora</span>
		</a>
		<nav class="links">
			{#each links as link (link.label)}
				<a href={link.href}>
					{link.label}
				</a>
			{/each}
		</nav>

		<div class="right">
			<a href={repo} class="star">
				<Mark name="github" />
				GitHub
				{#if label}
					<span class="count">{label}</span>
				{/if}
			</a>
			<a href="{home}#steps" class="download">Download</a>
			<button
				type="button"
				class="toggle"
				aria-label={open ? 'Close menu' : 'Open menu'}
				aria-expanded={open}
				aria-controls="menu"
				onclick={() => (open = !open)}
			>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					{#if open}
						<path d="M6 6l12 12" />
						<path d="M18 6L6 18" />
					{:else}
						<path d="M4 7h16" />
						<path d="M4 12h16" />
						<path d="M4 17h16" />
					{/if}
				</svg>
			</button>
		</div>
	</div>

	{#if open}
		<nav id="menu" class="menu" aria-label="Menu" transition:fly={{ y: -8, duration }}>
			{#each links as link (link.label)}
				<a href={link.href} onclick={() => (open = false)}>
					{link.label}
				</a>
			{/each}
			<a href={repo} class="repo" onclick={() => (open = false)}>
				<Mark name="github" />
				GitHub
				{#if label}
					<span class="count">{label}</span>
				{/if}
			</a>
		</nav>
	{/if}
</header>

{#if open}
	<div class="scrim" transition:fade={{ duration }}></div>
{/if}

<style>
	/* Holds the header's place in the flow, since the header itself is laid over the top of the page. */
	.slot {
		height: var(--header);
	}

	header {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		z-index: 200;
		height: var(--header);
	}

	.stays {
		position: fixed;
	}

	/*
	 * Blurs what scrolls under the links, fully behind them and ever less below, so it has no edge. Each
	 * layer is solid where a stronger one fades out, or the sharp page would show through the blur.
	 */
	.veil i {
		position: absolute;
		inset: 0 0 auto;
		z-index: -1;
		pointer-events: none;
		opacity: 0;
		transition: opacity 0.25s ease;
	}

	/* each layer fades by itself, since a see-through parent would leave them nothing to blur */
	.lifted .veil i {
		opacity: 1;
	}

	.veil i:nth-child(1) {
		height: 92px;
		backdrop-filter: blur(3px);
		mask-image: linear-gradient(#000 82%, transparent);
	}

	.veil i:nth-child(2) {
		height: 80px;
		backdrop-filter: blur(8px);
		mask-image: linear-gradient(#000 80%, transparent);
	}

	.veil i:nth-child(3) {
		height: 68px;
		backdrop-filter: blur(24px);
		mask-image: linear-gradient(#000 76%, transparent);
	}

	/* the page's own colour, so over a plain section the header is not there at all */
	.veil i:nth-child(4) {
		height: 92px;
		background: var(--bg);
		mask-image: linear-gradient(
			rgb(0 0 0 / 0.55),
			rgb(0 0 0 / 0.46) 40%,
			rgb(0 0 0 / 0.22) 68%,
			rgb(0 0 0 / 0.05) 90%,
			transparent
		);
	}

	.bar {
		height: 100%;
		max-width: var(--page);
		margin: 0 auto;
		display: grid;
		grid-template-columns: 1fr auto 1fr;
		align-items: center;
		gap: 20px;
		padding-inline: var(--gutter);
	}

	.right {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 10px;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 9px;
		width: fit-content;
		font-size: 16px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}

	.links {
		display: flex;
		font-size: 14px;
		font-weight: 500;
		color: color-mix(in srgb, var(--fg) 92%, transparent);
	}

	.links a {
		padding: 8px 13px;
		transition: color 0.18s ease;
	}

	nav a:hover,
	.star:hover {
		color: var(--fg);
	}

	.star {
		height: var(--control);
		display: flex;
		align-items: center;
		gap: 8px;
		padding: 0 8px;
		font-size: 14px;
		color: color-mix(in srgb, var(--fg) 88%, transparent);
	}

	.count {
		color: color-mix(in srgb, var(--fg) 84%, transparent);
	}

	.star:hover .count {
		color: var(--muted-fg);
	}

	.download {
		height: var(--control);
		display: flex;
		align-items: center;
		padding: 0 14px;
		border-radius: 999px;
		background: var(--fg);
		color: var(--bg);
		font-size: 13px;
		font-weight: 500;
	}

	.download:hover {
		background: color-mix(in srgb, var(--fg) 86%, transparent);
	}

	.toggle {
		width: 36px;
		height: 36px;
		display: none;
		align-items: center;
		justify-content: center;
		border: 1px solid var(--border);
		border-radius: var(--radius);
		color: var(--muted-fg);
	}

	.toggle:hover,
	.toggle[aria-expanded='true'] {
		background: var(--secondary);
		color: var(--fg);
	}

	.toggle svg {
		width: 16px;
		height: 16px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: round;
	}

	.menu {
		position: absolute;
		top: 100%;
		left: 0;
		right: 0;
		display: none;
		flex-direction: column;
		padding: 8px var(--gutter) 16px;
		border-bottom: 1px solid var(--line);
		background: var(--bg);
		box-shadow: var(--shadow);
		max-height: calc(100dvh - var(--header));
		overflow-y: auto;
	}

	.menu a {
		display: flex;
		align-items: center;
		gap: 10px;
		padding: 12px 0;
		border-bottom: 1px solid var(--line);
		font-size: 15px;
		color: var(--muted-fg);
	}

	.menu a:last-child {
		border-bottom: none;
	}

	.menu .count {
		margin-left: auto;
		padding-left: 0;
		border-left: none;
	}

	.scrim {
		position: fixed;
		inset: var(--header) 0 0;
		z-index: 199;
		display: none;
		background: rgb(0 0 0 / 0.4);
		backdrop-filter: blur(8px);
	}

	@media (max-width: 1080px) {
		.star {
			display: none;
		}
	}

	@media (max-width: 900px) {
		.scrim {
			display: block;
		}

		.bar {
			grid-template-columns: 1fr auto;
		}

		.links,
		.star {
			display: none;
		}

		.toggle,
		.menu {
			display: flex;
		}

		/* joins the bar and the menu into one surface */
		.open {
			background: var(--bg);
		}

		.open .veil {
			display: none;
		}
	}
</style>
