import { App, TFile } from "obsidian";
import { DateResolver, dayKeyOf, getDailyConfig, getTemplateFolders, yieldToUI } from "./dates";

/** The same creation-date properties Practical PKM Wrapped looks for. */
const CREATED_PROPS = ["created", "date created", "created_at", "creation date", "createdAt", "created date"];
/** The tags the review looks for, the same ones the note's "From your vault" searches use. */
const TAGS = {
	win: ["#win", "#wins", "#journal/win"],
	gratitude: ["#gratitude", "#journal/gratitude"],
};
export type TagKind = keyof typeof TAGS;
const KINDS = Object.keys(TAGS) as TagKind[];
const hasTag = (kind: TagKind, tag: string) => {
	const t = tag.toLowerCase();
	return TAGS[kind].some((w) => t === w || t.startsWith(w + "/"));
};
const escRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** Removes a kind's own tags from a line, so the reminder reads as plain text. */
const stripTags = (kind: TagKind, line: string) =>
	TAGS[kind].reduce((s, tag) => s.replace(new RegExp(`(^|\\s)${escRe(tag)}(?:/[\\w/-]+)?(?=\\s|$)`, "gi"), " "), line);
/** A day with this many notes dated only by the file system looks like an import or a sync, not real writing. */
const BULK_DAY_MIN = 50;

export interface TaggedLine {
	text: string;
	file: TFile;
}

/** What the vault says about one year, month by month: the reminders the question window shows. */
export class Timeline {
	/** Notes created each month (not daily notes), biggest first. */
	readonly notes: TFile[][] = Array.from({ length: 12 }, () => []);
	readonly daily: number[] = Array<number>(12).fill(0);
	private tagged: Record<TagKind, { file: TFile; month: number; lines: number[] }[]> = { win: [], gratitude: [] };

	static async build(app: App, year: number, skipPath: string): Promise<Timeline> {
		const t = new Timeline();
		const resolver = new DateResolver(app, CREATED_PROPS, getDailyConfig(app));
		const templates = getTemplateFolders(app);
		const inTemplates = (p: string) => templates.some((f) => p === f || p.startsWith(f + "/"));
		const files = app.vault.getMarkdownFiles();
		const found: { file: TFile; month: number; daily: boolean; fileDay: string | null }[] = [];
		const fileDated = new Map<string, number>();
		for (let i = 0; i < files.length; i++) {
			if (i % 1500 === 0 && i > 0) await yieldToUI();
			const file = files[i];
			if (file.path === skipPath || inTemplates(file.path)) continue;
			const r = resolver.resolve(file);
			if (!r || r.created.year() !== year) continue;
			const fileDay = r.source === "file" ? dayKeyOf(r.created.valueOf()) : null;
			if (fileDay) fileDated.set(fileDay, (fileDated.get(fileDay) ?? 0) + 1);
			found.push({ file, month: r.created.month(), daily: r.daily, fileDay });
		}
		for (const f of found) {
			if (f.fileDay && (fileDated.get(f.fileDay) ?? 0) >= BULK_DAY_MIN) continue;
			if (f.daily) t.daily[f.month]++;
			else t.notes[f.month].push(f.file);
			const tags = app.metadataCache.getFileCache(f.file)?.tags ?? [];
			for (const kind of KINDS) {
				const lines = tags.filter((x) => hasTag(kind, x.tag)).map((x) => x.position.start.line);
				if (lines.length) t.tagged[kind].push({ file: f.file, month: f.month, lines: [...new Set(lines)] });
			}
		}
		for (const m of t.notes) m.sort((a, b) => b.stat.size - a.stat.size);
		for (const kind of KINDS) t.tagged[kind].sort((a, b) => a.file.path.localeCompare(b.file.path));
		return t;
	}

	/** Lines tagged as wins or gratitude, in a given month or the whole year, oldest note first. */
	async lines(app: App, kind: TagKind, month: number | null, limit = Infinity): Promise<TaggedLine[]> {
		const out: TaggedLine[] = [];
		for (const w of this.tagged[kind]) {
			if (month !== null && w.month !== month) continue;
			const lines = (await app.vault.cachedRead(w.file)).split(/\r?\n/);
			for (const n of w.lines) {
				const text = stripTags(kind, (lines[n] ?? "").replace(/^\s*(?:[-*+]|\d+[.)])\s+(?:\[.\]\s+)?/, ""))
					.replace(/\s+/g, " ")
					.trim();
				if (text) out.push({ text, file: w.file });
				if (out.length >= limit) return out;
			}
		}
		return out;
	}
}
