import { DurableObject } from 'cloudflare:workers';
import { submit, type SubmitEnv } from './submit';
import { visitor } from './visitor';

export { Submissions } from './submit';

/** The parts of the runtime's types this worker uses, since the site does not install them. */
type Env = SubmitEnv & {
	ASSETS: { fetch(request: Request): Promise<Response> };
	DOWNLOADS: { getByName(name: string): Pick<Downloads, 'all' | 'count'> };
};

type Sql = {
	exec(query: string, ...bindings: unknown[]): { toArray(): Record<string, unknown>[] };
};

const RECORD = /^\/api\/themes\/([^/]+)\/download$/;
/** Where the build lists its theme ids. */
const IDS = '/themes/ids.json';

/** The ids of this build's themes once they were read, which another build never shares. */
let ids: Set<string> | undefined;

/**
 * Counts the times each community theme was installed or downloaded, and files themes sent
 * through the submission form as pull requests. The site's pages are static assets, and only `/api/*` reaches this worker.
 */
export default {
	async fetch(request: Request, env: Env): Promise<Response> {
		const url = new URL(request.url);
		if (url.pathname === '/api/themes/submit' && request.method === 'POST') {
			return submit(request, env);
		}

		const counter = env.DOWNLOADS.getByName('themes');

		if (url.pathname === '/api/themes/downloads' && request.method === 'GET') {
			return json(await counter.all(), { 'cache-control': 'public, max-age=60' });
		}

		const match = RECORD.exec(url.pathname);
		if (match && request.method === 'POST') {
			const id = match[1];
			ids ??= await themes(url, env);
			if (!ids.has(id)) return json({ error: 'unknown theme' }, {}, 404);
			const day = new Date().toISOString().slice(0, 10);
			return json({ count: await counter.count(id, await visitor(request, day, id), day) });
		}

		return json({ error: 'not found' }, {}, 404);
	}
};

/** The ids of the themes this build shows, read from its static assets. */
async function themes(url: URL, env: Env): Promise<Set<string>> {
	const res = await env.ASSETS.fetch(new Request(new URL(IDS, url)));
	if (!res.ok) throw new Error(`${IDS}: ${res.status}`);
	return new Set((await res.json()) as string[]);
}

/**
 * Keeps the counts in its own SQLite database. Each visitor counts once per theme a day, known by
 * a hash of the day, their network and the theme, so no address is stored.
 */
export class Downloads extends DurableObject {
	sql: Sql;

	constructor(ctx: { storage: { sql: unknown } }, env: Env) {
		super(ctx, env);
		this.sql = ctx.storage.sql as Sql;
		this.sql.exec(
			'CREATE TABLE IF NOT EXISTS downloads (id TEXT PRIMARY KEY, count INTEGER NOT NULL)'
		);
		this.sql.exec('CREATE TABLE IF NOT EXISTS seen (visitor TEXT PRIMARY KEY, day TEXT NOT NULL)');
	}

	/** Every theme's count by id. A theme nobody took yet is missing. */
	all(): Record<string, number> {
		const rows = this.sql.exec('SELECT id, count FROM downloads').toArray();
		return Object.fromEntries(rows.map((row) => [row.id as string, row.count as number]));
	}

	/**
	 * Counts a download unless `visitor` already took this theme on `day`, and returns the count.
	 * The caller makes sure that there is such a theme.
	 */
	count(id: string, visitor: string, day: string): number {
		this.sql.exec('DELETE FROM seen WHERE day < ?', day);
		const fresh = this.sql
			.exec(
				'INSERT INTO seen (visitor, day) VALUES (?, ?) ON CONFLICT DO NOTHING RETURNING visitor',
				visitor,
				day
			)
			.toArray().length;
		if (!fresh) {
			const known = this.sql.exec('SELECT count FROM downloads WHERE id = ?', id).toArray()[0];
			return (known?.count as number) ?? 0;
		}
		const [row] = this.sql
			.exec(
				'INSERT INTO downloads (id, count) VALUES (?, 1) ON CONFLICT (id) DO UPDATE SET count = count + 1 RETURNING count',
				id
			)
			.toArray();
		return row.count as number;
	}
}

function json(body: unknown, headers: Record<string, string> = {}, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { 'content-type': 'application/json', ...headers }
	});
}
