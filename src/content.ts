/**
 * The review: five sections of year-end questions. Both the note and the question-by-question window come from
 * these sections, so they always match. (The Wheel of Life, start/stop/keep and goals live in the separate
 * Personal Retreat plugin, so they aren't asked twice.)
 */

export type Kind = "list" | "inline";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export interface Question {
	id: string;
	kind: Kind;
	/** list: the bold question line. inline: the bold label before the colon. */
	text: string;
	/** What the window shows as the question, when it differs from `text`. */
	ask?: string;
	/** A short line under the question in the window. */
	help?: string;
	/** For month questions, 0-11. */
	month?: number;
	/** Extra reminders the window can show for this question. */
	jogger?: "month" | "wins" | "gratitude";
	/** How earlier versions of the note wrote this question, so their answers are still found and moved to the current form. */
	aliases?: { kind: Kind; text: string }[];
}

export interface Section {
	id: string;
	title: string;
	/** A line under the heading in the note, shown in the window before the section's first question. */
	intro?: string;
	/** What the window shows instead of `intro`, when the note's version doesn't fit there. */
	windowIntro?: string;
	questions: Question[];
}

const list = (id: string, text: string, extra: Partial<Question> = {}): Question => ({ id, kind: "list", text, ...extra });
const inline = (id: string, text: string, extra: Partial<Question> = {}): Question => ({ id, kind: "inline", text, ...extra });

/** The year a review is for: the current year, or last year during January. */
export function reviewYear(now = new Date()): number {
	return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}

export function sections(year: number): Section[] {
	const next = year + 1;
	return [
		{
			id: "look-back",
			title: "Look back",
			questions: [
				list("biggest", "What were the three biggest things that happened this year?"),
				list("proud", "What am I most proud of?", { jogger: "wins" }),
				list("grateful", "What am I most grateful for this year?", { jogger: "gratitude" }),
				list("hardest", "What was the hardest part of the year, and what got me through it?"),
				list("surprised", "What surprised me?"),
			],
		},
		{
			id: "months",
			title: "Month by month",
			intro: `One line for each month. If you get stuck, open "Your notes from ${year}, month by month" at the bottom of this note.`,
			windowIntro: "One line for each month, with reminders from your notes.",
			questions: [
				...MONTHS.map((m, i) => inline(`month-${i}`, m, { ask: `What was ${m} about?`, help: "One line is plenty.", month: i, jogger: "month" })),
				// From Tim Ferriss's Past Year Review: after walking through the months, the highs and lows are easier to spot.
				list("energy", "What gave me the most energy this year?", { help: "Think back over the months: people, projects, habits, places." }),
				list("drained", "What drained me?"),
			],
		},
		{
			id: "highlights",
			title: "The highlight reel",
			questions: [
				inline("best-book", "Best book I read"),
				inline("best-idea", "Best idea I had"),
				inline("best-decision", "Best decision I made"),
				inline("best-day", "Best day"),
				inline("best-purchase", "Best purchase"),
				inline("best-note", "Note I'm glad I wrote"),
				inline("best-person", "Person who made the biggest difference"),
				inline("helped-me", "Who helped me", { ask: "Who helped me this year?" }),
				inline("i-helped", "Who I helped", { ask: "Who did I help this year?" }),
			],
		},
		{
			id: "learned",
			title: "What I learned",
			questions: [
				list("lessons", "What lessons am I taking with me?"),
				list("changed-mind", "What did I change my mind about?"),
				list("tell-myself", `What would I tell myself on January 1, ${year}?`),
				list("chapter-title", "If this year were a chapter in a book, what would I call it?", { help: "One line is plenty.", aliases: [{ kind: "inline", text: "This year's chapter title" }] }),
			],
		},
		{
			id: "into-next",
			title: `Into ${next}`,
			questions: [
				list("carry", `What do I want to carry into ${next}?`),
				list("leave", `What do I want to leave in ${year}?`),
				list("true-next-year", "What's one thing I want to be true a year from now?"),
			],
		},
	];
}

export function allQuestions(year: number): { question: Question; section: Section }[] {
	return sections(year).flatMap((section) => section.questions.map((question) => ({ question, section })));
}

export function noteName(year: number): string {
	return `${year} Year-End Review`;
}

export function baseName(year: number): string {
	return `${year} Year-End Review`;
}

/** The review note, as the plugin creates it. */
export function noteText(year: number): string {
	const out: string[] = [];
	out.push("> [!tip] How to use this");
	out.push(
		"> Block out an hour, grab something warm to drink, and work through the questions below. Answer what you can and skip what you can't. Nobody else will read this, so be honest.",
	);
	out.push(">");
	out.push('> Prefer one question at a time? Click the notebook icon in the ribbon, or run "Year-End Review: Start my year-end review" from the command palette. Your answers land right here.');
	out.push(">");
	out.push(`> Stuck on a question? ${VAULT_LINK} at the bottom of this note pulls reminders from your own notes: everything you created this year and your daily notes, each grouped by month, plus every line you tagged as a win, gratitude or lesson (like \`#win\`, \`#gratitude\` or \`#lesson\`). Open any of them while you answer. You don't need them for the review.`);
	out.push(">");
	out.push("> If you have Practical PKM Wrapped, open it next to this note. Your numbers make good memory joggers.");
	out.push("");

	for (const s of sections(year)) {
		out.push(`## ${s.title}`);
		out.push("");
		if (s.intro) {
			out.push(s.intro);
			out.push("");
		}
		let inList = false;
		for (const q of s.questions) {
			if (q.kind === "inline") {
				out.push(`- **${q.text}:** `);
				inList = true;
				continue;
			}
			if (inList) out.push("");
			inList = false;
			out.push(`**${q.text}**`);
			out.push("- ");
			out.push("");
		}
		if (inList) out.push("");
	}

	out.push("---");
	out.push("");
	out.push(OPTIONAL_HEADING);
	out.push("");
	out.push("You don't need anything below for the review. Open a section if it helps.");
	out.push("");
	const base = baseName(year);
	const box = (title: string, lines: string[]) => {
		out.push(`> [!example]- ${title}`);
		for (const l of lines) out.push(l ? `> ${l}` : ">");
		out.push("");
	};
	box(`Your notes from ${year}, month by month`, [
		"Everything you created this year, grouped by month. Daily notes are left out.",
		"",
		`![[${base}.base#Month by month]]`,
	]);
	box(`Your daily notes from ${year}, month by month`, [
		"Your journal and daily notes, grouped by month.",
		"",
		`![[${base}.base#Daily notes]]`,
	]);
	const query = (title: string, tags: string[]) =>
		box(title, [
			`Anything you tagged ${tags.map((t) => "`#" + t + "`").join(tags.length > 2 ? ", " : " or ").replace(/, (`[^`]+`)$/, " or $1")} in a note from ${year}.`,
			"",
			"```query",
			`(${tags.map((t) => "tag:#" + t).join(" OR ")}) path:${year}`,
			"```",
		]);
	query("Your wins", ["win", "wins", "journal/win"]);
	query("Your gratitude", ["gratitude", "journal/gratitude"]);
	query("Your lessons", ["lesson", "lessons", "journal/lesson"]);
	return out.join("\n").replace(/\n+$/, "\n");
}

export const OPTIONAL_HEADING = "## From your vault (optional)";
/** A link from the tip at the top down to the optional section. */
const VAULT_LINK = "[[#From your vault (optional)|From your vault]]";

/** The Base behind the optional section: this year's notes and daily notes, by month. */
export function baseText(year: number): string {
	return `# Year-End Review: your notes from ${year}, month by month.
# A note's date comes from its "created" property, then a date at the start of its name, then the file's own date.
formulas:
  created: 'if(note.created, date(note.created), if(/^\\d{4}-\\d{2}-\\d{2}/.matches(file.basename), date(file.basename.slice(0, 10)), file.ctime))'
  month: 'formula.created.format("MM · MMMM")'
properties:
  formula.created:
    displayName: Created
  formula.month:
    displayName: Month
views:
  - type: table
    name: Month by month
    filters:
      and:
        - 'file.ext == "md"'
        - 'formula.created.year == ${year}'
        - '!/^\\d{4}-\\d{2}-\\d{2}$/.matches(file.basename)'
        - 'file.path != this.file.path'
        - '!file.inFolder("Templates")'
    groupBy:
      property: formula.month
      direction: ASC
    sort:
      - property: formula.created
        direction: ASC
    order:
      - file.name
      - formula.created
  - type: table
    name: Daily notes
    filters:
      and:
        - 'file.ext == "md"'
        - '/^\\d{4}-\\d{2}-\\d{2}$/.matches(file.basename)'
        - 'formula.created.year == ${year}'
    groupBy:
      property: formula.month
      direction: ASC
    sort:
      - property: formula.created
        direction: ASC
    order:
      - file.name
      - file.size
`;
}
