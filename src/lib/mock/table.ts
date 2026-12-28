/** The columns of the mock's tables and how a table of a given width lays them out. */

/** The desktop's column ranks: the lower a column ranks, the sooner a narrow table drops it. */
export const rank = { spare: 10, nice: 30, handy: 50, useful: 70, essential: 90 } as const;

/**
 * One column of a table, the desktop's `ColumnSpec`. It is `fixed` pixels wide, takes a
 * `fill` share of the room the fixed ones leave, or is the `thumb` of the row's cover.
 */
export type Spec = {
	key: string;
	label: string;
	/** An icon the head draws in place of its label. */
	icon?: string;
	align?: 'left' | 'center' | 'right';
	fixed?: number;
	fill?: number;
	thumb?: boolean;
	/** Whether the column keeps its place and size at the row's start, as the number does. */
	anchored?: boolean;
	sortable?: boolean;
	/** The order the first click sorts in. */
	first?: 'ascending' | 'descending';
	rank: number;
	/** Whether the column stays out until the listener turns it on. */
	optional?: boolean;
	/** Whether the column draws under the title once it is off or the table runs short of room. */
	folds?: boolean;
	/** Whether the column keeps its width as the table widens or narrows. */
	rigid?: boolean;
};

/** A column as the table lays it out, with the folding column it carries under its value. */
export type Resolved = { spec: Spec; width: number; floor: number; carries: Spec | null };

const MIN_FLEX = 96;
const MIN_RIGID = 48;
const MIN_TABLE = 160;
const COMFORT = 164;
/** How many times its usual room the title wants once a column folds under it. */
const STACKED_COMFORT = 2;
export const PADDING = 8;
/** The room a head keeps beside its label for the sort arrow. */
export const SORT_ROOM = 16;
const CUSHION = 1;
/** The cover in a row and the room its column keeps, the desktop's `table_thumb` with padding. */
export const THUMB = 36;

const fills = (spec: Spec) => spec.fill !== undefined;
const natural = (spec: Spec) => (spec.thumb ? THUMB + PADDING * 2 : (spec.fixed ?? 0));
const chrome = (spec: Spec) => PADDING * 2 + (spec.sortable !== false ? SORT_ROOM : 0) + CUSHION;

function floor(spec: Spec, head: number) {
	const bare =
		spec.anchored || spec.thumb
			? natural(spec)
			: fills(spec)
				? MIN_FLEX
				: Math.min(spec.fixed ?? 0, MIN_RIGID);
	return spec.anchored ? bare : Math.max(bare, head + chrome(spec));
}

function comfort(spec: Spec, head: number) {
	const wish = fills(spec) ? COMFORT : natural(spec);
	return Math.max(wish, floor(spec, head));
}

/** The highest ranked filling column left, which a folded column draws under. */
function hostOf(visible: Spec[]) {
	let host: Spec | null = null;
	for (const spec of visible) if (fills(spec) && (!host || spec.rank >= host.rank)) host = spec;
	return host;
}

/**
 * The desktop's `resolve`: drops the lowest ranked columns until the rest fit `room`, folding the
 * artist column under the title first, then spreads the room by each filling column's share.
 */
export function resolve(
	specs: Spec[],
	room: number,
	heads: Map<string, number>,
	blank: Set<string>
): Resolved[] {
	const available = Math.max(room, MIN_TABLE);
	const head = (spec: Spec) => heads.get(spec.key) ?? 0;
	const visible = specs.filter((spec) => !spec.optional && !blank.has(spec.key));
	let folded = specs.find((spec) => spec.folds && spec.optional && !blank.has(spec.key)) ?? null;

	while (visible.filter((spec) => !spec.anchored).length > 1) {
		const host = folded ? hostOf(visible) : null;
		const wanted = (boost: number) =>
			visible.reduce(
				(total, spec) => total + comfort(spec, head(spec)) * (spec === host ? boost : 1),
				0
			);
		const lowest = (eligible: (spec: Spec) => boolean) => {
			let found = -1;
			visible.forEach((spec, at) => {
				if (spec.anchored || !eligible(spec)) return;
				if (found < 0 || spec.rank <= visible[found].rank) found = at;
			});
			return found < 0 ? null : found;
		};
		const crowded =
			host && wanted(STACKED_COMFORT) > available
				? lowest((spec) => fills(spec) && spec !== host)
				: null;
		let evicted = crowded ?? (wanted(1) > available ? lowest(() => true) : null);
		if (evicted === null) break;
		const folding = visible.findIndex((spec) => spec.folds);
		if (folding >= 0 && fills(visible[evicted])) {
			folded = visible[folding];
			evicted = folding;
		}
		visible.splice(evicted, 1);
	}
	const host = folded ? hostOf(visible) : null;

	const settled = visible
		.filter((spec) => !fills(spec))
		.reduce((sum, spec) => sum + natural(spec), 0);
	const free = visible.filter(fills).reduce((sum, spec) => sum + (spec.fill ?? 0), 0);
	const spare = Math.max(available - settled, 0);
	const tracks = visible.map((spec) => {
		const least = floor(spec, head(spec));
		const width = fills(spec) && free > 0 ? spare * ((spec.fill ?? 0) / free) : natural(spec);
		return { spec, width: Math.max(width, least), floor: least };
	});

	const elastic = (spec: Spec) => !spec.anchored && !spec.thumb;
	const flexes = (spec: Spec) => elastic(spec) && !spec.rigid;
	const total = () => tracks.reduce((sum, track) => sum + track.width, 0);
	let excess = total() - available;
	for (const stage of [flexes, elastic]) {
		if (excess <= 0) break;
		const slack = tracks
			.filter((track) => stage(track.spec))
			.reduce((sum, track) => sum + Math.max(track.width - track.floor, 0), 0);
		if (slack <= 0) continue;
		const take = Math.min(excess, slack);
		for (const track of tracks.filter((track) => stage(track.spec))) {
			const share = Math.max(track.width - track.floor, 0) / slack;
			track.width = Math.max(track.width - take * share, track.floor);
		}
		excess -= take;
	}
	// room left with no column to fill it goes to those that flex, by how wide each stands
	const left = available - total();
	const growing = tracks.filter((track) => flexes(track.spec));
	if (left > 0 && free === 0 && growing.length) {
		const wide = growing.reduce((sum, track) => sum + track.width, 0);
		for (const track of growing) track.width += left * (track.width / wide);
	}
	const residual = available - total();
	if (Math.abs(residual) >= 0.01) {
		const takes = (track: (typeof tracks)[number]) =>
			elastic(track.spec) && track.width + residual >= track.floor;
		let last = tracks.findLastIndex((track) => takes(track) && flexes(track.spec));
		if (last < 0) last = tracks.findLastIndex(takes);
		if (last >= 0) tracks[last].width += residual;
	}

	return tracks.map((track) => ({ ...track, carries: track.spec === host ? folded : null }));
}
