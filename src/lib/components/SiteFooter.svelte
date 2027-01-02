<script lang="ts">
	import { page } from '$app/state';
	import { android, discord, ios, matrix, repo, signingPolicy, sonors } from '$lib/data/links';
	import Logo from './Logo.svelte';

	/** Prefix for the home page anchors, so they still resolve from other routes. */
	const home = $derived(page.url.pathname === '/' ? '' : '/');
</script>

<footer class="section">
	<div class="page">
		<div class="card">
			<div class="cols">
				<div class="about">
					<a href="{home}#top" class="brand">
						<Logo size={18} />
						<span>Sonora</span>
					</a>
					<p>A native, familiar music streaming client.</p>
				</div>

				<div class="links">
					<div>
						<h3>Apps</h3>
						<a href="{home}#steps">Desktop</a>
						<a href="{home}#mobile">iPhone</a>
						<a href="{home}#mobile">Android</a>
						<a href={sonors}>sono.rs</a>
					</div>
					<div>
						<h3>Help</h3>
						<a href="/docs">Docs</a>
						<a href="/faq">FAQ</a>
						<a href="/themes">Themes</a>
						<a href="/changelog">Changelog</a>
					</div>
					<div>
						<h3>Source</h3>
						<a href={repo}>Desktop</a>
						<a href={ios}>iPhone</a>
						<a href={android}>Android</a>
						<a href="https://github.com/sonorahq/sono.rs">sono.rs</a>
					</div>
					<div>
						<h3>Project</h3>
						<a href="{repo}/blob/main/.github/CONTRIBUTING.md">Contributing</a>
						<a href="/docs/ai">AI</a>
						<a href="{repo}/blob/main/README.md#translations">Translations</a>
					</div>
					<div>
						<h3>Talk</h3>
						<a href={discord}>Discord</a>
						<a href={matrix}>Matrix</a>
						<a href="{repo}/issues">Issues</a>
					</div>
					<div>
						<h3>Legal</h3>
						<a href="{repo}/blob/main/COPYING">License</a>
						<a href="{repo}/blob/main/docs/PRIVACY.md">Privacy</a>
						<a href={signingPolicy}>Code signing policy</a>
						<a href="{repo}/blob/main/docs/THIRD-PARTY.md">Third-party notices</a>
					</div>
				</div>
			</div>

			<div class="legal">
				<p>
					Sonora is free software under the GNU General Public License, version 3 or later. It is an
					unofficial client and is not affiliated with, endorsed by or sponsored by any of the music
					services it supports.
				</p>
				{#if !home}
					<p>
						The preview on this page plays public domain recordings with public domain lyrics. Its
						covers are public domain paintings from Wikimedia Commons.
					</p>
				{/if}
			</div>
		</div>
	</div>
</footer>

<style>
	.page {
		padding-top: 48px;
		padding-bottom: 48px;
	}

	.card {
		padding: 36px;
		border: 1px solid var(--border);
		border-radius: 24px;
		background: color-mix(in srgb, var(--card) 74%, transparent);
		backdrop-filter: blur(30px) saturate(1.3);
	}

	.cols {
		display: flex;
		justify-content: space-between;
		gap: 48px;
		flex-wrap: wrap;
	}

	.about {
		display: flex;
		flex-direction: column;
		gap: 12px;
		max-width: 280px;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 9px;
		font-size: 14px;
		font-weight: 600;
		letter-spacing: -0.02em;
	}

	.about p {
		font-size: 13px;
		line-height: 1.6;
		color: var(--muted-fg);
	}

	.links {
		display: flex;
		gap: 56px;
		flex-wrap: wrap;
	}

	.links > div {
		display: flex;
		flex-direction: column;
		gap: 10px;
		font-size: 13px;
		color: var(--muted-fg);
	}

	.links a:hover {
		color: var(--fg);
	}

	h3 {
		margin: 0 0 4px;
		font-size: 12px;
		font-weight: 600;
		color: var(--muted-fg);
	}

	.legal {
		display: flex;
		flex-direction: column;
		gap: 10px;
		margin-top: 48px;
		padding-top: 20px;
		border-top: 1px solid var(--line);
	}

	.legal p {
		max-width: 72ch;
		font-size: 12.5px;
		line-height: 1.6;
		color: var(--dim);
		text-wrap: pretty;
	}

	@media (max-width: 900px) {
		.page {
			padding-top: 36px;
			padding-bottom: 20px;
		}

		.card {
			margin-inline: -8px;
			padding: 26px 20px;
		}

		.links {
			gap: 32px;
		}

		.legal {
			margin-top: 36px;
		}
	}
</style>
