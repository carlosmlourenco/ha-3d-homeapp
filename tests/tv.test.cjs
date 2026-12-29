// TV mode tests. Run: node tests/tv.test.cjs   (needs python3 and Playwright with Chromium)
const {chromium} = require('playwright'), {execFileSync} = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), assert = require('assert');
const skill = path.join(__dirname, '../skills/ha-3d-homeapp'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tv-')), file = path.join(dir, 'page.html');
execFileSync('python3', [path.join(skill, 'scripts/build.py'), path.join(skill, 'assets/house.example.js'), file]);
const only = process.argv[2], tests = [], test = (name, query, run, opts = {}) => tests.push({name, query, run, opts});

const focus = p => p.evaluate(() => { const e = document.activeElement; return JSON.stringify(e.dataset) == '{}' ? e.tagName + (e.id ? '#' + e.id : '') : JSON.stringify({...e.dataset}); });
const state = p => p.evaluate(() => JSON.parse(JSON.stringify(HOME3D.state)));
const at = (p, sel) => p.evaluate(s => document.querySelector(s).focus(), sel);
const press = async (p, ...keys) => { for (const k of keys) await p.keyboard.press(k); };
const css = (p, name) => p.evaluate(n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);

test('without tv: nothing changes', '', async p => {
 assert.equal(await p.evaluate(() => 'tv' in document.documentElement.dataset || 'palette' in document.documentElement.dataset), false);
 assert.equal(await p.evaluate(() => HOME3D.tv), false);
 await at(p, 'g[data-room=living]'); await press(p, 'Enter');
 assert.equal((await state(p)).lights.living, true);
 await p.evaluate(() => document.querySelector('[data-a=off]').click());
 assert.equal((await state(p)).lights.living, false);
 assert.equal(await p.locator('[role=alertdialog]').count(), 0);
}, {viewport:{width:900, height:600}});
test('the house picture does not react', '?tv=1', async p => {
 await p.evaluate(() => document.querySelector('g[data-room=living]').dispatchEvent(new MouseEvent('click', {bubbles:true})));
 assert.equal((await state(p)).lights.living, false);
 for (const k of ['ArrowRight','ArrowDown','ArrowRight','ArrowDown','ArrowUp','ArrowUp','ArrowLeft','ArrowDown','ArrowDown','ArrowRight','ArrowUp','Tab','Tab','Tab','Tab','Tab','Tab','Tab','Tab']) { await press(p, k); assert.equal(await p.evaluate(() => !!document.activeElement.closest('svg')), false, k); }
});
test('arrows', '?tv=1', async p => {
 assert.equal(await focus(p), '{"p":"home"}');
 await press(p, 'ArrowDown'); assert.equal(await focus(p), '{"p":"rooms"}');
 await press(p, 'ArrowUp', 'ArrowUp', 'ArrowUp'); assert.equal(await focus(p), '{"p":"home"}');
 await press(p, 'ArrowRight'); assert.equal(await focus(p), '{"v":"f0"}');
 await press(p, 'ArrowDown'); assert.match(await focus(p), /"a":/);
 await press(p, 'ArrowDown', 'ArrowDown'); assert.match(await focus(p), /"a":/);
 await press(p, 'ArrowUp'); assert.match(await focus(p), /"v":/);
 await press(p, 'ArrowLeft', 'ArrowLeft'); assert.equal(await focus(p), '{"p":"home"}');
});
test('buttons', '?tv=1', async p => {
 await press(p, 'ArrowDown', 'Enter'); await at(p, 'button[data-room=living]'); await press(p, 'Enter');
 assert.equal((await state(p)).lights.living, true); assert.equal(await focus(p), '{"room":"living"}');
 await at(p, '[data-p=p0]'); await press(p, 'Enter'); await at(p, '[data-t="0,1"]'); await press(p, 'Enter');
 assert.equal((await state(p)).ac[0].set, 23);
 await at(p, '[data-p=home]'); await press(p, 'Enter'); await at(p, '[data-a=blinds]'); await press(p, 'Enter');
 assert.equal((await state(p)).blinds.living, 0); assert.equal(await p.locator('[role=alertdialog]').count(), 0);
});
test('confirmation', '?tv=1', async p => {
 const ask = async () => { await at(p, '[data-a=off]'); await press(p, 'Enter'); }, open = () => p.locator('[role=alertdialog]').count(), lit = async () => (await state(p)).lights.kitchen;
 await ask(); assert.equal(await open(), 1); assert.equal(await focus(p), '{"c":"no"}'); assert.equal(await lit(), true);
 await press(p, 'Enter'); assert.equal(await open(), 0); assert.equal(await lit(), true); assert.equal(await focus(p), '{"a":"off"}');
 await ask(); await press(p, 'Escape'); assert.equal(await open(), 0); assert.equal(await lit(), true);
 await ask(); assert.equal(await p.evaluate(() => HOME3D.back()), true); assert.equal(await open(), 0); assert.equal(await lit(), true);
 await ask(); await press(p, 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowLeft'); assert.match(await focus(p), /"c":/);
 await press(p, 'Escape');
 // holding OK opens the question and does nothing else
 await at(p, '[data-a=off]'); await p.keyboard.down('Enter'); await p.evaluate(() => document.querySelector('[data-c=yes]').focus()); await p.keyboard.down('Enter'); await p.keyboard.down('Enter'); await p.keyboard.up('Enter');
 assert.equal(await open(), 1); assert.equal(await lit(), true); await press(p, 'Escape');
 await ask(); await press(p, 'ArrowRight'); assert.equal(await focus(p), '{"c":"yes"}'); await press(p, 'Enter');
 assert.equal(await open(), 0); assert.equal(await lit(), false);
});
test('a question about something that has changed is dropped', '?tv=1', async p => {
 await at(p, '[data-a=clean]'); await press(p, 'Enter'); await p.evaluate(() => HOME3D.set({cleaning:true})); // now the button says Stop
 await p.waitForTimeout(50); assert.equal(await p.locator('[role=alertdialog]').count(), 0); assert.equal(await focus(p), '{"a":"clean"}');
 await press(p, 'Enter'); assert.equal((await state(p)).cleaning, true); assert.equal(await focus(p), '{"c":"no"}');
});
test('a forgotten question closes', '?tv=1', async p => {
 await p.clock.install(); await p.reload(); await at(p, '[data-a=off]'); await press(p, 'Enter'); await p.clock.runFor(31000);
 assert.equal(await p.locator('[role=alertdialog]').count(), 0); assert.equal((await state(p)).lights.kitchen, true);
});
test('the picture comes back after the graphics chip resets', '?tv=1', async p => {
 const c = () => p.evaluate(() => { const c = document.querySelector('#scene canvas'), g = c.getContext('webgl2'), d = new Uint8Array(4); g.bindFramebuffer(g.FRAMEBUFFER, null); g.readPixels(c.width/2, c.height/2, 1, 1, g.RGBA, g.UNSIGNED_BYTE, d); return {v:getComputedStyle(c).visibility, a:d[3]}; });
 await p.waitForTimeout(1500); assert.ok((await c()).a > 0);
 await p.evaluate(() => { window.x = document.querySelector('#scene canvas').getContext('webgl2').getExtension('WEBGL_lose_context'); x.loseContext(); }); await p.waitForTimeout(200);
 assert.equal((await c()).v, 'hidden'); await p.evaluate(() => HOME3D.set({lights:{living:true}}));
 await p.evaluate(() => x.restoreContext()); await p.waitForTimeout(1500); const r = await c(); assert.equal(r.v, 'visible'); assert.ok(r.a > 0);
});
// Counts what the engine draws: `passes` in all, and `most` in one frame.
const COUNT = () => { const g = WebGL2RenderingContext.prototype, clear = g.clear; let frame = 0; window.passes = 0; window.most = 0; const tick = () => { frame = 0; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
 g.clear = function (m) { if (m == (this.COLOR_BUFFER_BIT | this.DEPTH_BUFFER_BIT)) { passes++; most = Math.max(most, ++frame); } return clear.call(this, m); }; };
const SLOW = {timeout:60000}; // computers without a graphics chip take their time
const redraw = p => p.evaluate(() => { passes = 0; HOME3D.set({lights:{kitchen:!HOME3D.state.lights.kitchen}}); }), drawn = p => p.evaluate(() => passes);
test('the drawing waits while the arrows are in use', '?tv=1', async p => {
 await p.waitForFunction(() => passes >= 32, null, SLOW); await redraw(p); await press(p, 'ArrowDown'); await p.waitForTimeout(30); const before = await drawn(p);
 for (let i = 0; i < 4; i++) { await p.waitForTimeout(150); assert.equal(await drawn(p), before, 'it drew between two arrows'); await press(p, i%2 ? 'ArrowDown' : 'ArrowUp'); }
 await p.waitForFunction(() => passes == 32, null, SLOW); // it finishes afterwards, with no pass lost or repeated
 assert.equal(await p.evaluate(() => most), 1, 'more than one pass in a frame');
}, {init:COUNT, viewport:{width:640, height:360}});
test('OK does not hold the drawing back', '?tv=1', async p => {
 await p.waitForFunction(() => passes >= 32, null, SLOW); await at(p, '[data-a=blinds]'); await p.evaluate(() => { passes = 0; }); await press(p, 'Enter'); await p.waitForTimeout(250); assert.ok(await drawn(p) > 0);
}, {init:COUNT, viewport:{width:640, height:360}});
test('without tv: arrows do not hold the drawing back', '', async p => {
 await p.waitForFunction(() => passes >= 16); await redraw(p); await press(p, 'ArrowDown'); await p.waitForTimeout(250); assert.ok(await drawn(p) > 6);
}, {init:COUNT, viewport:{width:900, height:600}});
test('focus survives new data', '?tv=1', async p => {
 await at(p, '[data-v=bld]'); await p.evaluate(() => HOME3D.set({weather:'rain'})); await p.waitForTimeout(50);
 assert.equal(await focus(p), '{"v":"bld"}');
});
test('back', '?tv=1', async p => {
 await press(p, 'ArrowDown', 'Enter'); assert.equal((await state(p)).page, 'rooms');
 assert.equal(await p.evaluate(() => HOME3D.back()), true); assert.equal((await state(p)).page, 'home');
 assert.equal(await p.evaluate(() => HOME3D.back()), false);
});
test('a long page without buttons scrolls', '?tv=1', async p => {
 await at(p, '[data-p=p1]'); await press(p, 'Enter', 'ArrowRight'); const top = () => p.evaluate(() => document.getElementById('m').scrollTop);
 await p.evaluate(() => { const d = document.createElement('div'); d.style.height = '2000px'; d.style.flex = 'none'; document.getElementById('m').append(d); });
 await press(p, 'ArrowDown'); assert.ok(await top() > 100); await press(p, 'ArrowLeft'); assert.equal(await focus(p), '{"p":"p1"}');
});
test('no WebGL2', '?tv=1', async p => {
 assert.equal(await p.evaluate(() => getComputedStyle(document.querySelector('#stage+.note')).display), 'block');
 await press(p, 'ArrowDown', 'Enter'); assert.equal((await state(p)).page, 'rooms');
}, {init:() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return t == 'webgl2' ? null : g.call(this, t, ...a); }; }, errors:true});
for (const [w, h, dpr] of [[1920,1080,1], [960,540,2], [1440,800,1], [1440,700,1], [1280,800,1]]) test(`fits ${w}x${h}`, '?tv=1', async p => {
 const r = await p.evaluate(() => ({b:Math.max(...[...document.querySelectorAll('#m .card:not(.phone)')].map(e => e.getBoundingClientRect().bottom)), a:Math.max(...[...document.querySelectorAll('#m .acts button')].map(e => e.getBoundingClientRect().right)), s:document.getElementById('scene').getBoundingClientRect(), app:document.getElementById('app').getBoundingClientRect()}));
 assert.ok(r.b <= h && r.b > h*.8, JSON.stringify(r)); assert.ok(r.a <= w); assert.ok(r.s.top >= 0 && r.s.bottom <= h && r.s.right <= w+1, JSON.stringify(r.s));
 assert.ok(r.s.height > h*.78 || r.s.width > w*.75, 'the house is small: '+JSON.stringify(r.s));
 assert.ok(Math.abs(r.app.width-w) < 2 && Math.abs(r.app.height-h) < 2, 'the panel does not fill the screen: '+JSON.stringify(r.app));
}, {viewport:{width:w, height:h}, deviceScaleFactor:dpr});
test('does not come up magnified', '?tv=1', async p => { // Android: a page wider than the screen makes the browser report a larger screen
 for (let i = 0; i < 3; i++) { await p.waitForTimeout(300); assert.deepEqual(await p.evaluate(() => [innerWidth, document.getElementById('app').style.transform]), [960, 'scale(0.5)']); await p.reload(); }
}, {viewport:{width:960, height:540}, deviceScaleFactor:2, isMobile:true});
const AC = [{name:'A', now:21, set:22, on:true, mode:'heat'}, {name:'B', now:21, set:18, on:true, mode:'cool'}, {name:'C', now:21, set:22, on:true, mode:'auto'}, {name:'D', now:21, set:18, on:true}, {name:'E', now:21, set:22, on:false, mode:'heat'}];
const modes = p => p.evaluate(ac => { HOUSE.pages[0].ac = ac; HOME3D.state.ac = ac; HOME3D.set({page:'p0'}); return [...document.querySelectorAll('[data-ac]')].map(e => [e.closest('.card').dataset.mode, e.textContent, getComputedStyle(e.closest('.card')).borderTopColor]); }, AC);
test('each air conditioner shows its mode', '?tv=1', async p => {
 const r = await modes(p); assert.deepEqual(r.map(q => q[0]), ['heat','cool','auto','cool','off']);
 assert.deepEqual(r.map(q => q[1]), ['Heating','Cooling','Automatic · heating','Cooling','Off']);
 assert.equal(new Set([0,1,2,4].map(i => r[i][2])).size, 4, 'two modes share a colour');
 await at(p, '[data-ac="0"]'); await press(p, 'Enter'); assert.equal(await p.evaluate(() => document.querySelector('[data-ac="0"]').closest('.card').dataset.mode), 'off');
});
test('without tv: air conditioners look the same', '', async p => assert.deepEqual((await modes(p)).map(q => q[0] ?? null), [null,null,null,null,null]), {viewport:{width:900, height:600}});
test('slideshow', '?tv=1', async p => {
 const page = async () => (await state(p)).page; await p.clock.install(); await p.reload(); await p.clock.runFor(60000); assert.equal(await page(), 'home');
 await press(p, 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown'); assert.equal(await focus(p), '{"show":""}'); await press(p, 'Enter');
 assert.equal(await p.getAttribute('[data-show]', 'aria-pressed'), 'true');
 assert.ok(await p.evaluate(() => { const b = document.querySelector('[data-show]').getBoundingClientRect(); return b.bottom > innerHeight*.94 && b.bottom <= innerHeight; }), 'the button is not at the bottom');
 for (const next of ['rooms', 'p0', 'p1', 'home', 'rooms']) { await p.clock.runFor(15000); assert.equal(await page(), next); assert.equal(await focus(p), '{"show":""}'); }
 await p.clock.runFor(10000); await press(p, 'ArrowUp'); await p.clock.runFor(10000); assert.equal(await page(), 'rooms', 'it moved while the remote was in use'); await p.clock.runFor(5000); assert.equal(await page(), 'p0');
 await at(p, '[data-p=home]'); await press(p, 'Enter'); await at(p, '[data-a=off]'); await press(p, 'Enter'); await p.clock.runFor(20000); assert.equal(await page(), 'home', 'it moved while a question was open'); await press(p, 'Escape');
 await at(p, '[data-show]'); await press(p, 'Enter'); assert.equal(await p.getAttribute('[data-show]', 'aria-pressed'), 'false'); await p.clock.runFor(60000); assert.equal(await page(), 'home');
});
test('without tv: no slideshow', '', async p => assert.equal(await p.locator('[data-show]').count(), 0));
test('palette b', '?tv=1&palette=b', async p => assert.equal(await css(p, '--acc'), '#e2714a'));
test('palette d', '?tv=1&palette=d', async p => { assert.equal(await css(p, '--acc'), '#ff7a4d'); assert.match(await p.evaluate(() => getComputedStyle(document.documentElement).backgroundImage), /^linear-gradient/); });
test('unknown palette', '?tv=1&palette=x', async p => assert.equal(await css(p, '--acc'), '#e8a04c'));
tests.push({name:'colours live only in palette.css', run:() => { for (const f of ['tv.css', 'tv.js']) assert.doesNotMatch(fs.readFileSync(path.join(skill, 'assets', f), 'utf8'), /#[0-9a-f]{3,8}\b(?=[;,})\s!'"])|rgba?\(|hsla?\(/i, f); }});

(async () => {
 const b = await chromium.launch({args:['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']}); let bad = 0;
 const one = async t => { if (only && !t.name.includes(only)) return; let p; try {
   if (t.query == null) await t.run(); else {
    p = await b.newPage({viewport:{width:1920, height:1080}, ...(({init, errors, ...page}) => page)(t.opts)}); const errors = []; p.on('pageerror', e => errors.push(e.message)); p.setDefaultTimeout(8000);
    if (t.opts.init) await p.addInitScript(t.opts.init); await p.goto('file://' + file + t.query); await t.run(p); assert.deepEqual(errors, []); }
   console.log('ok   ' + t.name); } catch (e) { bad++; console.log('FAIL ' + t.name + '\n     ' + e.message.split('\n').slice(0, 4).join('\n     ')); } finally { await p?.close(); } };
 const q = [...tests]; await Promise.all([1,2,3].map(async () => { while (q.length) await one(q.shift()); }));
 await b.close(); fs.rmSync(dir, {recursive:true}); console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})();
