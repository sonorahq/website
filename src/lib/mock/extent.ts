import { settings } from './settings.svelte';

/** How large the window draws in its stage, whatever its interface scale. */
export const WINDOW = { width: 1170, height: 730 };

/** The least width a window needs to stand anything beside its page on the right, the desktop's `Room::Wide`. */
export const WIDE = 740;

/**
 * The window's size in its own pixels. The interface scale enlarges those and leaves the window as
 * it is, so a larger scale makes it narrower inside, the way the desktop's zoom does.
 */
export const extent = () => ({
	width: WINDOW.width / settings.interfaceScale,
	height: WINDOW.height / settings.interfaceScale
});
