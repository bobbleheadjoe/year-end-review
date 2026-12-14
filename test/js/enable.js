for (let i = 0; i < 60 && !(window.app && app.workspace); i++) await new Promise((r) => setTimeout(r, 500));
await new Promise((r) => app.workspace.onLayoutReady(r));
if (!app.plugins.isEnabled()) await app.plugins.setEnable(true);
for (let i = 0; i < 60 && !app.plugins.plugins['year-end-review']; i++) await new Promise((r) => setTimeout(r, 500));
for (let i = 0; i < 60 && Object.keys(app.metadataCache.resolvedLinks).length < app.vault.getMarkdownFiles().length; i++) await new Promise((r) => setTimeout(r, 500));
document.querySelectorAll('.modal-container').forEach((m) => m.remove());
const ribbon = document.querySelector('.side-dock-ribbon-action[aria-label="Start my year-end review"]');
return { vault: app.vault.getName(), version: window.require('electron').ipcRenderer.sendSync('version'), loaded: !!app.plugins.plugins['year-end-review'], notes: app.vault.getMarkdownFiles().length, ribbon: !!ribbon, ribbonIcon: !!ribbon?.querySelector('svg'), command: !!app.commands.findCommand('year-end-review:start') };
