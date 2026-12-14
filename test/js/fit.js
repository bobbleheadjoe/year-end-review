// Shows every question at 1204 x 642 (a small screencast window) and lists any that need scrolling or spill out of the window.
const w = window.require('@electron/remote').getCurrentWindow();
w.setSize(1204, 642);
await new Promise((r) => setTimeout(r, 500));
const p = app.plugins.plugins['year-end-review'];
const m = p.modal ?? (await p.start(2026));
for (let i = 0; i < 80 && !m.contentEl.querySelector('button'); i++) await new Promise((r) => setTimeout(r, 100));
const bad = [];
let tallest = 0, tallestId = '';
for (let i = 0; i < m.items.length; i++) {
  m.showQuestion(i);
  await new Promise((r) => setTimeout(r, m.items[i].question.jogger ? 700 : 60));
  const modal = m.modalEl;
  const r = modal.getBoundingClientRect();
  if (r.height > tallest) { tallest = Math.round(r.height); tallestId = m.items[i].question.id; }
  const scrolls = modal.scrollHeight > modal.clientHeight + 1;
  if (scrolls || r.top < 0 || r.bottom > window.innerHeight) bad.push({ id: m.items[i].question.id, height: Math.round(r.height), scrolls });
}
const sizes = { question: getComputedStyle(m.contentEl.querySelector('.yer-question')).fontSize, intro: getComputedStyle(m.contentEl.querySelector('.yer-head')).fontSize, input: getComputedStyle(m.contentEl.querySelector('textarea')).fontSize };
m.close();
return { window: [window.innerWidth, window.innerHeight], tallest, tallestId, bad, sizes };
