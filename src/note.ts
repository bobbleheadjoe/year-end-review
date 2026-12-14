import { App, TFile, TFolder } from "obsidian";
import { tidyNote } from "./answers";
import { baseName, baseText, noteName, noteText } from "./content";

export const FOLDER = "Year-End Review";

/**
 * Finds this year's review note anywhere in the vault, or creates it (and its Base) in the Year-End Review folder.
 * A note made by an earlier version is brought up to the current layout first, keeping every answer.
 */
export async function ensureReviewNote(app: App, year: number): Promise<TFile> {
	const name = noteName(year);
	const existing = app.vault.getMarkdownFiles().find((f) => f.basename === name);
	if (existing) {
		await app.vault.process(existing, (text) => tidyNote(text, year) ?? text);
		return existing;
	}
	const folder = app.vault.getAbstractFileByPath(FOLDER);
	if (!(folder instanceof TFolder)) await app.vault.createFolder(FOLDER);
	const file = await app.vault.create(`${FOLDER}/${name}.md`, noteText(year));
	const base = `${baseName(year)}.base`;
	if (!app.vault.getFiles().some((f) => f.name === base)) await app.vault.create(`${FOLDER}/${base}`, baseText(year));
	return file;
}
