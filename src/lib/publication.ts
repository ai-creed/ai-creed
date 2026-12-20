import { Temporal } from "@js-temporal/polyfill";

export type Source = { file: string; data: Record<string, unknown>; body: string };
export type Post = {
	slug: string;
	title: string;
	excerpt: string;
	published: true;
	publishedAt: string;
	emphasis?: string;
};

const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const timestampPattern =
	/^(?:\d{4}|[+-]\d{6})-?\d{2}-?\d{2}T\d[^\s\[\]]*(?:Z|[+-]\d{2}(?::?\d{2})?)$/i;
// Temporal normalizes a seconds field of 60 to 59 before comparing instants.
const leapSecond = /T\d{2}:?\d{2}:?60/i;
const monthFormat = new Intl.DateTimeFormat("en", {
	month: "long",
	year: "numeric",
	timeZone: "UTC",
});

function requiredString({ data, file }: Source, field: string): string {
	const value = data[field];
	if (typeof value !== "string" || !value.trim()) {
		throw new Error(`${file}: ${field} must be a nonblank string`);
	}
	return value;
}

function publicationInstant(source: Source, value: string): Temporal.Instant {
	try {
		if (timestampPattern.test(value) && !leapSecond.test(value)) {
			return Temporal.Instant.from(value);
		}
	} catch {
		// Use the same source diagnostic for invalid calendar values and missing zones.
	}
	throw new Error(`${source.file}: publishedAt must be a valid ISO 8601 timestamp with a zone`);
}

export function comparePosts(a: Post, b: Post): number {
	return (
		Temporal.Instant.compare(b.publishedAt, a.publishedAt) ||
		(a.slug < b.slug ? -1 : Number(a.slug > b.slug))
	);
}

export function month(iso: string): string {
	return monthFormat.format(Temporal.Instant.from(iso).epochMilliseconds);
}

export function selectPosts(files: Source[], now: string): Array<{ source: Source; post: Post }> {
	const sources = new Map<string, Source>();
	for (const source of files) {
		const { data, file } = source;
		const { slug } = data;
		if (typeof slug !== "string" || !slugPattern.test(slug) || slug.trim() !== slug) {
			throw new Error(
				`${file}: slug must be lowercase alphanumeric words separated by hyphens`,
			);
		}
		const existing = sources.get(slug);
		if (existing)
			throw new Error(`${file}: duplicate slug "${slug}" also used by ${existing.file}`);
		sources.set(slug, source);
	}

	const entries: Array<{ source: Source; post: Post }> = [];
	const cutoff = Temporal.Instant.from(now);
	for (const [slug, source] of sources) {
		if (source.data.published !== true) continue;
		const title = requiredString(source, "title");
		const excerpt = requiredString(source, "excerpt");
		const publishedAt = requiredString(source, "publishedAt");
		const publishedInstant = publicationInstant(source, publishedAt);
		const emphasis = source.data.emphasis;
		if (emphasis !== undefined && typeof emphasis !== "string") {
			throw new Error(`${source.file}: emphasis must be a string`);
		}
		if (Temporal.Instant.compare(publishedInstant, cutoff) <= 0) {
			entries.push({
				source,
				post: { slug, title, excerpt, publishedAt, published: true, emphasis },
			});
		}
	}
	return entries.sort((a, b) => comparePosts(a.post, b.post));
}
