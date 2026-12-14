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
  tidyNote: () => tidyNote,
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
        list("chapter-title", "If this year were a chapter in a book, what would I call it?", { help: "One line is plenty.", aliases: [{ kind: "inline", text: "This year's chapter title" }] })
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
var inlineRe = (text) => new RegExp(`^(\\s*[-*+]\\s+)\\*\\*${esc(text)}:\\*\\*(.*)$`);
var INLINE_ITEM = /^\s*[-*+]\s+\*\*[^*]+:\*\*/;
function findForm(lines, kind, text) {
  if (kind === "list") {
    const want = `**${text}**`;
    return lines.findIndex((l) => l.trim() === want);
  }
  const re = inlineRe(text);
  return lines.findIndex((l) => re.test(l));
}
function findSpot(lines, q) {
  const i = findForm(lines, q.kind, q.text);
  if (i >= 0)
    return { i, kind: q.kind, text: q.text, alias: false };
  for (const a of q.aliases ?? []) {
    const j = findForm(lines, a.kind, a.text);
    if (j >= 0)
      return { i: j, kind: a.kind, text: a.text, alias: true };
  }
  return null;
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
function spanOf(lines, s) {
  return s.kind === "inline" ? [s.i, s.i + 1] : [s.i, blockEnd(lines, s.i + 1)];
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
var oneLine = (value) => value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join(" ");
function valueAt(lines, s) {
  if (s.kind === "inline")
    return (inlineRe(s.text).exec(lines[s.i])?.[2] ?? "").trim();
  return blockToValue(lines.slice(s.i + 1, blockEnd(lines, s.i + 1)));
}
function readAnswer(text, q) {
  const lines = text.split(/\r?\n/);
  const s = findSpot(lines, q);
  if (!s)
    return { found: false, value: "" };
  return { found: true, value: valueAt(lines, s) };
}
function bodyEnd(lines) {
  const opt = lines.findIndex((l) => l.trim() === OPTIONAL_HEADING);
  if (opt < 0)
    return lines.length;
  let i = opt - 1;
  while (i > 0 && lines[i].trim() === "")
    i--;
  return lines[i].trim() === "---" ? i : opt;
}
var headingAt = (lines, title) => lines.findIndex((l) => l.trim() === `## ${title}`);
function chunkFor(q, value) {
  return q.kind === "inline" ? [`- **${q.text}:** ${oneLine(value)}`] : [`**${q.text}**`, ...valueToBlock(value)];
}
function blankAt(lines, i) {
  if (i < lines.length && lines[i].trim() !== "")
    lines.splice(i, 0, "");
}
function insertMissing(lines, q, value, year) {
  const secs = sections(year);
  const sec = secs.find((s) => s.questions.some((x) => x.id === q.id));
  const chunk = chunkFor(q, value);
  const end = bodyEnd(lines);
  if (!sec) {
    lines.splice(end, 0, ...chunk, "");
    return;
  }
  const k = sec.questions.findIndex((x) => x.id === q.id);
  const here = (x) => {
    const i = findForm(lines, x.kind, x.text);
    return i >= 0 && i < end ? i : -1;
  };
  for (let j = k - 1; j >= 0; j--) {
    const p = sec.questions[j];
    const i = here(p);
    if (i < 0)
      continue;
    if (p.kind === "inline" && q.kind === "inline") {
      lines.splice(i + 1, 0, ...chunk);
      return;
    }
    let after = i + 1;
    if (p.kind === "inline")
      while (after < lines.length && INLINE_ITEM.test(lines[after]))
        after++;
    else
      after = blockEnd(lines, i + 1);
    lines.splice(after, 0, "", ...chunk);
    blankAt(lines, after + 1 + chunk.length);
    return;
  }
  for (let j = k + 1; j < sec.questions.length; j++) {
    const n = sec.questions[j];
    const i = here(n);
    if (i < 0)
      continue;
    if (q.kind === "inline" && n.kind === "inline")
      lines.splice(i, 0, ...chunk);
    else
      lines.splice(i, 0, ...chunk, "");
    return;
  }
  const h = headingAt(lines, sec.title);
  if (h >= 0 && h < end) {
    let at2 = h + 1;
    while (at2 < lines.length && lines[at2].trim() === "")
      at2++;
    if (sec.intro && lines[at2]?.trim() === sec.intro) {
      at2++;
      while (at2 < lines.length && lines[at2].trim() === "")
        at2++;
    }
    const pre2 = lines[at2 - 1]?.trim() ? [""] : [];
    lines.splice(at2, 0, ...pre2, ...chunk, "");
    return;
  }
  const later = secs.slice(secs.indexOf(sec) + 1).map((s) => headingAt(lines, s.title)).find((i) => i >= 0 && i < end);
  const at = later ?? end;
  const pre = at > 0 && lines[at - 1].trim() ? [""] : [];
  lines.splice(at, 0, ...pre, `## ${sec.title}`, "", ...sec.intro ? [sec.intro, ""] : [], ...chunk, "");
}
function writeAnswer(text, q, value, year) {
  const lines = text.split(/\r?\n/);
  let s = findSpot(lines, q);
  if (s?.alias) {
    const [a, b] = spanOf(lines, s);
    lines.splice(a, b - a);
    if (a > 0 && a < lines.length && lines[a - 1].trim() === "" && lines[a].trim() === "")
      lines.splice(a, 1);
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
function sameValue(a, b) {
  return blockToValue(valueToBlock(a)) === blockToValue(valueToBlock(b));
}
var OLD_HEADINGS = ["## Retrospective", "## Wheel of Life", "## Start, stop, keep", "## Planning"];
var OLD_LINES = ["Rate how happy you are with each area of your life right now, from 1 to 10. Be honest, not aspirational and not pessimistic."];
function tidyNote(text, year) {
  const lines = text.split(/\r?\n/);
  const end = bodyEnd(lines);
  const secs = sections(year);
  const under = [];
  let cur = "";
  for (let i = 0; i < end; i++) {
    const t = lines[i].trim();
    if (/^#{1,2} /.test(t))
      cur = t;
    under[i] = cur;
  }
  let needs = lines.slice(0, end).some((l) => OLD_HEADINGS.includes(l.trim()));
  const spots = [];
  for (const sec of secs)
    for (const q of sec.questions) {
      const s = findSpot(lines, q);
      if (!s || s.i >= end)
        continue;
      spots.push({ q, s });
      if (s.alias || under[s.i] !== `## ${sec.title}`)
        needs = true;
    }
  if (!needs)
    return null;
  let out = noteText(year);
  if (end < lines.length) {
    const fresh = out.split("\n");
    out = [...fresh.slice(0, bodyEnd(fresh)), ...lines.slice(end)].join("\n");
  }
  const used = /* @__PURE__ */ new Set();
  for (const { q, s } of spots) {
    const [a, b] = spanOf(lines, s);
    for (let i = a; i < b; i++)
      used.add(i);
    const v = valueAt(lines, s);
    if (v.trim())
      out = writeAnswer(out, q, v, year);
  }
  const template = new Set(
    noteText(year).split("\n").map((l) => l.trim()).filter(Boolean)
  );
  let start = 0;
  let front = [];
  if (lines[0]?.trim() === "---") {
    const close = lines.findIndex((l, i) => i > 0 && l.trim() === "---");
    if (close > 0 && close < end) {
      front = lines.slice(0, close + 1);
      start = close + 1;
    }
  }
  const kept = /* @__PURE__ */ new Map();
  const keep = (heading, chunk) => {
    if (!kept.has(heading))
      kept.set(heading, []);
    kept.get(heading).push(chunk);
  };
  const firstHeading = lines.findIndex((l, i) => i >= start && /^#{1,2} /.test(l.trim()));
  for (let i = start; i < end; i++) {
    if (used.has(i))
      continue;
    const raw = lines[i];
    const t = raw.trim();
    if (!t)
      continue;
    if (t.startsWith(">") && (firstHeading < 0 || i < firstHeading))
      continue;
    if (/^#{1,2} /.test(t))
      continue;
    if (template.has(t) || OLD_LINES.includes(t))
      continue;
    if (t.startsWith("```")) {
      let j = i + 1;
      while (j < end && !lines[j].trim().startsWith("```"))
        j++;
      const inside = lines.slice(i + 1, j).filter((l) => l.trim());
      if (inside.length)
        keep(under[i], lines.slice(i, Math.min(j + 1, end)));
      i = j;
      continue;
    }
    if (/^\*\*.+\*\*$/.test(t)) {
      const b = blockEnd(lines, i + 1);
      if (blockToValue(lines.slice(i + 1, b)).trim())
        keep(under[i], lines.slice(i, b));
      i = b - 1;
      continue;
    }
    if (INLINE_ITEM.test(raw)) {
      if (raw.replace(INLINE_ITEM, "").trim())
        keep(under[i], [raw]);
      continue;
    }
    if (/^[-*+]\s*$/.test(t))
      continue;
    keep(under[i], [raw]);
  }
  if (!kept.size && !front.length)
    return out === text ? null : out;
  const o = out.split("\n");
  const byTitle = /* @__PURE__ */ new Map();
  for (const [heading, chunks] of kept) {
    const title = heading && !secs.some((s) => `## ${s.title}` === heading) ? heading.replace(/^# /, "## ") : "## Also in this review";
    byTitle.set(title, [...byTitle.get(title) ?? [], ...chunks]);
  }
  const groups = [...byTitle].map(([title, chunks]) => [title, "", chunks.map((c) => c.join("\n")).join("\n\n")].join("\n"));
  if (groups.length) {
    const at = bodyEnd(o);
    o.splice(at, 0, ...groups.join("\n\n").split("\n"), "");
  }
  if (front.length)
    o.unshift(...front, "");
  const result = o.join("\n");
  return result === text ? null : result;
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
  tidyNote,
  writeAnswer
});
