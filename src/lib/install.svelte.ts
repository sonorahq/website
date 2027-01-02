import { detectPlatform, type Platform } from '$lib/data/platforms';

let chosen = $state<Platform['id']>('windows');

/** The system the download section shows. Links elsewhere on the page set it before they scroll there. */
export const install = {
	get chosen() {
		return chosen;
	},
	choose(id: Platform['id']) {
		chosen = id;
	},
	/** Picks the visitor's own system. */
	detect() {
		chosen = detectPlatform();
	}
};
