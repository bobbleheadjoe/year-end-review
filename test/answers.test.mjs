// node test/answers.test.mjs : checks the note text the plugin writes and how answers are read and written.
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
const root = new URL("..", import.meta.url).pathname;
execSync(`npx esbuild src/test-entry.ts --bundle --format=cjs --platform=node --outfile=test/build/core.cjs --log-level=warning`, { cwd: root, stdio: "inherit" });
const require = createRequire(import.meta.url);
const { noteText, allQuestions, readAnswer, writeAnswer, sameValue, tidyNote } = require("./build/core.cjs");
const { readFileSync } = await import("node:fs");
let fail = 0;
const ok = (c, m) => { if (c) console.log("ok  ", m); else { fail++; console.log("FAIL", m); } };

const year = 2026;
const items = allQuestions(year);
const note = noteText(year);
ok(items.length === 35, `35 questions (${items.length})`);
ok(items.every(({ question }) => readAnswer(note, question).found), "every question is found in a fresh note");
ok(items.every(({ question }) => readAnswer(note, question).value === ""), "a fresh note has no answers");
ok(new Set(items.map((i) => i.question.id)).size === items.length, "question ids are unique");
ok(!/(^|[\s(])#[A-Za-z]/m.test(note.replace(/```query[\s\S]*?```/g, "").replace(/`[^`]*`/g, "").replace(/^#+ .*$/gm, "")), "no stray tags in the note text");
ok(note.startsWith("> [!tip] How to use this"), "a fresh note starts with the tip, with no empty properties");
ok(!/wheel|Wheel of Life|start doing|goal/i.test(note) && !note.startsWith("---"), "no Wheel of Life, start/stop/keep, goals or properties (those live in the Personal Retreat plugin)");

// write every question, read it back
let t = note;
const val = (q) => (q.kind === "inline" ? `answer for ${q.id}` : `first line for ${q.id}\nsecond line\n  - nested under it`);
for (const { question: q } of items) t = writeAnswer(t, q, val(q), year);
let roundtrip = true;
for (const { question: q } of items) {
	const a = readAnswer(t, q);
	const want = q.kind === "inline" ? val(q) : val(q);
	if (!a.found || !sameValue(a.value, want)) { roundtrip = false; console.log("   mismatch", q.id, JSON.stringify(a)); }
}
ok(roundtrip, "every answer reads back as written");
ok(t.split("\n").length === note.split("\n").length + items.filter((i) => i.question.kind !== "inline").length * 2, "answers only replace the empty bullets (no lines lost or duplicated)");
ok(t.includes("- **January:** answer for month-0") && t.includes("- **Who helped me:** answer for helped-me") && t.includes("- **Who I helped:** answer for i-helped") && t.includes("**What am I most grateful for this year?**\n- first line for grateful") && t.includes("**What drained me?**\n- first line for drained") && t.includes("**If this year were a chapter in a book, what would I call it?**\n- first line for chapter-title\n- second line\n  - nested under it\n\n## Into 2027"), "month, helping, gratitude, energy and chapter-title answers look right");

// clearing an answer puts the empty bullet back
const proud = items.find((i) => i.question.id === "proud").question;
const cleared = writeAnswer(t, proud, "", year);
ok(readAnswer(cleared, proud).value === "" && cleared.includes("**What am I most proud of?**\n- \n"), "clearing an answer leaves an empty bullet");

// hand-written answers in the note (no bullet, extra bullets) are read
const hand = note.replace("**What surprised me?**\n- \n", "**What surprised me?**\nHow much I liked running\n- And winter\n");
ok(readAnswer(hand, items.find((i) => i.question.id === "surprised").question).value === "How much I liked running\nAnd winter", "reads answers typed by hand");

// a question removed from the note is added back in its own place, not at the end
const Q = (id) => items.find((i) => i.question.id === id).question;
const gone = note.replace("**What did I change my mind about?**\n- \n\n", "");
const back = writeAnswer(gone, Q("changed-mind"), "Lots", year);
ok(back === note.replace("**What did I change my mind about?**\n- \n", "**What did I change my mind about?**\n- Lots\n"), "a missing question is added back between the questions around it");
const goneFirst = note.replace("**What were the three biggest things that happened this year?**\n- \n\n", "");
ok(writeAnswer(goneFirst, Q("biggest"), "A move", year) === note.replace("**What were the three biggest things that happened this year?**\n- \n", "**What were the three biggest things that happened this year?**\n- A move\n"), "a missing first question goes back at the top of its section");
const goneInline = note.replace("- **Who helped me:** \n", "");
ok(writeAnswer(goneInline, Q("helped-me"), "Chris", year) === note.replace("- **Who helped me:** \n", "- **Who helped me:** Chris\n"), "a missing highlight goes back in the list, in order");
const goneSection = note.replace(/## What I learned\n[\s\S]*?(?=## Into 2027)/, "");
const sec = writeAnswer(goneSection, Q("tell-myself"), "Relax", year);
ok(sec.indexOf("## The highlight reel") < sec.indexOf("## What I learned\n\n**What would I tell myself on January 1, 2026?**\n- Relax\n\n## Into 2027"), "a missing section comes back in its place, with the answer under it");

// the chapter title, written the old way, is read and moved to the new form in place
const oldTitle = note.replace("**If this year were a chapter in a book, what would I call it?**\n- \n", "- **This year's chapter title:** The Big Move\n");
ok(readAnswer(oldTitle, Q("chapter-title")).value === "The Big Move", "reads a chapter title written the old way");
ok(writeAnswer(oldTitle, Q("chapter-title"), "The Big Move", year) === note.replace("**If this year were a chapter in a book, what would I call it?**\n- \n", "**If this year were a chapter in a book, what would I call it?**\n- The Big Move\n"), "rewrites an old chapter title in the new form, in its place");

// a note made by an earlier version (old sections, answers dumped at the end) is rebuilt in the current layout
ok(tidyNote(note, year) === null && tidyNote(t, year) === null, "a note in the current layout is left alone");
const custom = note.replace("## Month by month\n", "My own line under Look back.\n\n## Month by month\n");
ok(tidyNote(custom, year) === null, "a current note with the person's own text added is left alone");
const old = readFileSync(new URL("./old-note-2026.md", import.meta.url), "utf8");
const tidy = tidyNote(old, year);
const oldAnswers = old.match(/answer \d+/g);
ok(tidy !== null && oldAnswers.length === 37 && oldAnswers.every((a) => new RegExp(a + "(?!\\d)").test(tidy)), "every answer from the old note is kept");
ok(!/Retrospective|Wheel of Life|Start, stop, keep|## Planning|wheel-of-life|Vault Wrapped|Rate how happy/.test(tidy), "old sections, the old tip and empty old questions are gone");
ok((tidy.match(/^## /gm) || []).join("|") === "## |## |## |## |## |## " && ["## Look back", "## Month by month", "## The highlight reel", "## What I learned", "## Into 2027", "## From your vault (optional)"].every((h, i, a) => i === 0 || tidy.indexOf(a[i - 1]) < tidy.indexOf(h)), "the five sections in order, then the optional one");
const inSection = (id, title) => { const at = tidy.indexOf(Q(id).kind === "inline" ? `**${Q(id).text}:**` : `**${Q(id).text}**`); const heads = [...tidy.matchAll(/^## (.*)$/gm)].filter((m) => m.index < at); return heads.length && heads[heads.length - 1][1] === title; };
ok(inSection("grateful", "Look back") && inSection("energy", "Month by month") && inSection("drained", "Month by month") && inSection("helped-me", "The highlight reel") && inSection("i-helped", "The highlight reel") && inSection("chapter-title", "What I learned"), "answers that were dumped at the end are back in their own sections");
ok(tidy.includes("**What am I most proud of?**\n- answer 2\n\n**What am I most grateful for this year?**\n- answer 32\n\n**What was the hardest part") && tidy.includes("- **Person who made the biggest difference:** answer 23\n- **Who helped me:** answer 35\n- **Who I helped:** answer 36\n\n## What I learned") && tidy.includes("**If this year were a chapter in a book, what would I call it?**\n- answer 37\n\n## Into 2027"), "each moved answer sits in its place, in the note's format");
ok(tidy.split("\n").every((l, i, a) => !(l === "" && a[i + 1] === "")) && !/^- $/m.test(tidy.split("---\n\n## From your vault")[0].replace(/\*\*[^\n]*\*\*\n- \n/g, "")), "no double blank lines");
ok(tidyNote(tidy, year) === null, "tidying is done once");
const kept = tidyNote(old.replace("**What went well?**\n- ", "**What went well?**\n- The garden"), year);
ok(kept.includes("## Retrospective\n\n**What went well?**\n- The garden\n\n---"), "an answer to a question this version doesn't ask is kept, under its old heading");

// other text in the note is untouched
ok(!t.includes("Take a break") && !/Personal Retreat|Step \d/.test(t) && t.includes("> ```query\n> (tag:#win OR tag:#wins OR tag:#journal/win) path:2026\n> ```"), "optional section survives, with no steps or Personal Retreat mentions");
ok(["## Look back", "## Month by month", "## The highlight reel", "## What I learned", "## Into 2027"].every((h, i, a) => note.includes(h + "\n") && (i === 0 || note.indexOf(a[i - 1]) < note.indexOf(h))) && (note.match(/^## /gm) || []).length === 6, "the five sections, in order, plus the optional one");
ok(note.split("## Look back")[0].includes("[[#From your vault (optional)|From your vault]]") && note.includes("\n## From your vault (optional)\n"), "the tip links down to the optional section");
ok(note.includes("If you have Practical PKM Wrapped, open it next to this note.") && !/Vault Wrapped|Obsidian Wrapped/.test(note), "the tip names Practical PKM Wrapped, not its old names");
console.log(fail ? `${fail} failed` : "all passed");
process.exit(fail ? 1 : 0);
