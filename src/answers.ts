/**
 * Reading and writing answers in the review note's text. Pure functions, so they can be tested outside Obsidian.
 *
 * - list questions:   **Question?**  followed by bullet lines
 * - inline questions: - **Label:** answer
 */
import { OPTIONAL_HEADING, Question } from "./content";

export interface Answer {
	found: boolean;
	value: string;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function inlineRe(q: Question) {
	return new RegExp(`^(\\s*[-*+]\\s+)\\*\\*${esc(q.text)}:\\*\\*(.*)$`);
}

function findLine(lines: string[], q: Question): number {
	if (q.kind === "list") {
		const want = `**${q.text}**`;
		return lines.findIndex((l) => l.trim() === want);
	}
	const re = inlineRe(q);
	return lines.findIndex((l) => re.test(l));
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

export function readAnswer(text: string, q: Question): Answer {
	const lines = text.split(/\r?\n/);
	const i = findLine(lines, q);
	if (i < 0) return { found: false, value: "" };
	if (q.kind === "inline") {
		const m = inlineRe(q).exec(lines[i]);
		return { found: true, value: (m?.[2] ?? "").trim() };
	}
	const end = blockEnd(lines, i + 1);
	return { found: true, value: blockToValue(lines.slice(i + 1, end)) };
}

/** Where to add a question that's missing from the note: just before the optional section, or at the end. */
function insertAt(lines: string[]): number {
	const opt = lines.findIndex((l) => l.trim() === OPTIONAL_HEADING);
	if (opt < 0) return lines.length;
	let i = opt - 1;
	while (i > 0 && lines[i].trim() === "") i--;
	return lines[i].trim() === "---" ? i : opt;
}

export function writeAnswer(text: string, q: Question, value: string): string {
	const lines = text.split(/\r?\n/);
	const i = findLine(lines, q);
	const oneLine = value
		.split(/\r?\n/)
		.map((l) => l.trim())
		.filter(Boolean)
		.join(" ");

	if (i < 0) {
		let add: string[];
		if (q.kind === "inline") add = [`- **${q.text}:** ${oneLine}`];
		else add = [`**${q.text}**`, ...valueToBlock(value)];
		const at = insertAt(lines);
		lines.splice(at, 0, ...add, "");
		return lines.join("\n");
	}

	if (q.kind === "inline") {
		const m = inlineRe(q).exec(lines[i]);
		lines[i] = `${m?.[1] ?? "- "}**${q.text}:** ${oneLine}`;
		return lines.join("\n");
	}

	const end = blockEnd(lines, i + 1);
	lines.splice(i + 1, end - (i + 1), ...valueToBlock(value));
	return lines.join("\n");
}

/** Compares two answers the way the note stores them, so re-saving an unchanged answer is a no-op. */
export function sameValue(a: string, b: string): boolean {
	return blockToValue(valueToBlock(a)) === blockToValue(valueToBlock(b));
}
