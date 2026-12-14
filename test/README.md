# Testing Year-End Review

1. `node test/answers.test.mjs` checks the note the plugin writes and how answers are read and written (no Obsidian needed).
2. Build: `npm run build`.
3. Make a test vault. The Practical PKM Wrapped generator gives one with a year of daily notes and dated notes:
   `python3 ~/Documents/Claude/vault-wrapped/test/make_vault.py <scratch>/vaults/Sample ~/Documents/Claude/vault-wrapped`.
   Add a few lines tagged `#win`, `#journal/win`, `#gratitude` and `#lesson` to some 2026 daily notes, copy `main.js`, `manifest.json` and `styles.css` into `.obsidian/plugins/year-end-review/`, and add `year-end-review` to `.obsidian/community-plugins.json`.
4. Make `<scratch>/userdata/`, copy the newest `~/Library/Application Support/obsidian/obsidian-*.asar` into it, and write `userdata/obsidian.json` as `{"vaults":{"a1b2c3d4e5f60719":{"path":"<vault>","ts":0,"open":true}}}`.
5. Launch hidden: `open -n -g -j -a /Applications/Obsidian.app --args --user-data-dir=<scratch>/userdata --remote-debugging-port=9392`, then straight away `node test/cdp.mjs 9392 test/js/hide.js`, then `node test/cdp.mjs 9392 test/js/enable.js`.
6. Run:
   - `node test/cdp.mjs 9392 test/js/flow.js` walks through the review (answer, skip, the year's wins, a month with reminders, the end, closing mid-answer, resuming) and reports what landed in the note. Delete the test note between runs, or it resumes the old one.
   - `node test/cdp.mjs 9392 test/js/fit.js` shows every question at 1204 x 642 (a small screencast window). `bad` must be empty: nothing may scroll or spill out of the window. Fix that by laying things out differently, never by making text smaller.
   - `node test/shots.mjs 9392 <outdir>` screenshots each kind of screen and the note. Look at them at half their pixel size (real size on screen).
7. Quit: `node test/cdp.mjs 9392 test/js/quit.js`. Also try a vault with nothing in it but the plugin.
