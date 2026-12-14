// Walks through the review: start, answer, skip, a month with reminders, the year's wins, the end, close mid-answer and resume.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const plugin = app.plugins.plugins['year-end-review'];
const out = {};
let m = await plugin.start(2026);
for (let i = 0; i < 80 && !m.contentEl.querySelector('.yer-actions button'); i++) await sleep(100);
const note = app.vault.getAbstractFileByPath('Year-End Review/2026 Year-End Review.md');
const base = app.vault.getAbstractFileByPath('Year-End Review/2026 Year-End Review.base');
out.created = { note: !!note, base: !!base };
out.intro = m.contentEl.innerText.slice(0, 220);
const click = (text) => { const b = [...m.contentEl.querySelectorAll('button')].find((x) => x.textContent === text); if (!b) throw new Error('no button ' + text); b.click(); };
const type = (v) => { const t = m.contentEl.querySelector('textarea'); t.value = v; t.dispatchEvent(new Event('input')); };
const enter = () => m.contentEl.querySelector('textarea').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
const primary = () => m.contentEl.querySelector('.yer-foot .mod-cta').textContent;
click('Start');
out.q1 = { index: m.index, head: m.contentEl.querySelector('.yer-head').innerText, q: m.contentEl.querySelector('.yer-question').textContent, primaryEmpty: primary() };
type('Moved into the new studio\nand launched the cohort');
out.q1.primaryTyped = primary();
enter();
out.afterEnter = m.items[m.index].question.id;
// "proud" shows every win tagged this year, in its own scrolling list
await sleep(1500);
const ul = m.contentEl.querySelector('.yer-wins');
out.proud = { label: m.contentEl.querySelector('.yer-jogger .yer-label')?.textContent ?? null, wins: ul?.children.length ?? 0, listScrolls: ul ? ul.scrollHeight > ul.clientHeight : null, fade: ul?.classList.contains('has-more') ?? null };
click('Skip');
out.afterSkip = m.items[m.index].question.id;
// "grateful" shows every line tagged #gratitude this year, with the tag taken off
await sleep(1200);
const gl = m.contentEl.querySelector('.yer-wins');
out.grateful = { q: m.contentEl.querySelector('.yer-question').textContent, label: m.contentEl.querySelector('.yer-jogger .yer-label')?.textContent ?? null, first: gl?.children[0]?.textContent ?? null, tagLeft: !!gl && /#gratitude/.test(gl.textContent) };
// the two helping questions sit in the highlight reel
m.showQuestion(m.items.findIndex((x) => x.question.id === 'helped-me'));
out.helped = { head: m.contentEl.querySelector('.yer-head').innerText.split('\n')[0], q: m.contentEl.querySelector('.yer-question').textContent };
type('My wife, and the Library community');
click('Next');
out.helped.next = m.contentEl.querySelector('.yer-question').textContent;
// month: March has tagged wins
m.showQuestion(m.items.findIndex((x) => x.question.id === 'month-2'));
await sleep(1500);
out.month = { q: m.contentEl.querySelector('.yer-question').textContent, jogger: m.contentEl.querySelector('.yer-jogger').innerText.slice(0, 200) };
type('Moved into the studio');
enter();
m.showQuestion(m.items.findIndex((x) => x.question.id === 'month-0'));
await sleep(800);
out.januaryIntro = m.contentEl.querySelector('.yer-intro')?.innerText ?? null;
// after the January 1 question comes the chapter title, then "Into 2027"
m.showQuestion(m.items.findIndex((x) => x.question.id === 'tell-myself'));
click('Skip');
out.afterLearned = { id: m.items[m.index].question.id, head: m.contentEl.querySelector('.yer-head')?.innerText ?? null };
// the last question and the end
m.showQuestion(m.items.length - 1);
out.last = { id: m.items[m.index].question.id, primary: primary() };
type('Run a half marathon');
click('Finish');
out.end = { screen: m.screen, text: m.contentEl.innerText.slice(0, 200) };
// close in the middle of typing: the answer is still saved
m.showQuestion(m.items.findIndex((x) => x.question.id === 'lessons'));
type('Ship smaller things, sooner');
m.close();
await sleep(300);
await m.saving;
await sleep(800);
const text = await app.vault.read(note);
out.note = {
  biggest: text.includes('**What were the three biggest things that happened this year?**\n- Moved into the new studio\n- and launched the cohort'),
  proud: text.includes('**What am I most proud of?**\n- \n'),
  march: text.includes('- **March:** Moved into the studio'),
  last: text.includes("**What's one thing I want to be true a year from now?**\n- Run a half marathon"),
  lessons: text.includes('**What lessons am I taking with me?**\n- Ship smaller things, sooner'),
  helpedMe: text.includes('- **Who helped me:** My wife, and the Library community'),
  noProperties: !text.startsWith('---'),
};
// reopen: resumes
m = await plugin.start(2026);
for (let i = 0; i < 80 && !m.contentEl.querySelector('.yer-actions button'); i++) await sleep(100);
out.reopen = m.contentEl.innerText.slice(0, 160).replace(/\n/g, ' | ');
click('Pick up where I left off');
out.resumeAt = m.items[m.index].question.id;
m.close();
return out;
