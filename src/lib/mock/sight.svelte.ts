let shown = $state(true);
let awake = $state(true);

/** Whether the visitor can see the window now. Its loops and clocks rest while they cannot. */
export const sight = {
	get seen() {
		return shown && awake;
	},

	/** Follows whether `node` is on the screen and its tab in front, until the returned function runs. */
	watch(node: Element): () => void {
		const look = () => (awake = !document.hidden);
		look();
		document.addEventListener('visibilitychange', look);
		const watcher = new IntersectionObserver((entries) => {
			shown = entries[entries.length - 1].isIntersecting;
		});
		watcher.observe(node);
		return () => {
			document.removeEventListener('visibilitychange', look);
			watcher.disconnect();
			shown = true;
			awake = true;
		};
	}
};
