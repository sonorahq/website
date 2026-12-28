/** The search the Search page and a search field in the title bar share, and what a found thing does. */
import { records } from '$lib/mock/album';
import { library } from '$lib/mock/library.svelte';
import { menu } from '$lib/mock/menu.svelte';
import { albumMenu, artistMenu, playlistMenu, trackMenu } from '$lib/mock/menus';
import { player } from '$lib/mock/player.svelte';
import { route } from '$lib/mock/route.svelte';
import { engaged, popularOf, type Hit } from '$lib/mock/screens';
import { opened, startRadio } from '$lib/mock/song';

let typed = $state('');
let query = $state('');
let recent = $state.raw(opened());

/** What stays when the visitor leaves the page and comes back: the field, the search it ran and what was opened from it. */
export const search = {
	/** The field on screen, which the results hand the keyboard back to. */
	field: null as HTMLInputElement | null,
	/** Takes the keyboard from the field down into the results, when the page shows any. */
	walk: null as (() => void) | null,
	get typed() {
		return typed;
	},
	set typed(value: string) {
		typed = value;
		if (!value.trim()) query = '';
	},
	/** The search whose results show. */
	get query() {
		return query;
	},
	get recent() {
		return recent;
	},
	/** Runs a search and shows its results, on the Search page wherever it is asked from. */
	ask(text: string) {
		if (!text.trim()) return;
		query = text.trim();
		route.go({ screen: 'search' });
	},
	remember(hit: Hit) {
		recent = [hit, ...recent.filter((past) => past.id !== hit.id)];
	},
	forget(hit: Hit) {
		recent = recent.filter((past) => past.id !== hit.id);
	}
};

const idOf = (hit: Hit) => hit.to?.id ?? hit.track?.id ?? '';

/** Whether a hit is what plays. */
export const running = (hit: Hit) =>
	hit.track ? player.id === hit.track.id : engaged(hit.title, hit.kind);

/** Pauses or resumes the song playing, starts the radio of any other, and opens the page of anything else. */
export function openHit(hit: Hit) {
	search.remember(hit);
	if (!hit.track) {
		if (hit.to) route.go(hit.to);
	} else if (player.id === hit.track.id) player.toggle();
	else startRadio(hit.track.title, [hit.track]);
}

/** Plays an album, a playlist or an artist from its first song, or pauses what plays from it. */
export function playHit(hit: Hit) {
	if (hit.track) return openHit(hit);
	if (running(hit)) return player.toggle();
	const id = idOf(hit);
	const songs =
		hit.kind === 'Album'
			? records.get(id)
			: hit.kind === 'Artist'
				? popularOf(id)
				: library.list(id)?.tracks;
	player.play(
		(songs ?? []).map((track) => track.id),
		hit.title,
		hit.kind
	);
}

export function queueHit(hit: Hit) {
	if (!hit.track) return;
	search.remember(hit);
	player.enqueue([hit.track.id], 'end');
}

export function hitMenu(event: MouseEvent, hit: Hit) {
	const id = idOf(hit);
	menu.at(event, hit.id, () => {
		if (hit.track) return trackMenu(hit.track);
		if (hit.kind === 'Album') return albumMenu(id);
		return hit.kind === 'Artist' ? artistMenu(id) : playlistMenu(id);
	});
}
