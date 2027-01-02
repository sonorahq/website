<script lang="ts">
	import { install } from '$lib/install.svelte';
	import { reveal } from '$lib/reveal';
	import Mark from './Mark.svelte';
	import Phone from './phone/Phone.svelte';
	import PhoneList from './phone/PhoneList.svelte';
	import PhoneLyrics from './phone/PhoneLyrics.svelte';

	let row = $state<HTMLElement | null>(null);

	// where the phones scroll sideways, the one in the middle comes first
	$effect(() => {
		if (row) row.scrollLeft = (row.scrollWidth - row.clientWidth) / 2;
	});
</script>

<section id="mobile" class="section mobile">
	<div class="head page" use:reveal>
		<h2>Sonora for iPhone<br />and Android</h2>
		<div class="get">
			<a class="btn btn-solid" href="#steps" onclick={() => install.choose('ios')}>
				<Mark name="apple" size={17} />
				Get for iPhone
			</a>
			<a class="btn btn-solid" href="#steps" onclick={() => install.choose('android')}>
				<Mark name="android" size={18} />
				Get for Android
			</a>
		</div>
	</div>

	<div class="row" bind:this={row}>
		<div class="side left">
			<Phone kind="android"><PhoneList of="album" kind="android" /></Phone>
		</div>
		<div class="middle">
			<Phone kind="ios"><PhoneLyrics /></Phone>
		</div>
		<div class="side right">
			<Phone kind="ios"><PhoneList of="artist" kind="ios" /></Phone>
		</div>
	</div>
</section>

<style>
	.mobile {
		padding: 150px 0 130px;
	}

	.head {
		display: flex;
		flex-direction: column;
		align-items: center;
		text-align: center;
	}

	h2 {
		font-size: clamp(36px, 5vw, 64px);
		line-height: 1.04;
		letter-spacing: -0.045em;
	}

	.get {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 10px;
		margin-top: 30px;
	}

	.row {
		--phone: 0.82;
		display: flex;
		align-items: flex-start;
		justify-content: center;
		gap: clamp(16px, 3vw, 44px);
		margin-top: 72px;
	}

	.side {
		margin-top: 84px;
	}

	@media (max-width: 1180px) {
		.row {
			--phone: 0.68;
		}
	}

	@media (max-width: 940px) {
		.mobile {
			padding: 88px 0 72px;
		}

		.row {
			--phone: 0.7;
			justify-content: flex-start;
			margin-top: 44px;
			padding: 0 calc(50% - 143px) 48px;
			overflow-x: auto;
			scroll-snap-type: x mandatory;
			scrollbar-width: none;
		}

		.row > * {
			margin-top: 0;
			scroll-snap-align: center;
		}
	}
</style>
