import type { CollectionEntry } from "astro:content";
import { FOUNDER_EMAIL } from "../consts.ts";
import { comparePosts } from "./publication.ts";

export async function published(): Promise<CollectionEntry<"writing">[]> {
	const { getCollection } = await import("astro:content");
	return (await getCollection("writing")).sort((a, b) => comparePosts(a.data, b.data));
}

export function replyHref(title: string): string {
	const subject = "Re: " + title.replace(/\r\n|\r|\n/g, " ");
	return `mailto:${FOUNDER_EMAIL}?subject=${encodeURIComponent(subject)}`;
}

export function titleParts(title: string, emphasis?: string): [string, string, string] {
	if (!emphasis) return [title, "", ""];
	const index = title.indexOf(emphasis);
	if (index < 0) return [title, "", ""];
	return [title.slice(0, index), emphasis, title.slice(index + emphasis.length)];
}
