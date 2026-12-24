import { App, Modal, Notice, Platform, TFile } from "obsidian";
import { MONTHS, Question, Section, allQuestions, noteName } from "./content";
import { readAnswer, sameValue, writeAnswer } from "./answers";
import { Timeline } from "./joggers";

interface Item {
	question: Question;
	section: Section;
}

/** The question-by-question window. Every answer is written to the review note as soon as you move on. */
export class ReviewModal extends Modal {
	readonly items: Item[];
	index = 0;
	screen: "intro" | "question" | "end" = "intro";
	private values = new Map<string, string>();
	private input: HTMLTextAreaElement | null = null;
	private primary: HTMLButtonElement | null = null;
	private timeline: Promise<Timeline> | null = null;
	/** Writes run one after another, in order. */
	saving: Promise<void> = Promise.resolve();

	constructor(
		app: App,
		readonly file: TFile,
		readonly year: number,
	) {
		super(app);
		this.items = allQuestions(year);
	}

	async onOpen() {
		this.modalEl.addClass("yer-modal");
		this.contentEl.createDiv({ cls: "yer-loading", text: "Opening your review…" });
		await this.load();
		this.timeline = Timeline.build(this.app, this.year, this.file.path);
		this.timeline.catch((e) => console.error("Year-End Review: couldn't read your notes for reminders", e));
		this.showIntro();
	}

	onClose() {
		this.saveCurrent();
		this.contentEl.empty();
	}

	/** Reads every answer already in the note, including ones typed by hand. */
	private async load() {
		const text = await this.app.vault.read(this.file);
		for (const { question: q } of this.items) this.values.set(q.id, readAnswer(text, q).value);
	}

	isAnswered(q: Question): boolean {
		return (this.values.get(q.id) ?? "").trim() !== "";
	}

	answered(): number {
		return this.items.filter((i) => this.isAnswered(i.question)).length;
	}

	// ---------- screens ----------

	private frame(): HTMLElement {
		this.input = null;
		this.primary = null;
		this.contentEl.empty();
		return this.contentEl.createDiv("yer-screen");
	}

	private buttons(parent: HTMLElement, list: { text: string; cta?: boolean; onClick: () => void }[]) {
		const row = parent.createDiv("yer-actions");
		for (const b of list) {
			const btn = row.createEl("button", { text: b.text, cls: b.cta ? "mod-cta" : "" });
			btn.addEventListener("click", b.onClick);
		}
		return row;
	}

	showIntro() {
		this.screen = "intro";
		const s = this.frame();
		s.addClass("yer-center");
		const n = this.items.length;
		const k = this.answered();
		if (k === 0) {
			s.createEl("h2", { text: `Your ${this.year} year-end review` });
			s.createEl("p", {
				text: `${n} questions about your year. Skip anything you like and stop whenever you want. Every answer is saved to your review note as you go.`,
			});
			this.buttons(s, [{ text: "Start", cta: true, onClick: () => this.showQuestion(0) }]);
		} else if (k < n) {
			s.createEl("h2", { text: "Welcome back" });
			s.createEl("p", { text: `You've answered ${k} of ${n} questions.` });
			const first = this.items.findIndex((i) => !this.isAnswered(i.question));
			this.buttons(s, [
				{ text: "Pick up where I left off", cta: true, onClick: () => this.showQuestion(first) },
				{ text: "Start from the top", onClick: () => this.showQuestion(0) },
			]);
		} else {
			s.createEl("h2", { text: "You've answered every question" });
			s.createEl("p", { text: `Your whole review is in ${noteName(this.year)}.` });
			this.buttons(s, [
				{ text: "Open my review", cta: true, onClick: () => void this.openNote() },
				{ text: "Go through it again", onClick: () => this.showQuestion(0) },
			]);
		}
		const link = s.createEl("p", { cls: "yer-quiet" });
		link.createEl("a", { text: "Open the note instead", href: "#" }).addEventListener("click", (e) => {
			e.preventDefault();
			void this.openNote();
		});
	}

	showQuestion(i: number) {
		this.screen = "question";
		this.index = i;
		const { question: q, section } = this.items[i];
		const frame = this.frame();
		// Everything above the buttons scrolls on its own, so Back and Next are never pushed out of reach (a phone with its keyboard up).
		const s = frame.createDiv("yer-scroll");

		const head = s.createDiv("yer-head");
		head.createSpan({ cls: "yer-step", text: section.title });
		head.createSpan({ cls: "yer-count", text: `${i + 1} of ${this.items.length}` });
		s.createDiv("yer-bar").createDiv("yer-bar-fill").style.width = `${(i / this.items.length) * 100}%`;

		const firstOfSection = i === 0 || this.items[i - 1].section.id !== section.id;
		// The window shows each month's notes as reminders, so it uses its own intro there instead of the note's pointer to them.
		const intro = section.windowIntro ?? section.intro;
		if (firstOfSection && intro) s.createDiv({ cls: "yer-intro", text: intro });

		s.createEl("h2", { cls: "yer-question", text: q.ask ?? q.text });
		if (q.help) s.createDiv({ cls: "yer-help", text: q.help });

		const stored = this.values.get(q.id) ?? "";
		this.input = s.createEl("textarea", {
			cls: "yer-input",
			attr: {
				rows: q.kind === "inline" ? "2" : q.jogger ? "4" : "5",
				placeholder: q.kind === "inline" ? "Type your answer." : "Type your answer. Each line becomes a bullet in your note.",
			},
		});
		this.input.value = stored;
		this.input.addEventListener("input", () => this.updatePrimary());
		this.input.addEventListener("keydown", (e) => {
			if (e.key === "Enter" && !e.shiftKey && !e.isComposing && !Platform.isMobile) {
				e.preventDefault();
				this.go(1);
			}
		});

		void this.fillJogger(i, q, s.createDiv("yer-jogger"));

		const foot = frame.createDiv("yer-foot");
		const back = foot.createEl("button", { text: "Back" });
		back.addEventListener("click", () => this.go(-1));
		foot.createSpan({ cls: "yer-keys", text: Platform.isMobile ? "" : "Enter to go on · Shift+Enter for a new line" });
		this.primary = foot.createEl("button", { cls: "mod-cta" });
		this.primary.addEventListener("click", () => this.go(1));
		this.updatePrimary();

		window.setTimeout(() => {
			this.input?.focus();
			const len = this.input?.value.length ?? 0;
			this.input?.setSelectionRange(len, len);
		}, 0);
	}

	private updatePrimary() {
		if (!this.primary) return;
		const has = (this.input?.value.trim() ?? "") !== "";
		this.primary.setText(this.index === this.items.length - 1 ? "Finish" : has ? "Next" : "Skip");
	}

	private showEnd() {
		this.screen = "end";
		const s = this.frame();
		s.addClass("yer-center");
		s.createEl("h2", { text: "That's your year." });
		s.createEl("p", { text: `Your answers are saved in ${noteName(this.year)}.` });
		this.buttons(s, [{ text: "Open my review", cta: true, onClick: () => void this.openNote() }]);
	}

	// ---------- moving and saving ----------

	go(delta: number) {
		this.saveCurrent();
		const next = this.index + delta;
		if (next < 0) return this.showIntro();
		if (next >= this.items.length) return this.showEnd();
		this.showQuestion(next);
	}

	/** Saves what's in the window if it changed. Reads the window right away, then writes in the background. */
	saveCurrent() {
		if (this.screen !== "question" || !this.input) return;
		const q = this.items[this.index].question;
		const value = this.input.value;
		if (sameValue(value, this.values.get(q.id) ?? "")) return;
		this.values.set(q.id, value);
		this.saving = this.saving
			.then(async () => {
				await this.app.vault.process(this.file, (text) => writeAnswer(text, q, value, this.year));
			})
			.catch((e) => {
				console.error("Year-End Review: couldn't save an answer", e);
				new Notice(`Year-End Review couldn't save your answer to "${q.ask ?? q.text}". Is ${noteName(this.year)} still there?`);
			});
	}

	private async openNote() {
		this.saveCurrent();
		await this.saving;
		this.close();
		await this.app.workspace.getLeaf(false).openFile(this.file);
	}

	// ---------- reminders from the vault ----------

	private async fillJogger(i: number, q: Question, box: HTMLElement) {
		const still = () => this.screen === "question" && this.index === i;
		if (q.jogger !== "month" && q.jogger !== "wins" && q.jogger !== "gratitude") return;
		if (!this.timeline) return;
		const wait = window.setTimeout(() => still() && box.setText("Looking through your notes…"), 300);
		let tl: Timeline;
		try {
			tl = await this.timeline;
		} catch {
			return;
		} finally {
			window.clearTimeout(wait);
		}
		const kind = q.jogger === "gratitude" ? "gratitude" : "win";
		const found = await tl.lines(this.app, kind, q.jogger === "month" ? q.month! : null);
		if (!still()) return;
		box.empty();
		if (q.jogger === "month") {
			const m = q.month!;
			const notes = tl.notes[m];
			const daily = tl.daily[m];
			if (notes.length || daily) {
				const counts = [notes.length ? `${notes.length} ${notes.length === 1 ? "note" : "notes"}` : "", daily ? `${daily} daily ${daily === 1 ? "note" : "notes"}` : ""].filter(Boolean).join(" and ");
				box.createDiv({ cls: "yer-label", text: `From your notes in ${MONTHS[m]}: ${counts}` });
				if (notes.length) {
					const chips = box.createDiv("yer-chips");
					for (const f of notes.slice(0, 6)) {
						const a = chips.createEl("a", { cls: "yer-chip", text: f.basename, href: "#", attr: { title: "Opens in a new tab" } });
						a.addEventListener("click", (e) => {
							e.preventDefault();
							void this.app.workspace.getLeaf("tab").openFile(f, { active: false });
						});
					}
					if (notes.length > 6) chips.createSpan({ cls: "yer-chip-more", text: `and ${notes.length - 6} more` });
				}
			}
		}
		if (found.length) {
			const where = q.jogger === "month" ? `in ${MONTHS[q.month!]}` : "this year";
			const what = kind === "gratitude" ? "Gratitude" : "Wins";
			box.createDiv({ cls: "yer-label", text: `${what} you tagged ${where}${found.length > 1 ? ` (${found.length})` : ""}` });
			// Every line, in a list that scrolls on its own, so the window itself never has to.
			const ul = box.createEl("ul", { cls: `yer-wins ${q.jogger === "month" ? "is-month" : "is-year"}` });
			for (const w of found) ul.createEl("li", { text: w.text });
			// Fade the bottom edge while there's more below, since macOS hides scrollbars until you scroll.
			const fade = () => ul.toggleClass("has-more", ul.scrollTop + ul.clientHeight < ul.scrollHeight - 1);
			ul.addEventListener("scroll", fade, { passive: true });
			window.requestAnimationFrame(fade);
		}
	}
}
