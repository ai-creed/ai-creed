import {
	defaultTreeAdapter,
	html,
	parseFragment,
	serialize,
	type DefaultTreeAdapterTypes,
} from "parse5";

type Node = DefaultTreeAdapterTypes.Node;
type Element = DefaultTreeAdapterTypes.Element;

const ariaIdReferences = new Set([
	"aria-activedescendant",
	"aria-controls",
	"aria-describedby",
	"aria-details",
	"aria-errormessage",
	"aria-flowto",
	"aria-labelledby",
	"aria-owns",
]);

function* elements(node: Node): Iterable<Element> {
	if ("tagName" in node) yield node;
	if ("childNodes" in node) {
		for (const child of node.childNodes) yield* elements(child);
	}
}

function textContent(node: Node): string {
	if ("value" in node) return node.value;
	return "childNodes" in node ? node.childNodes.map(textContent).join("") : "";
}

function attr(element: Element, name: string) {
	return element.attrs.find((attribute) => attribute.name === name);
}

function fragmentId(href: string): string {
	const fragment = href.slice(1);
	try {
		return decodeURIComponent(fragment);
	} catch {
		return fragment;
	}
}

export function indexSections(source: string): {
	html: string;
	links: { id: string; text: string }[];
	hasPlayer: boolean;
} {
	const fragment = parseFragment(source);
	const nodes = [...elements(fragment)];
	const hasPlayer = nodes.some((node) => node.tagName === "div" && attr(node, "data-mars"));
	const tables = nodes.filter(
		(node) => node.namespaceURI === html.NS.HTML && node.tagName === "table",
	);
	for (const table of tables) {
		const parent = table.parentNode;
		if (!parent) continue;
		const caption = table.childNodes.find(
			(node) => "tagName" in node && node.tagName === "caption",
		);
		const label = caption && textContent(caption).trim();
		const region = defaultTreeAdapter.createElement("div", html.NS.HTML, [
			{ name: "class", value: "table-scroll" },
			{ name: "tabindex", value: "0" },
			{ name: "role", value: "region" },
			{ name: "aria-label", value: label || "Scrollable table" },
		]);
		defaultTreeAdapter.insertBefore(parent, region, table);
		defaultTreeAdapter.detachNode(table);
		defaultTreeAdapter.appendChild(region, table);
	}
	const headings = nodes.filter(
		(node) => node.namespaceURI === html.NS.HTML && node.tagName === "h2",
	);
	if (!headings.length) {
		return { html: tables.length ? serialize(fragment) : source, links: [], hasPlayer };
	}

	const indexed = new Set(headings);
	const usedIds = new Set(["main", "top"]);
	const originalTargets = new Map<string, Element>();
	for (const node of nodes) {
		const id = attr(node, "id")?.value;
		if (!id) continue;
		if (!originalTargets.has(id)) originalTargets.set(id, node);
		if (!indexed.has(node)) usedIds.add(id);
	}

	const movedIds = new Map<string, string>();
	const links = headings.map((heading) => {
		const text = textContent(heading).replace(/\s+/gu, " ").trim();
		const slug = text
			.normalize("NFC")
			.toLowerCase()
			.replace(/[^\p{L}\p{N}\p{M}]+/gu, "-")
			.replace(/^-|-$/g, "");
		const base = `section-${slug || "heading"}`;
		let id = base;
		for (let suffix = 2; usedIds.has(id); suffix++) id = `${base}-${suffix}`;
		usedIds.add(id);

		const original = attr(heading, "id");
		if (original) {
			if (originalTargets.get(original.value) === heading) movedIds.set(original.value, id);
			original.value = id;
		} else {
			heading.attrs.push({ name: "id", value: id });
		}
		if (!attr(heading, "tabindex")) heading.attrs.push({ name: "tabindex", value: "-1" });
		return { id, text };
	});

	for (const node of nodes) {
		for (const attribute of node.attrs) {
			if (ariaIdReferences.has(attribute.name)) {
				attribute.value = attribute.value.replace(/\S+/g, (id) => movedIds.get(id) ?? id);
			}
		}
		if (node.tagName !== "a") continue;
		const href = attr(node, "href");
		if (!href?.value.startsWith("#")) continue;
		const replacement = movedIds.get(fragmentId(href.value));
		if (replacement) href.value = `#${encodeURIComponent(replacement)}`;
	}
	return { html: serialize(fragment), links, hasPlayer };
}
