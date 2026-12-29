// TV mode, on with ?tv=1: the remote's arrows move between buttons, OK presses, risky buttons ask first.
// HOME3D.back() is for the Android app: true when Back closed something, false when there is nothing left to close.
if (HOME3D.tv) (() => {
const H = window.HOUSE, T = HOME3D.text, app = document.getElementById('app'), nav = document.getElementById('nav'), main = document.getElementById('m');
const CONFIRM = H.confirm || ['garage', 'off', 'clean'];
let last = null, page = HOME3D.state.page, ask = null, sure = false;

// Drawn for 1920 x 1080 and scaled. Whatever is left over on wider or taller screens is used too, so there are no empty bands.
// clientWidth and not innerWidth: Android makes innerWidth larger while the page is still wider than the screen.
const fit = () => { const {clientWidth:w, clientHeight:h} = document.documentElement, k = Math.min(w/1920, h/1080); app.style.width = w/k+'px'; app.style.height = h/k+'px'; app.style.transform = `scale(${k})`; };
// Auto-rotate: goes round the pages by itself. Using the remote starts the wait again, and an open question stops it.
const EVERY = H.slideshow || 15, menu = nav.parentElement, show = document.createElement('button'); let playing = false, turn = 0, awake = null;
const label = () => { show.setAttribute('aria-pressed', playing); show.innerHTML = HOME3D.icon(playing ? 'pause' : 'play')+'<span><b></b><small></small></span>'; show.querySelector('b').textContent = T.show; show.querySelector('small').textContent = playing ? `${T.every} ${EVERY} s` : T.showOff; };
const wait = () => { clearTimeout(turn); if (playing) turn = setTimeout(() => { if (!ask && !document.hidden) { const all = [...nav.querySelectorAll('button')], i = all.findIndex(b => b.dataset.p == HOME3D.state.page); HOME3D.set({page:all[(i+1)%all.length].dataset.p}); } wait(); }, EVERY*1000); };
// Keeps the TV from going to its screen saver. The browser lets go by itself when the app leaves the screen.
const stayAwake = async () => { try { if (playing && !document.hidden) { const w = await navigator.wakeLock.request('screen'); if (awake) awake.release(); awake = w; if (!playing) { awake = null; w.release(); } } else if (awake) { awake.release(); awake = null; } } catch (e) { console.warn('The TV may go to its screen saver: '+e.message); } };
show.dataset.show = ''; label(); menu.append(show);
show.addEventListener('click', () => { playing = !playing; label(); wait(); stayAwake(); });
addEventListener('keydown', wait, true); document.addEventListener('visibilitychange', stayAwake);

const mark = () => { document.documentElement.dataset.page = HOME3D.state.page; };
addEventListener('resize', fit); fit(); mark();
main.tabIndex = -1;

const shown = e => !e.disabled && e.getClientRects().length > 0;
const list = root => [...root.querySelectorAll('button')].filter(shown);
const key = e => JSON.stringify(e.dataset), here = () => nav.querySelector('[aria-current]');
const go = e => { if (!e) return; e.focus({preventScroll:true}); if (main.contains(e)) e.scrollIntoView({block:'nearest'}); };
const zone = () => ask || (main.contains(document.activeElement) ? main : menu);

// The panel rebuilds its buttons whenever data arrives: put the focus back on the same one.
const restore = () => {
 mark(); if (ask && !ask.still()) return close(); // the garage opened by itself, say: the question no longer fits
 if (HOME3D.state.page != page) { page = HOME3D.state.page; main.scrollTop = 0; }
 const a = document.activeElement; if (a && a != document.body && a.isConnected) return;
 go(list(ask || app).find(e => key(e) == last) || (ask ? list(ask)[0] : here()));
};
addEventListener('focusin', e => { if (e.target.matches('button') && !(ask && !ask.contains(e.target))) last = key(e.target); });
new MutationObserver(restore).observe(app, {childList:true, subtree:true});

const close = () => { if (!ask) return false; const b = ask.button; clearTimeout(ask.timer); ask.remove(); ask = null; last = b; restore(); return true; };
function question(b) {
 const what = b.textContent, k = key(b); ask = document.createElement('div'); ask.className = 'ask'; ask.button = k;
 ask.setAttribute('role', 'alertdialog'); ask.setAttribute('aria-modal', 'true'); ask.setAttribute('aria-labelledby', 'askt');
 ask.innerHTML = '<div><h2 id="askt"></h2><p><button data-c="no"></button><button data-c="yes"></button></p></div>';
 const [no, yes] = ask.querySelectorAll('button'); ask.querySelector('h2').textContent = what + '?'; no.textContent = T.cancel; yes.textContent = T.confirm;
 ask.still = () => list(main).find(e => key(e) == k && e.textContent == what);
 ask.yes = () => { const now = ask.still(); close(); if (now) { sure = true; try { now.click(); } finally { sure = false; } } };
 ask.timer = setTimeout(close, 30000); app.append(ask); go(no);
}
addEventListener('click', e => {
 const b = e.target.closest && e.target.closest('button'); if (sure || !b) return;
 if (ask || CONFIRM.includes(b.dataset.a)) { e.preventDefault(); e.stopImmediatePropagation(); }
 if (!ask) { if (CONFIRM.includes(b.dataset.a)) question(b); } else if (b.dataset.c == 'yes') ask.yes(); else if (b.dataset.c == 'no') close();
}, true);

HOME3D.back = () => { if (close()) return true; if (HOME3D.state.page == 'home') return false; last = null; document.activeElement.blur(); HOME3D.set({page:'home'}); go(here()); return true; };

const mid = e => { const r = e.getBoundingClientRect(); return [r.left+r.width/2, r.top+r.height/2]; };
// Nearest button in that direction; drifting sideways costs 2.2 times more than going straight.
function nearest(from, all, [dx, dy]) {
 const [x, y] = mid(from); let best = null, cost = 1/0;
 for (const e of all) { const [X, Y] = mid(e), ahead = (X-x)*dx+(Y-y)*dy, side = Math.abs((X-x)*dy)+Math.abs((Y-y)*dx), c = ahead+side*2.2; if (e != from && ahead > 4 && (dy || side < ahead*2) && c < cost) { cost = c; best = e; } }
 return best;
}
const ARROW = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]};
addEventListener('keydown', e => {
 if (e.key == 'Escape') { e.preventDefault(); HOME3D.back(); return; }
 if (e.key == 'Enter' || e.key == ' ') { if (e.repeat) e.preventDefault(); return; } // holding OK presses once
 if (e.key == 'Tab') { e.preventDefault(); const all = list(ask || app), i = all.indexOf(document.activeElement); go(all[(i+(e.shiftKey ? -1 : 1)+all.length)%all.length]); return; }
 const d = ARROW[e.key]; if (!d) return; e.preventDefault();
 const a = document.activeElement, z = zone(); if (!a || a == document.body) return restore();
 if (a == main) { if (d[0] < 0) go(here()); else if (d[1]) main.scrollBy(0, d[1]*300); return; }
 const next = nearest(a, list(z), d); if (next) return go(next); if (ask) return;
 if (z == menu) { if (d[0] > 0) { const all = list(main); if (all.length) go(all[0]); else main.focus({preventScroll:true}); } }
 else if (d[0] < 0) go(here()); else if (d[1]) main.scrollBy(0, d[1]*300);
}, true);
go(here());
})();
