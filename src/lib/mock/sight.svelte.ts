let seen = $state(true);
let awake = $state(true);

/** The watched windows and whether each is on the screen. */
const watched = new Map<Element, boolean>();

const look = () => (awake = !document.hidden);
const tally = () => (seen = !watched.size || [...watched.values()].some(Boolean));

/** Calls `report` whenever `node` comes onto the screen or leaves it, until the returned function runs. */
export function spot(node: Element, report: (shown: boolean) => void): () => void {
	const watcher = new IntersectionObserver((entries) =>
		report(entries[entries.length - 1].isIntersecting)
	);
	watcher.observe(node);
	return () => watcher.disconnect();
}

/** Whether the visitor can see any window of the mock now. Its loops and clocks rest while they cannot. */
export const sight = {
	get seen() {
		return seen && awake;
	},

	/** Follows whether `node` is on the screen and its tab in front, until the returned function runs. Several windows can be watched at once. */
	watch(node: Element): () => void {
		if (!watched.size) document.addEventListener('visibilitychange', look);
		look();
		watched.set(node, true);
		const stop = spot(node, (shown) => {
			watched.set(node, shown);
			tally();
		});
		return () => {
			stop();
			watched.delete(node);
			if (!watched.size) {
				document.removeEventListener('visibilitychange', look);
				awake = true;
			}
			tally();
		};
	}
};
