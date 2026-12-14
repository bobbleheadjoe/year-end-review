// node test/answers.test.mjs : checks the note text the plugin writes and how answers are read and written.
import { execSync } from "node:child_process";
import { createRequire } from "node:module";
const root = new URL("..", import.meta.url).pathname;
execSync(`npx esbuild src/test-entry.ts --bundle --format=cjs --platform=node --outfile=test/build/core.cjs --log-level=warning`, { cwd: root, stdio: "inherit" });
const require = createRequire(import.meta.url);
const { noteText, allQuestions, readAnswer, writeAnswer, sameValue } = require("./build/core.cjs");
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
for (const { question: q } of items) t = writeAnswer(t, q, val(q));
let roundtrip = true;
for (const { question: q } of items) {
	const a = readAnswer(t, q);
	const want = q.kind === "inline" ? val(q) : val(q);
	if (!a.found || !sameValue(a.value, want)) { roundtrip = false; console.log("   mismatch", q.id, JSON.stringify(a)); }
}
ok(roundtrip, "every answer reads back as written");
ok(t.split("\n").length === note.split("\n").length + items.filter((i) => i.question.kind !== "inline").length * 2, "answers only replace the empty bullets (no lines lost or duplicated)");
ok(t.includes("- **January:** answer for month-0") && t.includes("- **Who helped me:** answer for helped-me") && t.includes("- **Who I helped:** answer for i-helped") && t.includes("**What am I most grateful for this year?**\n- first line for grateful") && t.includes("**What drained me?**\n- first line for drained") && t.includes("- **This year's chapter title:** answer for chapter-title\n\n## Into 2027"), "month, helping, gratitude, energy and chapter-title answers look right");

// clearing an answer puts the empty bullet back
const proud = items.find((i) => i.question.id === "proud").question;
const cleared = writeAnswer(t, proud, "");
ok(readAnswer(cleared, proud).value === "" && cleared.includes("**What am I most proud of?**\n- \n"), "clearing an answer leaves an empty bullet");

// hand-written answers in the note (no bullet, extra bullets) are read
const hand = note.replace("**What surprised me?**\n- \n", "**What surprised me?**\nHow much I liked running\n- And winter\n");
ok(readAnswer(hand, items.find((i) => i.question.id === "surprised").question).value === "How much I liked running\nAnd winter", "reads answers typed by hand");

// a question removed from the note is added back before the optional section
const gone = note.replace("**What did I change my mind about?**\n- \n\n", "");
const changed = items.find((i) => i.question.id === "changed-mind").question;
const back = writeAnswer(gone, changed, "Lots");
ok(readAnswer(back, changed).value === "Lots" && back.indexOf("**What did I change my mind about?**") < back.indexOf("## From your vault (optional)"), "a missing question is added back before the optional section");

// other text in the note is untouched
ok(!t.includes("Take a break") && !/Personal Retreat|Step \d/.test(t) && t.includes("> ```query\n> (tag:#win OR tag:#wins OR tag:#journal/win) path:2026\n> ```"), "optional section survives, with no steps or Personal Retreat mentions");
ok(["## Look back", "## Month by month", "## The highlight reel", "## What I learned", "## Into 2027"].every((h, i, a) => note.includes(h + "\n") && (i === 0 || note.indexOf(a[i - 1]) < note.indexOf(h))) && (note.match(/^## /gm) || []).length === 6, "the five sections, in order, plus the optional one");
ok(note.split("## Look back")[0].includes("[[#From your vault (optional)|From your vault]]") && note.includes("\n## From your vault (optional)\n"), "the tip links down to the optional section");
ok(note.includes("If you have Practical PKM Wrapped, open it next to this note.") && !/Vault Wrapped|Obsidian Wrapped/.test(note), "the tip names Practical PKM Wrapped, not its old names");
console.log(fail ? `${fail} failed` : "all passed");
process.exit(fail ? 1 : 0);
