// Connects the panel to Home Assistant: login, live states and commands. It knows nothing about any home.
// The house file is read from Home Assistant after the login, so it is never served to strangers. See references/live-panel.md.
(async () => {
const Q = new URLSearchParams(location.search), TV = Q.get('tv') == '1', PT = navigator.language.startsWith('pt');
const T = PT ? {login:'Entra com a tua conta do Home Assistant para veres a casa.', enter:'Entrar', connecting:'A ligar ao Home Assistant…', expired:'A sessão terminou. Entra outra vez.', stale:'Sem ligação ao Home Assistant. Os valores podem estar desatualizados.', noHouse:'Entraste, mas o Home Assistant ainda não tem a ficha da casa.', failed:'Não consegui abrir o painel: ', again:'Tentar de novo', offline:'sem ligação ao Home Assistant', unsure:'Pedido enviado, mas o Home Assistant ainda não confirmou.', error:'Não consegui: ', noSensor:'O sensor do portão está sem dados. Por segurança, não envio o comando.', moved:'O portão mudou entretanto. Não enviei o comando.', light:'A luz não respondeu, mesmo depois de 3 tentativas.'}
 : {login:'Sign in with your Home Assistant account to see the home.', enter:'Sign in', connecting:'Connecting to Home Assistant…', expired:'The session has ended. Sign in again.', stale:'No connection to Home Assistant. The values may be out of date.', noHouse:'You are signed in, but Home Assistant does not have the house file yet.', failed:'Could not open the panel: ', again:'Try again', offline:'no connection to Home Assistant', unsure:'Sent, but Home Assistant has not confirmed it yet.', error:'That did not work: ', noSensor:'The garage sensor has no data. To be safe, nothing was sent.', moved:'The garage changed in the meantime. Nothing was sent.', light:'The light did not respond after 3 attempts.'};
// The Android app looks for HOME3D to know that this is the panel, before the login too.
window.HOME3D = {tv:TV, back:() => false};
const el = id => document.getElementById(id);
const say = (text, button, run) => { el('msg').hidden = !text; el('msgt').textContent = text || ''; const b = el('msgb'); b.hidden = !button; b.textContent = button || ''; b.onclick = run; if (button) b.focus(); };
let toastT = 0; const toast = text => { const e = el('toast'); e.textContent = text; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => e.hidden = true, 8000); };

// ---------- a new version replaces the copy the browser kept (Home Assistant serves /local with a cache of 31 days) ----------
try { const {v} = await (await fetch('version.json', {cache:'no-store'})).json(); if (v != window.PANEL_VERSION && sessionStorage.getItem('v') != v) { sessionStorage.setItem('v', v); await fetch(location.href, {cache:'reload'}); return location.reload(); } } catch {}

// ---------- login ----------
const BASE = location.origin, ID = BASE+'/', HERE = BASE+location.pathname+(TV ? '?tv=1' : ''), KEY = 'ha-painel';
const save = t => t ? localStorage.setItem(KEY, JSON.stringify(t)) : localStorage.removeItem(KEY); let tk = null; try { tk = JSON.parse(localStorage.getItem(KEY)); } catch {}
const login = () => { const s = crypto.getRandomValues(new Uint32Array(4)).join('-'); sessionStorage.setItem('st', s); location.href = `${BASE}/auth/authorize?response_type=code&client_id=${encodeURIComponent(ID)}&redirect_uri=${encodeURIComponent(HERE)}&state=${s}`; };
const post = async b => { const r = await fetch(BASE+'/auth/token', {method:'POST', body:new URLSearchParams({client_id:ID, ...b})}); if (r.status == 400 || r.status == 403) throw {login:1}; if (!r.ok) throw {net:1}; return r.json(); };
const keep = r => { tk = {refresh:r.refresh_token || tk.refresh, access:r.access_token, exp:Date.now()+(r.expires_in-60)*1000}; save(tk); };
const token = async () => { if (Date.now() > tk.exp) keep(await post({grant_type:'refresh_token', refresh_token:tk.refresh})); return tk.access; };
if (Q.has('code')) { const ok = Q.get('state') && Q.get('state') == sessionStorage.getItem('st'); sessionStorage.removeItem('st'); history.replaceState(null, '', HERE); if (ok) try { keep(await post({grant_type:'authorization_code', code:Q.get('code')})); } catch { tk = null; } }
if (!tk) return say(T.login, T.enter, login);

// ---------- connection ----------
let ws, n, wait = {}, tries = 0, alive = false, timer, ready = false;
const ask = o => new Promise((ok, no) => { const i = ++n; wait[i] = {ok, no, ev:o.ev}; delete o.ev; ws.send(JSON.stringify({id:i, ...o})); });
const online = () => alive && ws?.readyState == 1;
const call = (domain, service, entity_id, service_data = {}) => online() ? ask({type:'call_service', domain, service, target:{entity_id}, service_data}) : Promise.reject({message:T.offline});
let states = {};
// What a house file may use: HA.st(id) is the state or null, HA.at(id, name) an attribute, HA.num(id, unit, decimals) a text, HA.val(id) a number or null.
const LANG = () => window.HOUSE?.lang || 'en', none = () => LANG().startsWith('pt') ? 'sem dados' : 'no data';
const st = i => { const s = states[i]; return s && s.s != 'unavailable' && s.s != 'unknown' ? s.s : null; }, at = (i, k) => st(i) == null ? null : states[i].a[k] ?? null;
const number = i => { const v = st(i); return v == null || v === '' || isNaN(v) ? null : +v; }, fmt = (v, d = 0) => (+v).toLocaleString(LANG(), {minimumFractionDigits:d, maximumFractionDigits:d});
// Last time each door or window opened, from the history of the last 7 days.
let past = null; const opened = i => { if (!past) return ''; const pt = LANG().startsWith('pt'), x = past[i]; if (!x) return pt ? 'Sem aberturas nos últimos 7 dias' : 'Not opened in the last 7 days'; const d = new Date(x*1000), days = Math.round((new Date().setHours(0,0,0,0)-new Date(d).setHours(0,0,0,0))/864e5); return `${pt ? 'Última abertura: ' : 'Last opened: '}${days == 0 ? (pt ? 'hoje' : 'today') : days == 1 ? (pt ? 'ontem' : 'yesterday') : d.toLocaleDateString(LANG(), {day:'2-digit', month:'2-digit'})}${pt ? ' às ' : ' at '}${d.toLocaleTimeString(LANG(), {hour:'2-digit', minute:'2-digit'})}`; };
async function history() { const ids = window.HOUSE?.live.history; if (!ids || !online()) return; try { const r = await ask({type:'history/history_during_period', start_time:new Date(Date.now()-6048e5).toISOString(), end_time:new Date().toISOString(), entity_ids:ids, minimal_response:true, no_attributes:true, significant_changes_only:false}), u = {}; for (const i of ids) { let was = ''; for (const e of r?.[i] || []) { if (e.s == 'on' && was != 'on') u[i] = e.lc || e.lu; if (e.s == 'on' || e.s == 'off') was = e.s; } } past = u; later(); } catch {} }
setInterval(history, 300000);
window.HA = {opened, st, at, val:number, fmt, none, num:(i, u = '', d = 0) => { const v = number(i); return v == null ? none() : fmt(v, d)+u; }};
function changes(e) {
 for (const i in e.a || {}) states[i] = {s:e.a[i].s, a:e.a[i].a || {}};
 for (const i in e.c || {}) { const x = states[i], c = e.c[i]; if (!x) continue; if (c['+']) { if ('s' in c['+']) x.s = c['+'].s; Object.assign(x.a, c['+'].a || {}); } for (const k of c['-']?.a || []) delete x.a[k]; }
 for (const i of e.r || []) delete states[i];
}
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src+'?v='+window.PANEL_VERSION; s.onload = ok; s.onerror = () => no({message:src}); document.head.append(s); });
let first;
async function open() {
 if (!ready) {
  const file = (await ask({type:'frontend/get_system_data', key:'home3d-house'}))?.value?.code; if (!file) return say(T.noHouse, T.again, () => location.reload());
  new Function(file)(); if (!window.HOUSE?.live) throw {message:'live'};
  const got = new Promise(ok => first = ok); await ask({type:'subscribe_entities', entity_ids:entities(), ev}); await got;
  await script('engine.js'); HOME3D.send = send; new MutationObserver(cameras).observe(el('m'), {childList:true}); update(); if (TV) await script('tv.js'); ready = true;
 } else { states = {}; await ask({type:'subscribe_entities', entity_ids:entities(), ev}); }
 tries = 0; say(''); history();
}
const ev = e => { changes(e); if ((window.HOUSE?.live.history || []).some(i => e.c?.[i]?.['+']?.s)) setTimeout(history, 2000); if (first) { first(); first = null; } later(); };
function down() { clearInterval(timer); if (!alive) return; alive = false; for (const i in wait) wait[i].no({message:T.offline}); wait = {}; say(ready ? T.stale : T.connecting); setTimeout(connect, Math.min(30000, 1000*2**tries++)); }
async function connect() {
 if (alive) return; alive = true; let a; try { a = await token(); } catch (e) { if (e.login) { save(null); return say(T.expired, T.enter, login); } return down(); }
 n = 0; wait = {}; const w = ws = new WebSocket(BASE.replace(/^http/, 'ws')+'/api/websocket'); w.onclose = () => { if (w == ws) down(); };
 w.onmessage = m => { const d = JSON.parse(m.data);
  if (d.type == 'auth_required') w.send(JSON.stringify({type:'auth', access_token:a}));
  else if (d.type == 'auth_invalid') { tk.exp = 0; w.close(); }
  else if (d.type == 'auth_ok') { open().catch(e => { console.error(e); say(T.failed+(e.message || e.code || '?'), T.again, () => location.reload()); }); let r = true; timer = setInterval(() => { if (!r) return w.close(); r = false; ask({type:'ping'}).then(() => r = true, () => {}); }, 25000); }
  else { const p = wait[d.id]; if (!p) return; if (d.type == 'event') p.ev?.(d.event); else if (d.type == 'pong') p.ok(); else d.success ? p.ok(d.result) : p.no(d.error); } };
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && online()) { const w = ws, t = setTimeout(() => w.close(), 4000); ask({type:'ping'}).then(() => clearTimeout(t), () => clearTimeout(t)); } });

// ---------- from Home Assistant to the page ----------
const L = () => HOUSE.live, all = () => L().allLights || Object.values(L().lights || {}).flat();
const entities = () => [...new Set([...all(), ...Object.values(L().lights || {}).flat(), ...Object.values(L().blinds || {}), ...(L().ac || []).map(a => a.entity), L().garage?.sensor, L().vacuum, L().weather, ...(L().entities || [])].filter(Boolean))];
const SKY = {sunny:'sun', 'clear-night':'sun', partlycloudy:'partly', windy:'partly', cloudy:'cloudy', fog:'cloudy', lightning:'cloudy', 'windy-variant':'cloudy', rainy:'rain', pouring:'rain', 'lightning-rainy':'rain', hail:'rain', snowy:'rain', 'snowy-rainy':'rain'};
const MODE = {heat:'heat', cool:'cool', auto:'auto', heat_cool:'auto'}, target = {}, sending = {};
const blind = e => { const s = st(e); return s == null ? null : at(e, 'current_position') ?? (s == 'closed' ? 0 : 100); };
function read() {
 const p = {sending:{...sending}}, l = L(); p.lights = {}; p.blinds = {};
 for (const r in l.lights || {}) p.lights[r] = l.lights[r].every(i => st(i) == null) ? null : l.lights[r].some(i => st(i) == 'on');
 for (const r in l.blinds || {}) p.blinds[r] = blind(l.blinds[r]);
 p.ac = (l.ac || []).map((a, i) => { const s = st(a.entity), m = MODE[s] || 'other', w = HOME3D.text; return {name:a.name, now:at(a.entity, 'current_temperature'), set:target[i] ?? at(a.entity, 'temperature'), on:s == null ? null : s != 'off', mode:m, modes:a.modes || ['off','heat','cool'], fixed:a.fixed,
  label:s == null ? w.noData : s == 'off' ? w.acOff : {heat:w.heating, cool:w.cooling, auto:w.auto}[m] || s}; });
 if (l.garage) { const g = st(l.garage.sensor); p.garage = g == null ? null : g == 'on' || g == 'open'; }
 if (l.vacuum) p.cleaning = st(l.vacuum) == 'cleaning';
 if (l.weather) { const w = st(l.weather); p.weather = SKY[w] || 'cloudy'; p.weatherText = w == null ? none() : w == 'clear-night' ? (LANG().startsWith('pt') ? 'Céu limpo' : 'Clear') : HOME3D.text[p.weather]; }
 if (l.extra) p.extra = l.extra(); return p;
}
let pend = 0; const update = () => { clearTimeout(pend); pend = 0; HOME3D.set(read()); }, later = () => { if (ready && !pend) pend = setTimeout(update, TV ? 1000 : 250); };

// ---------- cameras: a new picture every 10 seconds, only while they are on the screen ----------
const shot = {}, loading = {}; const cameras = () => document.querySelectorAll('[data-cam]').forEach(e => { const i = e.dataset.cam; if (shot[i] && !e.contains(shot[i])) e.replaceChildren(shot[i]); else if (!shot[i]) picture(i); });
function picture(i) { const src = at(i, 'entity_picture'); if (loading[i] || !src) return; loading[i] = 1; const m = new Image(), end = ok => { delete loading[i]; if (ok) { shot[i] = m; cameras(); } }; m.alt = ''; m.onload = () => end(true); m.onerror = () => end(false); m.src = BASE+src+(src.includes('?') ? '&' : '?')+'t='+Date.now(); }
setInterval(() => { if (!document.hidden) document.querySelectorAll('[data-cam]').forEach(e => picture(e.dataset.cam)); }, 10000);

// ---------- from the page to Home Assistant: the page changes only when Home Assistant confirms ----------
const until = (f, s) => new Promise(ok => { const t0 = Date.now(), k = setInterval(() => { if (f() || Date.now()-t0 > s*1000) { clearInterval(k); ok(!!f()); } }, 250); });
async function run(k, calls, done, s = 15) { if (sending[k]) return; sending[k] = 1; update(); try { for (const c of calls) await call(...c); if (!await until(done, s)) toast(T.unsure); } catch (e) { toast(T.error+(e?.message || T.offline)); } delete sending[k]; update(); }
// Bridges such as Hue lose a command now and then: try three times, and check again a little later that the light stayed off.
const turn = {}; async function lights(k, list, to) {
 if (sending[k] || !list.length) return; const t = turn[k] = (turn[k] || 0)+1, left = () => list.filter(i => st(i) != null && st(i) != to); sending[k] = 1; update(); let ok = false;
 try { for (let i = 0; i < 3 && !ok; i++) { await call('homeassistant', 'turn_'+to, left().length ? left() : list); ok = await until(() => !left().length, 5); } if (!ok) toast(T.light); } catch (e) { toast(T.error+(e?.message || T.offline)); }
 delete sending[k]; update(); if (ok && to == 'off') setTimeout(() => { if (turn[k] == t && left().length) lights(k, list, to); }, 2500);
}
// Lights inside a group are switched by the group alone: two commands at once make some bridges fail.
const lit = list => { const on = list.filter(i => st(i) == 'on'), inside = on.flatMap(i => L().groups?.[i] || []); return on.filter(i => !inside.includes(i)); };
const later2 = {};
function send(d) {
 const l = L(), S = HOME3D.state, sure = text => TV || confirm(text+'?'); // on a TV, tv.js has already asked
 if (d.room) { const on = lit(l.lights[d.room]); return on.length ? lights('room'+d.room, on, 'off') : lights('room'+d.room, [l.lights[d.room][0]], 'on'); }
 if (d.t) { const [i, k] = d.t.split(',').map(Number), e = l.ac[i].entity, now = target[i] ?? at(e, 'temperature'); if (now == null || l.ac[i].fixed || sending['ac'+i]) return; target[i] = Math.max(l.ac[i].min ?? 16, Math.min(l.ac[i].max ?? 30, now+k)); update(); clearTimeout(later2[i]);
  return later2[i] = setTimeout(async () => { const to = target[i]; await run('ac'+i, [['climate', 'set_temperature', e, {temperature:to}]], () => at(e, 'temperature') == to); delete target[i]; update(); }, 900); }
 if (d.b) { const [r, v] = d.b.split(','), e = l.blinds[r], p0 = at(e, 'current_position'), s0 = st(e); if (s0 == null) return; if (v == 'stop') return run('blind'+r, [['cover', 'stop_cover', e]], () => !['opening', 'closing'].includes(st(e))); if (p0 == +v) return; return run('blind'+r, [['cover', 'set_cover_position', e, {position:+v}]], () => at(e, 'current_position') != p0 || st(e) != s0, 40); }
 if (d.m) { const [i, m] = d.m.split(','), e = l.ac[i].entity; if (st(e) != null && st(e) != m) run('ac'+i, [['climate', 'set_hvac_mode', e, {hvac_mode:m}]], () => st(e) == m, 30); return; }
 if (d.a == 'blinds') { const e = Object.values(l.blinds), to = e.some(i => blind(i) > 0) ? 0 : 100, was = e.map(i => [i, at(i, 'current_position'), st(i)]), go = e.filter(i => blind(i) != null && blind(i) != to); if (go.length) run('blinds', [['cover', to ? 'open_cover' : 'close_cover', go]], () => was.some(([i, p, s]) => at(i, 'current_position') != p || st(i) != s), 40); return; }
 if (d.a == 'acs') { const on = l.ac.filter(a => !a.fixed && ![null, 'off'].includes(st(a.entity))).map(a => a.entity); if (on.length) run('acs', [['climate', 'set_hvac_mode', on, {hvac_mode:'off'}]], () => on.every(e => st(e) == 'off'), 30); return; }
 if (d.a == 'off') { const on = lit(all()); if (on.length && sure(HOME3D.text.lightsOff)) lights('off', on, 'off'); return; }
 if (d.a == 'clean') { const e = l.vacuum, s = st(e); if (s == null || s == 'returning') return; if (s == 'cleaning' || s == 'paused') return run('clean', [['vacuum', 'return_to_base', e]], () => ['returning', 'docked'].includes(st(e)), 30); if (sure(HOME3D.text.clean)) run('clean', [['vacuum', 'start', e]], () => st(e) == 'cleaning', 30); return; }
 if (d.a == 'garage') { const g = l.garage, s = st(g.sensor), shown = S.garage, open = x => x == 'on' || x == 'open'; if (s == null) return toast(T.noSensor); if (!sure(shown ? HOME3D.text.closeG : HOME3D.text.openG)) return;
  if (st(g.sensor) == null) return toast(T.noSensor); if (open(st(g.sensor)) != shown) return toast(T.moved); return run('garage', [g.command], () => st(g.sensor) != s, 45); }
}
say(T.connecting); connect();
})();
