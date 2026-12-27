/**
 * A visitor of today as a hash of the day, their network and `about`, so no address is stored and
 * nobody can be told apart from one day to the next.
 */
export async function visitor(request: Request, day: string, ...about: string[]): Promise<string> {
	const address = request.headers.get('cf-connecting-ip') ?? '';
	return digest([day, network(address), ...about].join(':'));
}

/**
 * The part of an address that belongs to one customer. That is the whole of an IPv4 address, and
 * the first 64 bits of an IPv6 one, whose other half a device picks for itself.
 */
function network(address: string): string {
	if (!address.includes(':')) return address;
	const mapped = /^::ffff:(\d+(?:\.\d+){3})$/i.exec(address);
	if (mapped) return mapped[1];
	const [front, back = []] = address
		.split('::')
		.map((part) => part.split(':').filter((group) => group !== ''));
	const gap = Math.max(8 - front.length - back.length, 0);
	return [...front, ...Array<string>(gap).fill('0'), ...back]
		.slice(0, 4)
		.map((group) => parseInt(group, 16).toString(16))
		.join(':');
}

/** The SHA-256 of `text` in hex. */
async function digest(text: string): Promise<string> {
	const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}
