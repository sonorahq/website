/** The short notes over the player bar that confirm what a menu did, the desktop's `Toasts`. */

export type Toast = {
	id: number;
	/** What happened, with `name` in it where it names something. */
	message: string;
	name?: string;
	undo?: () => void;
};

/** How long a note stays, and how many show at once. */
const LINGER = 4000;
const PILE = 3;

let list = $state.raw<Toast[]>([]);
let last = 0;
let timer = 0;
let held = false;

/** Drops the oldest note once it has stood its time, then the next one, unless the pointer rests on them. */
function wind() {
	clearTimeout(timer);
	if (!list.length || held) return;
	timer = window.setTimeout(() => {
		list = list.slice(1);
		wind();
	}, LINGER);
}

export const toasts = {
	/** The notes on show, the newest last. */
	get list() {
		return list;
	},
	show(message: string, { name, undo }: { name?: string; undo?: () => void } = {}) {
		last += 1;
		list = [...list, { id: last, message, name, undo }].slice(-PILE);
		wind();
	},
	dismiss(id: number) {
		list = list.filter((one) => one.id !== id);
		wind();
	},
	/** Keeps the notes while the pointer is on them. */
	hold(on: boolean) {
		held = on;
		wind();
	},
	clear() {
		clearTimeout(timer);
		held = false;
		list = [];
	}
};

/** Copies text and says so. A page served without https has no clipboard of its own, so a field there stands in. */
export async function copyText(text: string, message: string) {
	try {
		await navigator.clipboard.writeText(text);
	} catch {
		const field = document.createElement('textarea');
		field.value = text;
		field.style.cssText = 'position:fixed;opacity:0';
		document.body.append(field);
		field.select();
		const copied = document.execCommand('copy');
		field.remove();
		if (!copied) return;
	}
	toasts.show(message);
}
