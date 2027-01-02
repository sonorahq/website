import { shelf } from '$lib/mock/album';
import { player } from '$lib/mock/player.svelte';

/** A hue and its strength, with the runner-up that lights a part of the waves. */
type Light = {
	hue: number;
	saturation: number;
	second?: { hue: number; saturation: number };
};

/** The colours the site starts in, deep blue with a teal second light. */
export const DEFAULT_TINT: Light = {
	hue: 222,
	saturation: 0.78,
	second: { hue: 188, saturation: 0.7 }
};

/** The track the mock opens on, which leaves the site in its default colours. */
const first = player.track.id;

export const site = {
	/** The colour the page wears: the default until the mock plays another track, then that cover's. */
	get tint(): Light {
		return player.track.id === first ? DEFAULT_TINT : this.cover;
	},

	/** The colour of the playing cover, which the app and the phones on the page wear. */
	get cover(): Light {
		return shelf.get(player.track.album)?.tint ?? DEFAULT_TINT;
	}
};
