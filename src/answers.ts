/**
 * Reading and writing answers in the review note's text. Pure functions, so they can be tested outside Obsidian.
 *
 * - list questions:   **Question?**  followed by bullet lines
 * - inline questions: - **Label:** answer
 *
 * An answer always lands in its own section, next to the questions around it. A note made by an earlier version of
 * the plugin (other sections, or answers in the wrong place) is rebuilt in the current layout by tidyNote, keeping
 * every answer.
 */
import { Kind, OPTIONAL_HEADING, Question, Section, allQuestions, noteText, sections } from "./content";

export interface Answer {
	found: boolean;
	value: string;
}

/** Where a question sits in the note, and in which form (its current one, or an alias from an earlier version). */
interface Spot {
	i: number;
	kind: Kind;
	text: string;
	alias: boolean;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const inlineRe = (text: string) => new RegExp(`^(\\s*[-*+]\\s+)\\*\\*${esc(text)}:\\*\\*(.*)$`);
const INLINE_ITEM = /^\s*[-*+]\s+\*\*[^*]+:\*\*/;

function findForm(lines: string[], kind: Kind, text: string): number {
	if (kind === "list") {
		const want = `**${text}**`;
		return lines.findIndex((l) => l.trim() === want);
	}
	const re = inlineRe(text);
	return lines.findIndex((l) => re.test(l));
}

function findSpot(lines: string[], q: Question): Spot | null {
	const i = findForm(lines, q.kind, q.text);
	if (i >= 0) return { i, kind: q.kind, text: q.text, alias: false };
	for (const a of q.aliases ?? []) {
		const j = findForm(lines, a.kind, a.text);
		if (j >= 0) return { i: j, kind: a.kind, text: a.text, alias: true };
	}
	return null;
}

/** The answer lines under a question: everything up to a blank line or the next bold line, heading, callout or code block. */
function blockEnd(lines: string[], start: number): number {
	let i = start;
	while (i < lines.length) {
		const t = lines[i].trim();
		if (!t || t.startsWith("**") || t.startsWith("#") || t.startsWith(">") || t.startsWith("```") || t === "---") break;
		i++;
	}
	return i;
}

/** The lines a question and its answer take up: [first, after the last). */
function spanOf(lines: string[], s: Spot): [number, number] {
	return s.kind === "inline" ? [s.i, s.i + 1] : [s.i, blockEnd(lines, s.i + 1)];
}

const BULLET = /^[-*+]\s?/;

function blockToValue(block: string[]): string {
	return block
		.map((l) => (/^\s/.test(l) ? l.trimEnd() : l.replace(BULLET, "").trimEnd()))
		.filter((l) => l.trim() !== "")
		.join("\n");
}

function valueToBlock(value: string): string[] {
	const lines = value
		.split(/\r?\n/)
		.map((l) => l.trimEnd())
		.filter((l) => l.trim() !== "");
	if (!lines.length) return ["- "];
	return lines.map((l) => (/^\s/.test(l) ? l : `- ${l.replace(BULLET, "")}`));
}

const oneLine = (value: string) =>
	value
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean)
		.join(" ");

function valueAt(lines: string[], s: Spot): string {
	if (s.kind === "inline") return (inlineRe(s.text).exec(lines[s.i])?.[2] ?? "").trim();
	return blockToValue(lines.slice(s.i + 1, blockEnd(lines, s.i + 1)));
}

export function readAnswer(text: string, q: Question): Answer {
	const lines = text.split(/\r?\n/);
	const s = findSpot(lines, q);
	if (!s) return { found: false, value: "" };
	return { found: true, value: valueAt(lines, s) };
}

/** The end of the review's questions: the --- line above the optional section, or the optional heading, or the end. */
function bodyEnd(lines: string[]): number {
	const opt = lines.findIndex((l) => l.trim() === OPTIONAL_HEADING);
	if (opt < 0) return lines.length;
	let i = opt - 1;
	while (i > 0 && lines[i].trim() === "") i--;
	return lines[i].trim() === "---" ? i : opt;
}

const headingAt = (lines: string[], title: string) => lines.findIndex((l) => l.trim() === `## ${title}`);

function chunkFor(q: Question, value: string): string[] {
	return q.kind === "inline" ? [`- **${q.text}:** ${oneLine(value)}`] : [`**${q.text}**`, ...valueToBlock(value)];
}

/** Makes sure there's a blank line at `i` (unless it's the end of the note). */
function blankAt(lines: string[], i: number) {
	if (i < lines.length && lines[i].trim() !== "") lines.splice(i, 0, "");
}

/** Adds a question that isn't in the note to its own section, between the questions it comes between. */
function insertMissing(lines: string[], q: Question, value: string, year: number): void {
	const secs = sections(year);
	const sec = secs.find((s) => s.questions.some((x) => x.id === q.id));
	const chunk = chunkFor(q, value);
	const end = bodyEnd(lines);
	if (!sec) {
		lines.splice(end, 0, ...chunk, "");
		return;
	}
	const k = sec.questions.findIndex((x) => x.id === q.id);
	const here = (x: Question) => {
		const i = findForm(lines, x.kind, x.text);
		return i >= 0 && i < end ? i : -1;
	};

	// right after the nearest earlier question of the same section
	for (let j = k - 1; j >= 0; j--) {
		const p = sec.questions[j];
		const i = here(p);
		if (i < 0) continue;
		if (p.kind === "inline" && q.kind === "inline") {
			lines.splice(i + 1, 0, ...chunk);
			return;
		}
		let after = i + 1;
		if (p.kind === "inline") while (after < lines.length && INLINE_ITEM.test(lines[after])) after++;
		else after = blockEnd(lines, i + 1);
		lines.splice(after, 0, "", ...chunk);
		blankAt(lines, after + 1 + chunk.length);
		return;
	}
	// right before the nearest later one
	for (let j = k + 1; j < sec.questions.length; j++) {
		const n = sec.questions[j];
		const i = here(n);
		if (i < 0) continue;
		if (q.kind === "inline" && n.kind === "inline") lines.splice(i, 0, ...chunk);
		else lines.splice(i, 0, ...chunk, "");
		return;
	}
	// under its section heading, after the intro
	const h = headingAt(lines, sec.title);
	if (h >= 0 && h < end) {
		let at = h + 1;
		while (at < lines.length && lines[at].trim() === "") at++;
		if (sec.intro && lines[at]?.trim() === sec.intro) {
			at++;
			while (at < lines.length && lines[at].trim() === "") at++;
		}
		const pre = lines[at - 1]?.trim() ? [""] : [];
		lines.splice(at, 0, ...pre, ...chunk, "");
		return;
	}
	// the section isn't there either: add it where it belongs
	const later = secs
		.slice(secs.indexOf(sec) + 1)
		.map((s) => headingAt(lines, s.title))
		.find((i) => i >= 0 && i < end);
	const at = later ?? end;
	const pre = at > 0 && lines[at - 1].trim() ? [""] : [];
	lines.splice(at, 0, ...pre, `## ${sec.title}`, "", ...(sec.intro ? [sec.intro, ""] : []), ...chunk, "");
}

export function writeAnswer(text: string, q: Question, value: string, year: number): string {
	const lines = text.split(/\r?\n/);
	let s = findSpot(lines, q);

	if (s?.alias) {
		// written the way an earlier version did: take it out and add it back in the current form, in its place
		const [a, b] = spanOf(lines, s);
		lines.splice(a, b - a);
		if (a > 0 && a < lines.length && lines[a - 1].trim() === "" && lines[a].trim() === "") lines.splice(a, 1);
		s = null;
	}
	if (!s) {
		insertMissing(lines, q, value, year);
		return lines.join("\n");
	}
	if (s.kind === "inline") {
		const m = inlineRe(s.text).exec(lines[s.i]);
		lines[s.i] = `${m?.[1] ?? "- "}**${q.text}:** ${oneLine(value)}`;
		return lines.join("\n");
	}
	const end = blockEnd(lines, s.i + 1);
	lines.splice(s.i + 1, end - (s.i + 1), ...valueToBlock(value));
	return lines.join("\n");
}

/** Compares two answers the way the note stores them, so re-saving an unchanged answer is a no-op. */
export function sameValue(a: string, b: string): boolean {
	return blockToValue(valueToBlock(a)) === blockToValue(valueToBlock(b));
}

// ---------- notes made by earlier versions ----------

/** Sections only earlier versions had. (The Wheel of Life and start/stop/keep moved to the Personal Retreat plugin.) */
const OLD_HEADINGS = ["## Retrospective", "## Wheel of Life", "## Start, stop, keep", "## Planning"];
/** Lines only earlier versions wrote, which carry no answer. */
const OLD_LINES = ["Rate how happy you are with each area of your life right now, from 1 to 10. Be honest, not aspirational and not pessimistic."];

/**
 * A note in an earlier layout (old sections, an answer outside its own section, or a question in an old form), rebuilt
 * in the current layout with every answer in its place. Returns null when the note is already in the current layout.
 *
 * Nothing the person wrote is dropped: an answer to a question this version doesn't ask, or any other text of theirs,
 * stays in the note under the heading it was under. Only the plugin's own empty scaffolding goes: questions with no
 * answer, old section headings, old instructions and the old tip.
 */
export function tidyNote(text: string, year: number): string | null {
	const lines = text.split(/\r?\n/);
	const end = bodyEnd(lines);
	const secs = sections(year);

	// which section heading each line is under
	const under: string[] = [];
	let cur = "";
	for (let i = 0; i < end; i++) {
		const t = lines[i].trim();
		if (/^#{1,2} /.test(t)) cur = t;
		under[i] = cur;
	}

	let needs = lines.slice(0, end).some((l) => OLD_HEADINGS.includes(l.trim()));
	const spots: { q: Question; s: Spot }[] = [];
	for (const sec of secs)
		for (const q of sec.questions) {
			const s = findSpot(lines, q);
			if (!s || s.i >= end) continue;
			spots.push({ q, s });
			if (s.alias || under[s.i] !== `## ${sec.title}`) needs = true;
		}
	if (!needs) return null;

	// every answer, into a fresh note, keeping the note's own optional section (---, From your vault) as it is
	let out = noteText(year);
	if (end < lines.length) {
		const fresh = out.split("\n");
		out = [...fresh.slice(0, bodyEnd(fresh)), ...lines.slice(end)].join("\n");
	}
	const used = new Set<number>();
	for (const { q, s } of spots) {
		const [a, b] = spanOf(lines, s);
		for (let i = a; i < b; i++) used.add(i);
		const v = valueAt(lines, s);
		if (v.trim()) out = writeAnswer(out, q, v, year);
	}

	// anything else the person wrote, kept under the heading it was under
	const template = new Set(
		noteText(year)
			.split("\n")
			.map((l) => l.trim())
			.filter(Boolean),
	);
	let start = 0;
	let front: string[] = [];
	if (lines[0]?.trim() === "---") {
		// properties stay at the top
		const close = lines.findIndex((l, i) => i > 0 && l.trim() === "---");
		if (close > 0 && close < end) {
			front = lines.slice(0, close + 1);
			start = close + 1;
		}
	}
	const kept = new Map<string, string[][]>();
	const keep = (heading: string, chunk: string[]) => {
		if (!kept.has(heading)) kept.set(heading, []);
		kept.get(heading)!.push(chunk);
	};
	const firstHeading = lines.findIndex((l, i) => i >= start && /^#{1,2} /.test(l.trim()));
	for (let i = start; i < end; i++) {
		if (used.has(i)) continue;
		const raw = lines[i];
		const t = raw.trim();
		if (!t) continue;
		if (t.startsWith(">") && (firstHeading < 0 || i < firstHeading)) continue; // the tip at the top
		if (/^#{1,2} /.test(t)) continue; // section headings: the fresh note has its own
		if (template.has(t) || OLD_LINES.includes(t)) continue;
		if (t.startsWith("```")) {
			let j = i + 1;
			while (j < end && !lines[j].trim().startsWith("```")) j++;
			const inside = lines.slice(i + 1, j).filter((l) => l.trim());
			if (inside.length) keep(under[i], lines.slice(i, Math.min(j + 1, end)));
			i = j;
			continue;
		}
		if (/^\*\*.+\*\*$/.test(t)) {
			const b = blockEnd(lines, i + 1);
			if (blockToValue(lines.slice(i + 1, b)).trim()) keep(under[i], lines.slice(i, b));
			i = b - 1;
			continue;
		}
		if (INLINE_ITEM.test(raw)) {
			if (raw.replace(INLINE_ITEM, "").trim()) keep(under[i], [raw]);
			continue;
		}
		if (/^[-*+]\s*$/.test(t)) continue; // an empty bullet
		keep(under[i], [raw]);
	}
	if (!kept.size && !front.length) return out === text ? null : out;

	const o = out.split("\n");
	// an old section keeps its name; text that was under one of today's sections, or above them all, goes together
	const byTitle = new Map<string, string[][]>();
	for (const [heading, chunks] of kept) {
		const title = heading && !secs.some((s) => `## ${s.title}` === heading) ? heading.replace(/^# /, "## ") : "## Also in this review";
		byTitle.set(title, [...(byTitle.get(title) ?? []), ...chunks]);
	}
	const groups = [...byTitle].map(([title, chunks]) => [title, "", chunks.map((c) => c.join("\n")).join("\n\n")].join("\n"));
	if (groups.length) {
		const at = bodyEnd(o);
		o.splice(at, 0, ...groups.join("\n\n").split("\n"), "");
	}
	if (front.length) o.unshift(...front, "");
	const result = o.join("\n");
	return result === text ? null : result;
}

export type { Section };
