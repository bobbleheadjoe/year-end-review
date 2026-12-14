"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/test-entry.ts
var test_entry_exports = {};
__export(test_entry_exports, {
  MONTHS: () => MONTHS,
  OPTIONAL_HEADING: () => OPTIONAL_HEADING,
  allQuestions: () => allQuestions,
  baseName: () => baseName,
  baseText: () => baseText,
  noteName: () => noteName,
  noteText: () => noteText,
  readAnswer: () => readAnswer,
  reviewYear: () => reviewYear,
  sameValue: () => sameValue,
  sections: () => sections,
  writeAnswer: () => writeAnswer
});
module.exports = __toCommonJS(test_entry_exports);

// src/content.ts
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var list = (id, text, extra = {}) => ({ id, kind: "list", text, ...extra });
var inline = (id, text, extra = {}) => ({ id, kind: "inline", text, ...extra });
function reviewYear(now = /* @__PURE__ */ new Date()) {
  return now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
}
function sections(year) {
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
        list("surprised", "What surprised me?")
      ]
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
        list("drained", "What drained me?")
      ]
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
        inline("i-helped", "Who I helped", { ask: "Who did I help this year?" })
      ]
    },
    {
      id: "learned",
      title: "What I learned",
      questions: [
        list("lessons", "What lessons am I taking with me?"),
        list("changed-mind", "What did I change my mind about?"),
        list("tell-myself", `What would I tell myself on January 1, ${year}?`),
        inline("chapter-title", "This year's chapter title", { ask: "If this year were a chapter in a book, what would I call it?", help: "One line is plenty." })
      ]
    },
    {
      id: "into-next",
      title: `Into ${next}`,
      questions: [
        list("carry", `What do I want to carry into ${next}?`),
        list("leave", `What do I want to leave in ${year}?`),
        list("true-next-year", "What's one thing I want to be true a year from now?")
      ]
    }
  ];
}
function allQuestions(year) {
  return sections(year).flatMap((section) => section.questions.map((question) => ({ question, section })));
}
function noteName(year) {
  return `${year} Year-End Review`;
}
function baseName(year) {
  return `${year} Year-End Review`;
}
function noteText(year) {
  const out = [];
  out.push("> [!tip] How to use this");
  out.push(
    "> Block out an hour, grab something warm to drink, and work through the questions below. Answer what you can and skip what you can't. Nobody else will read this, so be honest."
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
      if (inList)
        out.push("");
      inList = false;
      out.push(`**${q.text}**`);
      out.push("- ");
      out.push("");
    }
    if (inList)
      out.push("");
  }
  out.push("---");
  out.push("");
  out.push(OPTIONAL_HEADING);
  out.push("");
  out.push("You don't need anything below for the review. Open a section if it helps.");
  out.push("");
  const base = baseName(year);
  const box = (title, lines) => {
    out.push(`> [!example]- ${title}`);
    for (const l of lines)
      out.push(l ? `> ${l}` : ">");
    out.push("");
  };
  box(`Your notes from ${year}, month by month`, [
    "Everything you created this year, grouped by month. Daily notes are left out.",
    "",
    `![[${base}.base#Month by month]]`
  ]);
  box(`Your daily notes from ${year}, month by month`, [
    "Your journal and daily notes, grouped by month.",
    "",
    `![[${base}.base#Daily notes]]`
  ]);
  const query = (title, tags) => box(title, [
    `Anything you tagged ${tags.map((t) => "`#" + t + "`").join(tags.length > 2 ? ", " : " or ").replace(/, (`[^`]+`)$/, " or $1")} in a note from ${year}.`,
    "",
    "```query",
    `(${tags.map((t) => "tag:#" + t).join(" OR ")}) path:${year}`,
    "```"
  ]);
  query("Your wins", ["win", "wins", "journal/win"]);
  query("Your gratitude", ["gratitude", "journal/gratitude"]);
  query("Your lessons", ["lesson", "lessons", "journal/lesson"]);
  return out.join("\n").replace(/\n+$/, "\n");
}
var OPTIONAL_HEADING = "## From your vault (optional)";
var VAULT_LINK = "[[#From your vault (optional)|From your vault]]";
function baseText(year) {
  return `# Year-End Review: your notes from ${year}, month by month.
# A note's date comes from its "created" property, then a date at the start of its name, then the file's own date.
formulas:
  created: 'if(note.created, date(note.created), if(/^\\d{4}-\\d{2}-\\d{2}/.matches(file.basename), date(file.basename.slice(0, 10)), file.ctime))'
  month: 'formula.created.format("MM \xB7 MMMM")'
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

// src/answers.ts
var esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
function inlineRe(q) {
  return new RegExp(`^(\\s*[-*+]\\s+)\\*\\*${esc(q.text)}:\\*\\*(.*)$`);
}
function findLine(lines, q) {
  if (q.kind === "list") {
    const want = `**${q.text}**`;
    return lines.findIndex((l) => l.trim() === want);
  }
  const re = inlineRe(q);
  return lines.findIndex((l) => re.test(l));
}
function blockEnd(lines, start) {
  let i = start;
  while (i < lines.length) {
    const t = lines[i].trim();
    if (!t || t.startsWith("**") || t.startsWith("#") || t.startsWith(">") || t.startsWith("```") || t === "---")
      break;
    i++;
  }
  return i;
}
var BULLET = /^[-*+]\s?/;
function blockToValue(block) {
  return block.map((l) => /^\s/.test(l) ? l.trimEnd() : l.replace(BULLET, "").trimEnd()).filter((l) => l.trim() !== "").join("\n");
}
function valueToBlock(value) {
  const lines = value.split(/\r?\n/).map((l) => l.trimEnd()).filter((l) => l.trim() !== "");
  if (!lines.length)
    return ["- "];
  return lines.map((l) => /^\s/.test(l) ? l : `- ${l.replace(BULLET, "")}`);
}
function readAnswer(text, q) {
  const lines = text.split(/\r?\n/);
  const i = findLine(lines, q);
  if (i < 0)
    return { found: false, value: "" };
  if (q.kind === "inline") {
    const m = inlineRe(q).exec(lines[i]);
    return { found: true, value: (m?.[2] ?? "").trim() };
  }
  const end = blockEnd(lines, i + 1);
  return { found: true, value: blockToValue(lines.slice(i + 1, end)) };
}
function insertAt(lines) {
  const opt = lines.findIndex((l) => l.trim() === OPTIONAL_HEADING);
  if (opt < 0)
    return lines.length;
  let i = opt - 1;
  while (i > 0 && lines[i].trim() === "")
    i--;
  return lines[i].trim() === "---" ? i : opt;
}
function writeAnswer(text, q, value) {
  const lines = text.split(/\r?\n/);
  const i = findLine(lines, q);
  const oneLine = value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(" ");
  if (i < 0) {
    let add;
    if (q.kind === "inline")
      add = [`- **${q.text}:** ${oneLine}`];
    else
      add = [`**${q.text}**`, ...valueToBlock(value)];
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
function sameValue(a, b) {
  return blockToValue(valueToBlock(a)) === blockToValue(valueToBlock(b));
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  MONTHS,
  OPTIONAL_HEADING,
  allQuestions,
  baseName,
  baseText,
  noteName,
  noteText,
  readAnswer,
  reviewYear,
  sameValue,
  sections,
  writeAnswer
});
