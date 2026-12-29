// ha-3d-homeapp engine. No libraries, no network. Reads a HOUSE object (see references/house-format.md).
// Scene units: 1 m = 7 units on the floor and 3.6 units in height. Heights are squashed on purpose,
// so that furniture near the camera hides less of what is behind it.
(() => {
const H = window.HOUSE, KM = 7, KZ = 3.6, PXU = 8, ROOF = 13;
const TEXT = {
 en: {home:'Home', rooms:'Rooms', apt:'Inside', bld:'Building', house:'Outside', hour:'Time', now:'Now', blinds:'Blinds', sun:'Sun', partly:'Clouds', cloudy:'Overcast', rain:'Rain', on:'Light on', off:'Light off', nOn:'lights on', openB:'Open blinds', closeB:'Close blinds', lightsOff:'Lights off', clean:'Clean', stop:'Stop', openG:'Open garage', closeG:'Close garage', blindAt:'blinds', nowAt:'Now', heating:'Heating', auto:'Automatic', cooling:'Cooling', acOff:'Off', lower:'Lower', raise:'Raise', cancel:'Cancel', confirm:'Confirm', show:'Auto-rotate', showOff:'Off', every:'every', note:'Mockup. The buttons only change this page.', noData:'no data', acsOff:'Turn off all AC', acsShort:'AC off', open:'Open', half:'Half', close:'Close', halt:'Stop', state:'State', temp:'Temperature', motion:'Motion now', still:'No motion', sending:'Sending…', garage:'Garage', mode:{off:'Off', heat:'Heat', cool:'Cool', auto:'Auto'}, noGl:'This browser cannot draw the 3D view (WebGL2 is missing).'},
 pt: {home:'Casa', rooms:'Divisões', apt:'Interior', bld:'Prédio', house:'Exterior', hour:'Hora', now:'Agora', blinds:'Estores', sun:'Sol', partly:'Nuvens', cloudy:'Nublado', rain:'Chuva', on:'Luz ligada', off:'Luz desligada', nOn:'com luz', openB:'Abrir estores', closeB:'Fechar estores', lightsOff:'Apagar luzes', clean:'Aspirar', stop:'Parar', openG:'Abrir garagem', closeG:'Fechar garagem', blindAt:'estore', nowAt:'Agora', heating:'A aquecer', auto:'Automático', cooling:'A arrefecer', acOff:'Desligado', lower:'Baixar', raise:'Subir', cancel:'Cancelar', confirm:'Confirmar', show:'Auto-rotação', showOff:'Desligada', every:'a cada', note:'Mockup. Os botões só mudam esta página.', noData:'sem dados', acsOff:'Desligar todos os ACs', acsShort:'Desligar ACs', open:'Abrir', half:'Meio', close:'Fechar', halt:'Parar', state:'Estado', temp:'Temperatura', motion:'Movimento agora', still:'Sem movimento', sending:'A enviar…', garage:'Garagem', mode:{off:'Desligar', heat:'Aquecer', cool:'Arrefecer', auto:'Auto'}, noGl:'Este browser não consegue desenhar a vista 3D (falta WebGL2).'}
};
// TV mode: ?tv=1 in the address. The palettes are in palette.css.
const Q = new URLSearchParams(location.search), TV = Q.get('tv') == '1', root = document.documentElement;
if (TV) { document.querySelector('meta[name=viewport]').content += ',minimum-scale=1'; root.dataset.tv = ''; root.dataset.palette = [Q.get('palette'), H.palette].find(p => ['a','b','c','d','e'].includes(p)) || 'a'; root.dataset.look = Q.get('look') || H.look || 'retro'; }
// Drawing quality: width in pixels, number of passes, passes per frame at first and later. A TV has a slow graphics chip.
const DRAW = TV ? {width:1280, passes:32, first:1, next:1} : {width:1800, passes:128, first:16, next:6};
const T = {...(TEXT[(H.lang || 'en').slice(0, 2)] || TEXT.en), ...(H.text || {})};
// A home has one floor (rooms, walls, items... at the top level) or a list of them in `floors`.
const FLOORS = H.floors || [{name:T.apt, rooms:H.rooms, walls:H.walls, items:H.items, outside:H.outside, covered:H.covered, callouts:H.callouts, custom:H.custom, robot:H.robot, scene:H.scene}];
H.rooms = Object.assign({}, ...FLOORS.map(f => f.rooms));
const cur = () => FLOORS[S.floor], here = r => r in cur().rooms, cids = () => Object.keys(cur().rooms);
const HOUSE_VIEW = H.building?.type == 'house', HAS_GARAGE = !!(H.live?.garage || H.building?.garage || (H.building?.openings || []).some(o => o.type == 'garage')), ROBOT = !!H.live?.vacuum || FLOORS.some(f => f.robot);
const ids = Object.keys(H.rooms), lit = ids.filter(r => H.rooms[r].lamp);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

// ---------- state ----------
// With `live` in the house file the buttons ask Home Assistant (live.js) and the page only changes when it answers. null means no data.
const LIVE = !!H.live, sending = k => LIVE && S.sending[k];
const S = {sending:{}, extra:null, lights:{}, blinds:{}, weather:'partly', hour:null, cleaning:false, garage:false, page:'home', view:'apt', floor:0};
for (const r of lit) S.lights[r] = !!H.rooms[r].on;
for (const r of ids) if (H.rooms[r].blind != null) S.blinds[r] = H.rooms[r].blind;
S.ac = (H.pages || []).flatMap(p => p.ac || []).map(a => ({...a}));
const nOn = () => lit.filter(r => S.lights[r]).length;
const blindAvg = () => { const v = Object.values(S.blinds); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 100; };
const when = () => { const d = new Date(); if (S.hour != null) d.setHours(Math.floor(S.hour), Math.round(S.hour % 1 * 60), 0, 0); return d; };

// ---------- geometry ----------
const hex = c => [1, 3, 5].map(i => (parseInt(c.substr(i, 2), 16) / 255) ** 2.2);
// Materials: 0 plain, 1 wood, 2 tile, 3 light source, 5 blind, 6 brick, 7 concrete, 8 ground, 9 glass, 10 fabric, 11 granite
const mesh = () => {
 const a = [], V = (p, n, c, m, k) => a.push(...p, ...n, ...c, m, k);
 return {a,
  box(x0, y0, z0, x1, y1, z1, c, m = 0, k = 1) {
   c = hex(c); const q = (n, ...p) => [0, 1, 2, 0, 2, 3].forEach(i => V(p[i], n, c, m, k));
   q([0,0,1],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]); q([0,0,-1],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],[x1,y0,z0]);
   q([0,1,0],[x0,y1,z0],[x0,y1,z1],[x1,y1,z1],[x1,y1,z0]); q([0,-1,0],[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]);
   q([1,0,0],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]); q([-1,0,0],[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
  },
  // rounded box: e near 0 is boxy, 1 is an ellipsoid
  soft(x0, y0, z0, x1, y1, z1, c, e = .3, m = 0, k = 1) {
   c = hex(c); const C = [(x0+x1)/2,(y0+y1)/2,(z0+z1)/2], r = [(x1-x0)/2,(y1-y0)/2,(z1-z0)/2], sp = (v, p) => Math.sign(v) * Math.abs(v) ** p, A = 12, B = 28;
   const f = (i, j) => { const u = -Math.PI/2 + Math.PI*i/A, v = -Math.PI + 2*Math.PI*j/B, g = p => [sp(Math.cos(u),p)*sp(Math.cos(v),p), sp(Math.cos(u),p)*sp(Math.sin(v),p), sp(Math.sin(u),p)];
    const n = g(2 - e).map((q, i) => q / r[i]), l = Math.hypot(...n) || 1; return [g(e).map((q, i) => C[i] + q*r[i]), n.map(q => q / l)]; };
   for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) { const q = [f(i,j), f(i,j+1), f(i+1,j+1), f(i+1,j)]; [0,1,2,0,2,3].forEach(t => V(...q[t], c, m, k)); }
  },
  cyl(x, y, r, z0, z1, c, m = 0, k = 1, r1 = r) {
   c = hex(c); const B = 28, p = t => [Math.cos(2*Math.PI*t/B), Math.sin(2*Math.PI*t/B)];
   for (let j = 0; j < B; j++) { const [a0,b0] = p(j), [a1,b1] = p(j+1), q = [[x+a0*r,y+b0*r,z0],[x+a1*r,y+b1*r,z0],[x+a1*r1,y+b1*r1,z1],[x+a0*r1,y+b0*r1,z1]], n = [[a0,b0,0],[a1,b1,0],[a1,b1,0],[a0,b0,0]];
    [0,1,2,0,2,3].forEach(t => V(q[t], n[t], c, m, k)); [[x,y,z1],q[3],q[2]].forEach(t => V(t, [0,0,1], c, m, k)); }
  },
  // flat polygon with any slope: corners in order, facing up unless a normal is given
  poly(pts, c, m = 0, k = 1, n) {
   c = hex(c); if (!n) { const [p, q, s] = pts, u = q.map((v, i) => v-p[i]), w = s.map((v, i) => v-p[i]); n = norm(cross(u, w)); if (n[2] < 0) n = n.map(v => -v); }
   for (let i = 1; i < pts.length-1; i++) [pts[0], pts[i], pts[i+1]].forEach(p => V(p, n, c, m, k));
  }};
};

// A piece of furniture is drawn in its own frame, in metres: u along its width, v from its back to its front.
// `face` is the side the front looks at: s (+y, towards the camera), n, e (+x, towards the camera) or w.
function frame(m, o) {
 const f = o.face || 's', side = f == 'e' || f == 'w', W = side ? o.d : o.w, D = side ? o.w : o.d;
 const at = (u, v) => f == 's' ? [o.x+u, o.y+v] : f == 'n' ? [o.x+o.w-u, o.y+o.d-v] : f == 'e' ? [o.x+v, o.y+o.d-u] : [o.x+o.w-v, o.y+u];
 const two = (u0, v0, u1, v1) => { const a = at(u0, v0), b = at(u1, v1); return [Math.min(a[0],b[0])*KM, Math.min(a[1],b[1])*KM, Math.max(a[0],b[0])*KM, Math.max(a[1],b[1])*KM]; };
 return {W, D,
  box(u0, v0, z0, u1, v1, z1, ...r) { const [a,b,c,d] = two(u0,v0,u1,v1); m.box(a, b, z0*KZ, c, d, z1*KZ, ...r); },
  soft(u0, v0, z0, u1, v1, z1, ...r) { const [a,b,c,d] = two(u0,v0,u1,v1); m.soft(a, b, z0*KZ, c, d, z1*KZ, ...r); },
  cyl(u, v, r, z0, z1, c, mat, k, r1 = r) { const [x,y] = at(u, v); m.cyl(x*KM, y*KM, r*KM, z0*KZ, z1*KZ, c, mat, k, r1*KM); }};
}
const WHITE = '#f1f1ef', DARK = '#17181c', OAK = '#b58248', STEEL = '#b9bdc2', GRANITE = '#a9a8a6';
const chairAt = (p, u, v, du, dv, c, legs) => { // du,dv: direction the chair looks at
 p.soft(u-.15, v-.15, .43, u+.15, v+.15, .6, c, .6); const bu = u-du*.14, bv = v-dv*.14, s = du ? .04 : .15, t = dv ? .04 : .15;
 p.soft(bu-s, bv-t, .47, bu+s, bv+t, 1.1, c, .55); for (const [a, b] of [[-.1,-.1],[.1,-.1],[-.1,.1],[.1,.1]]) p.cyl(u+a, v+b, .017, 0, .46, legs); };
const FURNITURE = {
 box: (p, o) => p.box(0, 0, o.z || 0, p.W, p.D, (o.z || 0) + (o.h || .8), o.color || WHITE, o.material || 0),
 soft: (p, o) => p.soft(0, 0, o.z || 0, p.W, p.D, (o.z || 0) + (o.h || .8), o.color || WHITE, .4, 10),
 rug: (p, o) => { p.box(0, 0, 0, p.W, p.D, .035, o.color || '#75686a', 10); if (o.inner) p.box(.2, .2, .01, p.W-.2, p.D-.2, .05, o.inner, 10); },
 sofa(p, o) { const c = o.color || '#8b8c94', q = o.cushions || ['#24433d','#e6e0d2'];
  p.soft(0, 0, 0, p.W, .3, 1.2, c, .2, 10); p.soft(0, .05, 0, p.W, Math.min(p.D, .9), .53, c, .18, 10);
  if (o.chaise) { const r = o.chaise == 'right'; p.soft(r ? p.W-.85 : .02, .6, 0, r ? p.W-.02 : .85, p.D, .55, c, .18, 10); }
  for (const u of [0, p.W-.2]) p.soft(u, .02, 0, u+.2, .9, .8, c, .25, 10);
  const n = Math.max(2, Math.round(p.W / .8)); for (let i = 0; i < n; i++) { const u = .25 + i*(p.W-.85)/(n-1); p.soft(u, .24, .55, u+.34, .43, 1.2, q[i % q.length], .45, 10); } },
 armchair(p, o) { const c = o.color || '#cbb3aa'; p.soft(.02, .05, .3, p.W-.02, p.D, .58, c, .3, 10); p.soft(.02, 0, .4, p.W-.02, .18, 1.4, c, .35, 10);
  for (const u of [0, p.W-.12]) p.soft(u, .05, .36, u+.12, p.D-.05, .83, c, .4, 10); for (const u of [.1, p.W-.1]) p.cyl(u, p.D-.08, .02, 0, .33, OAK); },
 bed(p, o) { const w = o.wood || '#4a2a20', b = o.color || '#ece9e3', k = o.blanket || '#bfae9f', n = p.W > 1.2 ? 2 : 1;
  p.box(0, 0, 0, p.W, .08, 1.3, w, 1); p.box(.03, .08, .2, p.W-.03, p.D, .4, w, 1); for (const u of [0, p.W-.1]) p.box(u, p.D-.1, 0, u+.1, p.D, .5, w, 1);
  p.soft(.06, .1, .3, p.W-.06, p.D-.05, .7, b, .12, 10); p.soft(.04, p.D*.5, .33, p.W-.04, p.D-.03, .74, k, .14, 10);
  for (let i = 0; i < n; i++) { const g = p.W/n; p.soft(i*g+.1, .14, .6, (i+1)*g-.1, .46, 1.08, o.pillow || '#d8cdc4', .45, 10); } },
 cot(p, o) { const c = o.color || '#dfe2dd'; for (const v of [0, p.D-.04]) { p.box(0, v, .3, p.W, v+.04, .42, c); p.box(0, v, 1, p.W, v+.04, 1.1, c); for (let u = .02; u < p.W-.04; u += .09) p.box(u, v+.005, .4, u+.035, v+.03, 1.05, c); }
  for (const u of [0, p.W-.04]) p.box(u, 0, .28, u+.04, p.D, 1.1, c); p.soft(.04, .04, .33, p.W-.04, p.D-.04, .58, '#f5f2ec', .15, 10); for (const u of [.05, p.W-.05]) for (const v of [.05, p.D-.05]) p.cyl(u, v, .022, 0, .3, OAK); },
 nightstand(p, o, L) { const on = L; p.box(0, 0, 0, p.W, p.D, .6, o.color || '#4a2a20', 1); p.cyl(p.W/2, p.D/2, .015, .6, .95, STEEL); p.cyl(p.W/2, p.D/2, .12, .93, 1.3, on ? '#ffcf8a' : '#c9c3ba', on ? 3 : 0, on ? 1.8 : 1, .09); },
 wardrobe(p, o) { const c = o.color || OAK, h = o.h || 2.3; p.box(0, 0, 0, p.W, p.D, h, c, o.plain ? 0 : 1); p.box(0, 0, h, p.W, p.D+.01, h+.04, o.top || '#8a5228'); const n = Math.max(2, Math.round(p.W/.6)); for (let i = 1; i < n; i++) p.box(i*p.W/n-.006, p.D, .05, i*p.W/n+.006, p.D+.01, h-.05, '#6b421f'); },
 dresser(p, o) { const c = o.color || WHITE, h = o.h || .8; p.box(0, 0, 0, p.W, p.D, h, c); p.box(-.01, -.01, h, p.W+.01, p.D+.01, h+.03, '#ffffff'); for (let i = 1; i < 3; i++) p.box(.03, p.D, i*h/3-.006, p.W-.03, p.D+.008, i*h/3+.006, '#8f8e8a'); if (o.tv) { p.box(p.W*.2, p.D*.35, h+.1, p.W*.8, p.D*.42, h+.95, DARK); p.box(p.W*.42, p.D*.25, h+.03, p.W*.58, p.D*.6, h+.11, DARK); } },
 tv(p, o) { p.box(0, 0, .12, p.W, p.D, .52, o.color || WHITE); p.box(-.01, -.01, .52, p.W+.01, p.D+.01, .55, '#ffffff'); p.box(p.W*.16, p.D*.25, .63, p.W*.84, p.D*.38, 1.75, DARK); p.box(p.W*.25, p.D*.55, .55, p.W*.75, p.D*.75, .64, DARK); },
 shelf(p, o) { const c = o.color || WHITE, h = o.h || 1.9, k = ['#8aa3bd','#d9d2c2','#2f62a8','#7fa3a5','#a8362f','#6b6b6e','#d8b45a']; p.box(0, 0, 0, p.W, .03, h, c); for (const u of [0, p.W-.03]) p.box(u, 0, 0, u+.03, p.D, h, c);
  const n = Math.round(h/.42); for (let i = 0; i <= n; i++) { const z = i*(h-.03)/n; p.box(0, 0, z, p.W, p.D, z+.03, c); if (i < n && !o.empty) for (let j = 0, u = .05; u < p.W-.2; j++) { const w = .12 + ((i*3+j*5) % 4)*.06; if ((i+j) % 4) p.box(u, .04, z+.03, Math.min(u+w, p.W-.05), p.D-.03, z+.2+((i+j*2) % 3)*.05, k[(i*2+j) % 7], 10); u += w+.03; } } },
 desk(p, o) { p.box(0, 0, .72, p.W, p.D, .79, o.color || '#a27a53', 1); for (const u of [.1, p.W-.16]) { p.box(u, .2, 0, u+.06, p.D-.2, .72, o.legs || '#efefed'); p.box(u-.01, .06, 0, u+.07, p.D-.06, .05, o.legs || '#efefed'); }
  if (o.screen !== false) { p.box(p.W*.3, .08, .95, p.W*.75, .12, 1.75, DARK); p.box(p.W*.49, .08, .78, p.W*.56, .15, 1, '#30333a'); }
  if (o.chair !== false) { const u = p.W*.52, v = p.D+.25; p.soft(u-.2, v-.18, .42, u+.2, v+.18, .58, '#1c1d21', .35, 10); p.soft(u-.18, v+.12, .55, u+.18, v+.2, 1.35, '#1c1d21', .35, 10); p.cyl(u, v, .02, .05, .45, '#4a4d55'); p.cyl(u, v, .15, .03, .08, DARK); } },
 table(p, o) { const c = o.color || OAK, l = o.legs || c, m = o.plain ? 0 : 1; if (o.round) { p.soft(0, 0, .7, p.W, p.D, .78, c, .85, m); p.cyl(p.W/2, p.D/2, .05, 0, .72, l); p.cyl(p.W/2, p.D/2, .25, 0, .04, l); } else { p.box(0, 0, .74, p.W, p.D, .82, c, m); for (const u of [.01, p.W-.08]) for (const v of [.01, p.D-.08]) p.box(u, v, 0, u+.07, v+.07, .74, l, m); }
  if (o.sides) for (const t of [.29, .71]) { const c = o.chairColor || WHITE; chairAt(p, t*p.W, -.13, 0, 1, c, OAK); chairAt(p, t*p.W, p.D+.13, 0, -1, c, OAK); chairAt(p, -.13, t*p.D, 1, 0, c, OAK); chairAt(p, p.W+.13, t*p.D, -1, 0, c, OAK); }
  const n = o.sides ? 0 : o.chairs || 0, cc = o.chairColor || WHITE, long = Math.max(0, n - (n > 4 ? 2 : 0)), per = Math.ceil(long/2); for (let i = 0; i < long; i++) { const u = (Math.floor(i/2)+.5)*p.W/per; i % 2 ? chairAt(p, u, p.D+.13, 0, -1, cc, OAK) : chairAt(p, u, -.13, 0, 1, cc, OAK); } if (n > 4) { chairAt(p, -.13, p.D/2, 1, 0, cc, OAK); chairAt(p, p.W+.13, p.D/2, -1, 0, cc, OAK); }
  if (o.bowl) { p.cyl(p.W/2, p.D/2, .12, .82, .87, '#2e4a3c'); p.soft(p.W/2-.07, p.D/2-.07, .84, p.W/2+.07, p.D/2+.07, 1.05, o.bowl, 1); } },
 coffeeTable: (p, o) => { p.soft(0, 0, .42, p.W, p.D, .5, o.color || OAK, o.round === false ? .1 : .75, 1); for (const [u, v] of [[.22,.3],[.78,.3],[.5,.8]]) p.cyl(p.W*u, p.D*v, .022, 0, .45, OAK); },
 counter(p, o) { const c = o.color || '#d0a066', t = o.top || GRANITE, m = o.plain ? 0 : 1, W = p.W - (o.tall ? .6 : 0); p.box(0, 0, 0, W, p.D-.02, .85, c, m); p.box(0, 0, .85, W, p.D, .9, t, 11); for (let u = .6; u < W-.1; u += .6) p.box(u-.005, p.D-.02, .05, u+.005, p.D-.01, .82, '#7d6b52');
  if (o.tall) p.box(W, 0, 0, p.W, p.D, 1.9, c, m); if (o.hob !== false) p.box(W*.14, .1, .9, W*.14+.6, p.D-.1, .915, DARK); if (o.sink !== false) { p.box(W*.62, .12, .89, W*.62+.6, p.D-.1, .91, '#c0c4c9'); p.cyl(W*.62+.3, .08, .016, .9, 1.3, '#c9cdd2'); } },
 fridge(p, o) { const c = o.color || '#77787e'; p.box(0, 0, 0, p.W, p.D-.03, 1.9, c); p.box(.01, p.D-.03, .05, p.W-.01, p.D, .7, c); p.box(.01, p.D-.03, .74, p.W-.01, p.D, 1.86, c); p.box(p.W-.1, p.D, .85, p.W-.07, p.D+.03, 1.4, STEEL); },
 toilet(p, o) { p.box(p.W*.08, 0, 0, p.W*.92, .16, .92, WHITE); p.soft(0, .12, 0, p.W, p.D, .48, WHITE, .4); },
 bidet: p => p.soft(0, 0, 0, p.W, p.D, .44, WHITE, .4),
 basin(p, o, L) { p.box(0, 0, .25, p.W, p.D, .72, o.color || '#a87b4c', 1); p.soft(.04, .02, .7, p.W-.04, p.D, .95, '#f6f7f8', .2); p.soft(.12, .1, .9, p.W-.12, p.D-.06, .96, '#cfd4d9', .25); if (o.mirror !== false) { p.box(.02, 0, 1.25, p.W-.02, .015, 2.2, '#a9bdc8', 9, .9); p.box(.06, 0, 2.28, p.W-.06, .04, 2.34, L ? '#fff3dc' : '#e8eaec', L ? 3 : 0, L ? 2.5 : 1); } },
 bath: p => { p.box(0, 0, 0, p.W, p.D, .5, '#f4f4f3'); p.soft(.07, .07, .33, p.W-.07, p.D-.07, .515, '#c4c8cc', .3); },
 shower(p, o) { p.box(0, 0, 0, p.W, p.D, .1, '#f1f2f3'); p.box(0, p.D-.02, .1, p.W, p.D, 1.85, '#bcd0d8', 9, .32); for (const u of [0, p.W/2, p.W-.03]) p.box(u, p.D-.03, .1, u+.03, p.D+.01, 1.88, '#c3c8ce'); p.box(0, p.D-.03, 1.85, p.W, p.D+.01, 1.9, '#c3c8ce'); },
 plant(p, o) { const r = p.W/2, h = o.h || 1.4; p.cyl(r, r, r*.55, 0, h*.28, o.pot || '#e4e0d8', 0, 1, r*.68); for (const [a, b, c, s] of [[0,0,.55,.8],[-.35,.3,.45,.6],[.35,-.3,.5,.6],[.1,.2,.8,.55]]) p.soft(r+a*r-s*r, r+b*r-s*r, h*(c-.2), r+a*r+s*r, r+b*r+s*r, h*(c+.2), '#4f7345', 1, 10); },
 floorLamp(p, o, L) { const r = p.W/2; p.cyl(r, r, r*.8, 0, .04, '#8f949b'); p.cyl(r, r, .014, .03, 1.5, '#8f949b'); p.cyl(r, r, r*.8, 1.45, 1.75, L ? '#ffdca0' : '#f1ece0', L ? 3 : 0, L ? 2 : 1, r*.55); },
 art: (p, o) => { p.box(0, 0, o.z || 1.2, p.W, .025, (o.z || 1.2) + (o.h || .8), o.frame || '#2b2f38'); p.box(.04, .02, (o.z || 1.2)+.04, p.W-.04, .035, (o.z || 1.2)+(o.h || .8)-.04, o.color || '#b98e5f', 10); },
 christmasTree(p) { if (when().getMonth() != 11) return; const r = p.W/2; p.cyl(r, r, .04, 0, .3, '#5b4634'); for (const [q, z, h] of [[1,.22,.78],[.8,.7,.7],[.6,1.15,.62],[.38,1.6,.55]]) p.cyl(r, r, r*q, z, z+h, '#7f9a86', 10, 1, r*.05);
  for (let i = 0; i < 34; i++) { const t = i/34, a = i*2.4, q = r*(.96*(1-t)+.1), z = .33+t*1.65, u = r+Math.cos(a)*q, v = r+Math.sin(a)*q; i % 2 ? p.soft(u-.03, v-.03, z-.055, u+.03, v+.03, z+.055, '#b81f24', 1) : p.box(u-.013, v-.013, z-.025, u+.013, v+.013, z+.025, '#ffd592', 3, 2.2); } p.soft(r-.06, r-.06, 2.1, r+.06, r+.06, 2.36, '#e2c98c', 1.6); },
 lift(p) { p.box(0, 0, -.39, p.W, p.D, 1.85, '#b9b6af', 7); p.box(0, 0, 1.85, p.W, p.D, 1.88, '#4a4d57'); p.box(p.W*.08, p.D, 0, p.W*.92, p.D+.03, 1.65, '#8d9299'); for (const u of [.1, .51]) p.box(p.W*u, p.D+.03, 0, p.W*(u+.39), p.D+.045, 1.6, '#c3c8ce'); },
 door(p, o) { p.box(-.05, 0, 0, p.W+.05, p.D, 2.05, o.frame || '#5b3a22'); p.box(0, -.01, 0, p.W, p.D+.02, 1.98, o.color || OAK, 1); p.soft(p.W-.12, p.D, .9, p.W-.05, p.D+.1, 1.02, '#b99a5b', 1); },
 robot(p, o) { p.soft(0, 0, 0, p.W, .22, o.dockHeight || 1, o.color || DARK, .15); },
 // stairs climb from the front to the back. `down` is the same stairwell seen from the floor above, walking down towards the front
 stairs(p, o) { const n = Math.max(3, Math.round(p.D/.28)), t = p.D/n, c = o.color || '#c08c56', dim = k => '#' + [1,3,5].map(i => Math.round(parseInt(c.substr(i,2),16)*k).toString(16).padStart(2,'0')).join('');
  for (let i = 0; i < n; i++) o.down ? p.box(0, i*t, .01, p.W, (i+1)*t-.03, .03, dim(1-.75*i/n), 1) : p.box(0, p.D-(i+1)*t, 0, p.W, p.D-i*t, (i+1)*.17, c, 1); },
 rail(p, o) { const h = o.h || .9; p.box(0, 0, 0, p.W, p.D, h, '#bcd0d8', 9, .35); p.box(0, -.01, h, p.W, p.D+.01, h+.04, o.color || '#2c2f34'); },
 fireplace(p, o) { p.box(0, 0, 0, p.W, p.D, o.h || 1.15, o.color || '#77726a', 7); p.box(.1, p.D, .28, p.W-.1, p.D+.015, .85, DARK); if (o.lit !== false) p.box(.22, p.D+.015, .32, p.W-.22, p.D+.03, .48, '#ff8a3c', 3, 2.2); },
 barbecue(p, o) { p.box(0, 0, 0, p.W, p.D, .88, o.color || '#5b5d61', 7); p.box(p.W*.3, .06, .88, p.W*.7, p.D-.06, .93, DARK); if (o.lit) p.box(p.W*.34, .12, .93, p.W*.66, p.D-.12, .95, '#ff7a2e', 3, 1.4); },
 lounger(p, o) { p.box(0, 0, .15, p.W, p.D, .3, o.frame || OAK, 1); p.soft(.03, .4, .26, p.W-.03, p.D, .42, o.color || '#f3f1ec', .3, 10); p.soft(.03, 0, .28, p.W-.03, .55, .75, o.color || '#f3f1ec', .4, 10); },
 car(p, o) { const c = o.color || '#7d8894', W = p.W, D = p.D; p.soft(0, 0, .18, W, D, .9, c, .26); p.soft(W*.07, D*.17, .7, W*.93, D*.74, 1.4, '#12151b', .42); p.soft(W*.13, D*.24, 1.18, W*.87, D*.64, 1.45, c, .4);
  for (const v of [.11, .73]) for (const u of [-.03, W-.2]) { p.soft(u, D*v, 0, u+.23, D*v+.65, .65, '#0b0c0e', .75); } for (const u of [.12, W-.5]) { p.soft(u, D-.2, .52, u+.38, D+.01, .7, '#eef1f5', .5); p.soft(u, -.01, .55, u+.38, .15, .7, '#c2241d', .5); } },
 bicycle(p, o) { const c = o.color || '#d2622e', u = p.W/2, D = p.D; for (const v of [0, D-.64]) p.soft(u-.02, v, 0, u+.02, v+.64, .66, DARK, 1); p.box(u-.02, .3, .36, u+.02, D-.34, .42, c); p.box(u-.02, .55, .4, u+.02, .6, .95, c); p.box(u-.02, .55, .78, u+.02, D-.42, .83, c); p.box(u-.2, D-.47, .95, u+.2, D-.42, 1, DARK); p.soft(u-.06, .45, .93, u+.06, .72, 1.01, DARK, .5); },
 treadmill(p, o) { const c = o.color || '#26282d'; p.box(0, 0, 0, p.W, p.D, .2, c); p.box(.07, .1, .2, p.W-.07, p.D-.05, .22, '#4a4d55'); p.box(0, 0, .2, p.W, .07, 1.25, c); p.box(.05, -.03, 1.1, p.W-.05, .1, 1.45, DARK); },
 exerciseBike(p, o) { const u = p.W/2, D = p.D; p.box(u-.06, 0, 0, u+.06, D, .14, '#26282d'); p.soft(u-.06, 0, .12, u+.06, D*.5, .75, o.color || STEEL, .9); p.box(u-.03, .22, .7, u+.03, .28, 1.12, '#4a4d55'); p.box(u-.15, .2, 1.1, u+.15, .26, 1.16, DARK); p.box(u-.03, D*.68, .1, u+.03, D*.72, .95, '#4a4d55'); p.soft(u-.12, D*.55, .92, u+.12, D*.87, 1.04, DARK, .5); },
 pool(p, o) { const b = o.border ?? .3; p.box(0, 0, -.25, p.W, p.D, .06, o.edge || '#e4e1d9', 7); p.box(b, b, .02, p.W-b, p.D-b, .09, o.color || '#2f93bd', NIGHT > .3 ? 3 : 9, NIGHT > .3 ? .5 : 1); if (o.steps !== false) for (let i = 0; i < 3; i++) p.box(b, b+.1+i*.33, .05, b+Math.min(1.5, p.W/3), b+.35+i*.33, .11, '#8fc6da'); },
 tree(p, o) { const r = p.W/2, h = o.h || 4, k = o.greens || ['#4b6a3d','#56763f','#3f5c37']; p.cyl(r, r, Math.max(.06, r*.08), 0, h*.6, '#5b4634'); for (let i = 0; i < 9; i++) { const a = i*2.4, e = r*(.45+(i%3)*.1), q = r*.5, z = h-r*1.1+(i%4)*r*.2; p.soft(r+Math.cos(a)*q-e, r+Math.sin(a)*q-e, z-e, r+Math.cos(a)*q+e, r+Math.sin(a)*q+e, z+e, k[i%3], 1, 10); } },
 shrub: (p, o) => p.soft(0, 0, -.1, p.W, p.D, o.h || p.W*.75, o.color || '#4b6a3d', .9, 10),
 stone: (p, o) => p.soft(0, 0, -.05, p.W, p.D, o.h || p.W*.5, o.color || '#9a9a96', .8, 7)
};
let NIGHT = 0; // set before drawing, for lit water and lamps

function apartment() {
 const d = mesh(), f = mesh(), full = mesh(), roof = mesh(), wallC = H.wallColor || '#d9d5cc', capC = '#4a4d57', FL = {wood:['#c58f56',1], tile:['#cfc9bd',2], granite:[GRANITE,11], carpet:['#a9a296',10], concrete:['#a7a49e',7]};
 const floor = (q, kind, z = 0) => { const [c, m] = Array.isArray(kind) ? kind : FL[kind || 'wood']; d.box(q[0]*KM, q[1]*KM, -1.4, q[2]*KM, q[3]*KM, z, c, m); };
 for (const r of cids()) for (const q of H.rooms[r].rects) { floor(q, H.rooms[r].floor); roof.box(q[0]*KM-.3, q[1]*KM-.3, ROOF, q[2]*KM+.3, q[3]*KM+.3, ROOF+.4, '#ffffff'); }
 for (const q of cur().covered || []) roof.box(q[0]*KM, q[1]*KM, ROOF, q[2]*KM, q[3]*KM, ROOF+.4, '#ffffff');
 for (const o of cur().outside || []) floor(o.rect, o.floor || 'concrete', -.1);
 for (const w of cur().walls) {
  const hz = w.y != null, p = (hz ? w.y : w.x)*KM, t = (w.thick || .12)*KM/2, h = ({back:2.7, mid:.8, low:.36}[w.h] || w.h || .8)*KZ, c = w.color || wallC, tall = h > 2*KZ;
  const seg = (m, a, b, z0, z1, col, k = 0, al = 1, th = t) => { if (b-a < .01 || z1-z0 < .01) return; hz ? m.box(a, p-th, z0, b, p+th, z1, col, k, al) : m.box(p-th, a, z0, p+th, b, z1, col, k, al); };
  const wall = (a, b) => { seg(d, a, b, -.02, h, c); seg(d, a, b, h, h+.12, w.color || capC, 0, 1, t+.02); seg(full, a, b, 0, ROOF, c); };
  const cuts = [...(w.windows || []).map(q => ({...q, win:1})), ...(w.doors || [])].sort((a, b) => a.from-b.from); let s = w.from*KM-t;
  for (const q of cuts) { const a = q.from*KM, b = q.to*KM; wall(s, a); s = b;
   if (!q.win) { if (q.frame !== false) for (const e of [a, b-.3]) seg(d, e, e+.3, 0, Math.min(h+.3, 3.4), q.frame || '#8a5228', 1, 1, t+.12); continue; }
   const z0 = (q.sill ?? .9)*KZ, z1 = (q.head ?? 2.2)*KZ, g = tall ? 1 : .5, open = q.room in S.blinds ? S.blinds[q.room]/100 : 1, zb = z1-(1-open)*(z1-z0), fr = q.frame || '#e9eaec';
   seg(full, a, b, 0, z0, c); seg(full, a, b, z1, ROOF, c); seg(d, a, b, -.02, Math.min(z0, h), c); if (tall) { seg(d, a, b, z1, h, c); seg(d, a, b, h, h+.12, w.color || capC, 0, 1, t+.02); }
   for (const [i, j, y0, y1] of [[a,a+.35,z0,z1],[b-.35,b,z0,z1],[(a+b)/2-.18,(a+b)/2+.18,z0,z1],[a,b,z1-.35,z1],[a,b,z0,z0+.3]]) seg(d, i, j, y0, y1, fr, 0, g, .25);
   seg(d, a, b, z0, z1, '#a8c4dd', 9, q.frosted ? .6 : tall ? .16 : .1, .06); seg(d, a, b, zb, z1, '#c3c5c8', 5, tall ? 1 : .62, .32); seg(full, a, b, zb, z1, c);
   if (q.curtain && tall) for (const [i, j] of [[a-1.6, a], [b, b+1.6]]) for (let k = i; k < j; k += .6) hz ? d.soft(k, p+t+.05, .2, k+.62, p+t+.55, z1+.6, '#eeece7', .7, 10) : d.soft(p+t+.05, k, .2, p+t+.55, k+.62, z1+.6, '#eeece7', .7, 10);
  }
  wall(s, w.to*KM+t);
 }
 for (const o of cur().items || []) { const draw = FURNITURE[o.type]; if (!draw) { console.error('Unknown furniture type: ' + o.type); continue; } draw(frame(f, {w:.6, d:.6, ...o}), o, o.room && S.lights[o.room]); }
 if (cur().custom) cur().custom({box:(x0,y0,z0,x1,y1,z1,...r) => f.box(x0*KM,y0*KM,z0*KZ,x1*KM,y1*KM,z1*KZ,...r), soft:(x0,y0,z0,x1,y1,z1,...r) => f.soft(x0*KM,y0*KM,z0*KZ,x1*KM,y1*KM,z1*KZ,...r), cyl:(x,y,r,z0,z1,c,m,k,r1=r) => f.cyl(x*KM,y*KM,r*KM,z0*KZ,z1*KZ,c,m,k,r1*KM)}, S);
 if (cur().robot) { const [x, y] = S.cleaning ? cur().robot.cleaning : cur().robot.dock; f.cyl(x*KM, y*KM, 1.25, .1, .7, cur().robot.color || '#1b1c20'); f.cyl(x*KM, y*KM, .42, .7, .95, '#4a4d55'); }
 for (const r of lit.filter(here)) if (S.lights[r]) { const [x, y] = H.rooms[r].lamp; f.soft(x*KM-.8, y*KM-.8, 9.6, x*KM+.8, y*KM+.8, 10.6, '#ffd592', 1, 3, 4); }
 const g = mesh(), b = bounds(); g.box(b.c[0]-100, b.c[1]-100, -1.6, b.c[0]+100, b.c[1]+100, -1.5, '#000000', 8);
 const flat = fn => cids().flatMap(r => H.rooms[r].rects.map(() => fn(r)));
 return {draw:[...g.a, ...d.a, ...f.a], full:[...full.a, ...f.a], roof:roof.a, c:b.c, r:b.r, rects:cids().flatMap(r => H.rooms[r].rects.map(q => q.map(v => v*KM))), day:flat(r => r in S.blinds ? .12+.88*S.blinds[r]/100 : H.rooms[r].daylight ?? .3), lit:flat(r => S.lights[r] ? 1 : 0), lamps:lit.filter(r => here(r) && S.lights[r]).map(r => H.rooms[r].lamp.map(v => v*KM))};
}
const bounds = () => { const q = [...cids().flatMap(r => H.rooms[r].rects), ...(cur().outside || []).map(o => o.rect)], a = [0, 1].map(i => Math.min(...q.map(v => v[i]))*KM), b = [2, 3].map(i => Math.max(...q.map(v => v[i]))*KM); return {a, b, c:[(a[0]+b[0])/2, (a[1]+b[1])/2, 3], r:Math.hypot(b[0]-a[0], b[1]-a[1])/2+12}; };

// The building seen from the street. Metres here use 3.6 units in every direction.
function building(night) {
 const B = H.building, K = KZ, FH = 9, d = mesh(), W = B.width*K, D = (B.depth || 5.5)*K, n = B.floors, base = -7, brick = B.color || '#b8925f', trim = B.trim || '#a7a39b';
 d.box(-60, -60, base-.4, W+60, D+70, base, '#5a5c60', 8, 2); d.box(-6, D+2, base, W+6, D+9, base+.3, '#9a9a98', 7); d.box(0, 0, base, W, D, 0, '#76777a', 7); d.box(0, 0, 0, W, D-3, n*FH, B.recess || brick, 6);
 let s = 0; const balc = B.facade.filter(q => q.type == 'balcony').sort((a, b) => a.from-b.from); for (const q of [...balc, null]) { const e = q ? q.from*K : W; if (e-s > .05) d.box(s, D-3, 0, e, D, n*FH, brick, 6); if (q) s = q.to*K; }
 d.box(-.5, -.5, n*FH, W+.5, D+.5, n*FH+1.1, trim, 7); d.box(1, 1, n*FH+1.1, W-1, D-1, n*FH+1.2, '#6c6b69', 7); d.box(W*.4, D*.3, n*FH+1, W*.57, D*.7, n*FH+5, '#b5b1a8', 7);
 const win = (side, a, b, z0, z1, p, op, on) => { const t = (k, q0, q1, y0, y1, c, m, e) => side ? d.box(p+k, q0, y0, p+k+.12, q1, y1, c, m, e) : d.box(q0, p+k, y0, q1, p+k+.12, y1, c, m, e);
  t(0, a-.3, b+.3, z0-.3, z1+.3, '#d9dadb', 0, 1); t(.08, a, b, z0, z1, on ? '#ffc676' : '#1a2433', on ? 3 : 9, on ? .55+night*1.3 : 1); t(.12, (a+b)/2-.12, (a+b)/2+.12, z0, z1, '#d9dadb', 0, 1); if (op < 100) t(.16, a, b, z1-(1-op/100)*(z1-z0), z1, '#c9cacc', 5, 1); };
 for (let i = 0; i < n; i++) { const z = i*FH; B.facade.forEach((q, k) => { const a = q.from*K, b = q.to*K, mine = i == B.myFloor && q.room, op = mine ? S.blinds[q.room] ?? 100 : [100,20,60,0][(i+k)%4], on = mine ? S.lights[q.room] : i != B.myFloor && night > .3 && (i*5+k*3)%4 == 1;
   if (q.type == 'balcony') { d.box(a, D-3, z-.3, b, D+2.6, z+.3, trim, 7); d.box(a, D+2, z+.3, b, D+2.6, z+3.3, trim, 7); for (const x of [a, b-.5]) d.box(x, D, z+.3, x+.5, D+2, z+3.3, trim, 7); win(0, a+1.5, b-1.5, z+.6, z+7.4, D-3, op, on); }
   else if (q.type == 'window') win(0, a, b, z+2.6, z+7, D, op, on); }); win(1, D*.18, D*.42, z+2.6, z+7, W, 40, false); win(1, D*.58, D*.82, z+2.6, z+7, W, 100, false); }
 if (B.door != null) { const x = B.door*K; d.box(x-1.7, D, base, x+1.7, D+1.4, .8, trim, 7); d.box(x-1.2, D+1.35, base+.3, x+1.2, D+1.5, .2, '#2b2e35', 9, .9); }
 if (B.garage) { const [a, b] = B.garage.map(v => v*K); d.box(a, D-.1, base, b, D+.2, -.6, '#0c0d10'); if (S.garage) d.box(a+1, D+.15, base+.1, b-1, D+.25, -1, '#ffc676', 3, .35+night*.5); d.box(a+.6, D+.2, S.garage ? -1.4 : base+.1, b-.6, D+.5, -.8, '#b4b8be', 5); }
 const y0 = D+10.5; for (const v of B.cars || []) { const x = v.at*K, y = y0, suv = v.suv, t = suv ? .5 : 0, w = 5.5, L = suv ? 13 : 14, c = v.color; d.soft(x, y, -6.35, x+L, y+w, -3.95+t, c, .26); d.soft(x+(suv?.7:2.3), y+.45, -4.7, x+(suv?9.6:10.4), y+w-.45, -2.5+t*1.5, '#12151b', .42); d.soft(x+(suv?1.3:3.7), y+.75, -3.1+t, x+(suv?8.3:8.6), y+w-.75, -2.36+t*1.5, c, .4);
  for (const xx of [x+1.5, x+L-4]) for (const yy of [y-.05, y+w-.75]) d.soft(xx, yy, base, xx+2.5, yy+.85, -4.55, '#0b0c0e', .75); for (const xx of [x+2.1, x+L-3.4]) d.soft(xx, y+w-.1, -6.4, xx+1.3, y+w+.14, -5.15, '#aeb4bd', .9); for (const k of [.4, 3.7]) { d.soft(x+L-.75, y+k, -5.1+t, x+L+.03, y+k+1.4, -4.55+t, '#eef1f5', .5); d.soft(x-.03, y+k, -5.1+t, x+.5, y+k+1.4, -4.6+t, '#c2241d', .5); } }
 d.box(-14, D+9, base, W+12, D+9.5, base+.4, '#b5b5b2', 7); const posts = [W*.12, W*.67];
 for (const x of posts) { d.cyl(x, D+9.2, .16, base, 4.8, '#3a3d44'); d.box(x-.12, D+9.1, 4.6, x+.12, D+12.3, 4.85, '#3a3d44'); d.box(x-.4, D+11, 4.35, x+.4, D+12.6, 4.6, night > .3 ? '#ffd9a0' : '#d5d7da', night > .3 ? 3 : 0, night > .3 ? 4 : 1); }
 for (const [x, y, q] of [[W+10, D*.4, 4.6], [-10, D*.7, 4], [W+12, D+7, 3.6]]) { d.cyl(x, y, .6, base, 0, '#5b4634'); for (let i = 0; i < 9; i++) { const a = i*2.4, r = q*.62, e = q*(.55+(i%3)*.14); d.soft(x+Math.cos(a)*r-e, y+Math.sin(a)*r-e, q*.4+(i%4)*1.5-e, x+Math.cos(a)*r+e, y+Math.sin(a)*r+e, q*.4+(i%4)*1.5+e, ['#4b6a3d','#56763f','#3f5c37'][i%3], 1, 10); } }
 return {draw:d.a, full:[], roof:[], c:[W/2, D/2+6, n*2], r:Math.hypot(W, D+20, n*FH)/2+22, rects:[], day:[], lit:[], lamps:night > .3 ? posts.map(x => [x, D+12]) : []};
}

// A detached house in its garden. Same x and y as the plan; z is measured from the ground floor. 3.6 units per metre in every direction.
const GZ = -7;
const slope = (q, x, y) => { const [x0,y0,x1,y1] = q.rect; if (!Array.isArray(q.z)) return q.z ?? 0; const t = q.along == 'y' ? (y-y0)/(y1-y0) : (x-x0)/(x1-x0); return q.z[0]+(q.z[1]-q.z[0])*Math.max(0, Math.min(1, t)); };
function land(x, y) {
 const t = H.building.terrain || {}; let z = t.level ?? -.1, sum = 0, w = 0;
 for (const [a, b, h] of t.points || []) { const k = 1/((x-a)**2+(y-b)**2+.5); sum += h*k; w += k; } if (w) z = sum/w;
 for (const f of t.flats || []) { const [a, b, c, e] = f.rect, d = Math.hypot(Math.max(a-x, 0, x-c), Math.max(b-y, 0, y-e)), k = 1-smooth(0, f.blend ?? 2, d); z += (f.z-z)*k; }
 for (const q of H.building.drives || []) { const [a, b, c, e] = q.rect; if (x >= a && x <= c && y >= b && y <= e) z = slope(q, x, y)-.12; }
 return z;
}
const site = () => H.building.site || (q => [Math.min(...q.map(v => v[0]))-5, Math.min(...q.map(v => v[1]))-3, Math.max(...q.map(v => v[2]))+5, Math.max(...q.map(v => v[3]))+6])(H.building.volumes.map(v => v.rect));
const houseTop = () => Math.max(...H.building.volumes.map(v => v.z[1]), ...(H.building.roofs || []).map(v => v.z+(v.rise || v.h || .3)));
function house(night) {
 const B = H.building, K = KZ, d = mesh(), wallC = B.color || '#eceae4', trim = B.trim || '#2c2f34', ST = site();
 const bx = (x0,y0,z0,x1,y1,z1,...q) => d.box(x0*K, y0*K, GZ+z0*K, x1*K, y1*K, GZ+z1*K, ...q), pt = (x, y, z) => [x*K, y*K, GZ+z*K];
 // garden: `paving` only changes the colour of the ground, `drives` are slabs that may slope
 const M0 = 12, X0 = Math.floor(ST[0]-M0), Y0 = Math.floor(ST[1]-M0), X1 = Math.ceil(ST[2]+M0), Y1 = Math.ceil(ST[3]+M0), q0 = .5, row = (X1-X0)/q0+1, hs = []; for (let j = 0; j <= (Y1-Y0)/q0; j++) for (let i = 0; i < row; i++) hs.push(land(X0+i*q0, Y0+j*q0));
 for (let j = 0; j < (Y1-Y0)/q0; j++) for (let i = 0; i < row-1; i++) { const x = X0+i*q0, y = Y0+j*q0, g = j*row+i, pv = (B.paving || []).find(v => x+.25 > v.rect[0] && x+.25 < v.rect[2] && y+.25 > v.rect[1] && y+.25 < v.rect[3]);
  d.poly([pt(x,y,hs[g]), pt(x+q0,y,hs[g+1]), pt(x+q0,y+q0,hs[g+row+1]), pt(x,y+q0,hs[g+row])], pv ? pv.color || '#a3a19b' : B.ground || '#587a3c', 8, 2, norm([(hs[g]-hs[g+1]+hs[g+row]-hs[g+row+1])/2/q0, (hs[g]-hs[g+row]+hs[g+1]-hs[g+row+1])/2/q0, 1])); }
 for (const q of B.drives || []) { const [a, b, c, e] = q.rect, z = (x, y) => slope(q, x, y), col = q.color || '#aaa79f', m = q.material || 7; d.poly([pt(a,b,z(a,b)), pt(c,b,z(c,b)), pt(c,e,z(c,e)), pt(a,e,z(a,e))], col, m);
  d.poly([pt(a,e,z(a,e)), pt(c,e,z(c,e)), pt(c,e,z(c,e)-.35), pt(a,e,z(a,e)-.35)], col, m, 1, [0,1,0]); d.poly([pt(c,b,z(c,b)), pt(c,e,z(c,e)), pt(c,e,z(c,e)-.35), pt(c,b,z(c,b)-.35)], col, m, 1, [1,0,0]); }
 for (const q of B.slabs || []) bx(q.rect[0], q.rect[1], (q.z ?? 0)-(q.h ?? .3), q.rect[2], q.rect[3], q.z ?? 0, q.color || '#cfccc4', q.material || 2);
 for (const w of B.walls || []) { const hz = w.y != null, t = (w.thick || .15)/2, n = Math.max(1, Math.round((w.to-w.from)/.5)), s = (w.to-w.from)/n, top = u => w.top ?? (hz ? land(u, w.y+(w.offset || 0)) : land(w.x+(w.offset || 0), u))+(w.h || 1), c = w.color || '#d8d5cd';
  for (let i = 0; i < n; i++) { const a = w.from+i*s, b = a+s, za = top(a), zb = top(b), lo = Math.min(za, zb)-(w.h || 1)-.6, p = (u, k, z) => hz ? pt(u, w.y+k, z) : pt(w.x+k, u, z);
   d.poly([p(a,-t,za), p(b,-t,zb), p(b,t,zb), p(a,t,za)], c, 7); d.poly([p(a,t,za), p(b,t,zb), p(b,t,lo), p(a,t,lo)], c, 7, 1, hz ? [0,1,0] : [1,0,0]); if (i == n-1) d.poly([p(b,-t,zb), p(b,t,zb), p(b,t,lo), p(b,-t,lo)], c, 7, 1, hz ? [1,0,0] : [0,1,0]); } }
 // the house itself
 for (const v of B.volumes) bx(v.rect[0], v.rect[1], v.z[0]-(v.z[0] ? 0 : .4), v.rect[2], v.rect[3], v.z[1], v.color || wallC, v.material || 0);
 for (const v of B.roofs || []) { const o = v.overhang ?? (v.rise ? .4 : .1), [a, b, c, e] = [v.rect[0]-o, v.rect[1]-o, v.rect[2]+o, v.rect[3]+o], col = v.color || (v.rise ? '#6d4a40' : '#8b8d8f'), h = v.h || (v.rise ? .18 : .3);
  if (!v.rise) { bx(a, b, v.z, c, e, v.z+h, col, 7); bx(a+.35, b+.35, v.z+h, c-.35, e-.35, v.z+h+.02, '#c9c6bd', 7); continue; }
  const y = v.ridge == 'y', [m0, m1] = y ? [v.rect[0], v.rect[2]] : [v.rect[1], v.rect[3]], mid = (m0+m1)/2, k = v.rise/(mid-m0), eave = v.z-o*k, top = v.z+v.rise, [l0, l1] = y ? [b, e] : [a, c], [s0, s1] = y ? [a, c] : [b, e], p = (l, s, z) => y ? pt(s, l, z) : pt(l, s, z);
  for (const s of [s0, s1]) { d.poly([p(l0,s,eave+h), p(l1,s,eave+h), p(l1,mid,top+h), p(l0,mid,top+h)], col, 6); d.poly([p(l0,s,eave), p(l1,s,eave), p(l1,s,eave+h), p(l0,s,eave+h)], trim, 0, 1, y ? [Math.sign(s-mid),0,0] : [0,Math.sign(s-mid),0]); d.poly([p(l1,s,eave), p(l1,mid,top), p(l1,mid,top+h), p(l1,s,eave+h)], trim, 0, 1, y ? [0,1,0] : [1,0,0]); }
  for (const l of y ? [v.rect[1], v.rect[3]] : [v.rect[0], v.rect[2]]) d.poly([p(l,m0,v.z), p(l,m1,v.z), p(l,mid,top)], v.gable || wallC, 0, 1, y ? [0,1,0] : [1,0,0]); }
 for (const v of B.pergolas || []) { const [a, b, c, e] = v.rect, z = v.z ?? 2.7, w = v.color || '#9a6a3c'; for (const y of [b, e-.12]) bx(a, y, z-.2, c, y+.12, z, w, 1); for (let x = a; x <= c-.05; x += v.step || .5) bx(x, b, z, x+.09, e, z+.14, w, 1); for (const x of [a, c-.12]) for (const y of v.posts == 'front' ? [e-.12] : [b, e-.12]) bx(x, y, -.3, x+.12, y+.12, z-.2, w, 1); }
 // openings on the two sides the camera sees: s (facing +y) and e (facing +x). `at` is where that wall stands
 for (const o of B.openings || []) { const E = o.side == 'e', [z0, z1] = o.z || [.9, 2.2], f = (k0, a, b, y0, y1, k1, ...q) => E ? bx(o.at+k0, a, y0, o.at+k1, b, y1, ...q) : bx(a, o.at+k0, y0, b, o.at+k1, y1, ...q), a = o.from, b = o.to, on = o.room && S.lights[o.room], frame = o.frame || trim;
  if (o.type == 'garage') { f(0, a, b, z0, z1, .03, '#0c0d10'); if (S.garage) f(.03, a+.1, b-.1, z0+.05, z1-.3, .05, '#ffc676', 3, .35+night*.5); for (let z = S.garage ? z1-.45 : z0; z < z1-.05; z += .42) f(.04, a+.03, b-.03, z, Math.min(z1, z+.39), .1, o.color || '#b4b8be', 5); continue; }
  if (o.type == 'door') { f(0, a-.08, b+.08, z0, z1+.08, .04, frame); f(.03, a, b, z0, z1, .09, o.color || '#9a6a3c', 1); f(.09, b-.2, b-.14, z0+.85, z0+1.25, .14, '#c9cdd2'); continue; }
  const op = S.blinds[o.room] ?? 100, n = o.panes || Math.max(1, Math.round((b-a)/1.1)); f(0, a-.06, b+.06, z0-.06, z1+.06, .04, frame); f(.03, a, b, z0, z1, .06, on ? '#ffc676' : '#1c2836', on ? 3 : 9, on ? .5+night*1.2 : 1); for (let i = 1; i < n; i++) f(.03, a+(b-a)*i/n-.03, a+(b-a)*i/n+.03, z0, z1, .08, frame); if (op < 100) f(.06, a, b, z1-(1-op/100)*(z1-z0), z1, .1, '#c9cacc', 5, 1); }
 // furniture types work outdoors too. They stand on the ground unless they have a z
 const s = K/KM, at = z => ({box:(x0,y0,z0,x1,y1,z1,...q) => d.box(x0*s,y0*s,GZ+z*K+z0,x1*s,y1*s,GZ+z*K+z1,...q), soft:(x0,y0,z0,x1,y1,z1,...q) => d.soft(x0*s,y0*s,GZ+z*K+z0,x1*s,y1*s,GZ+z*K+z1,...q), cyl:(x,y,r,z0,z1,c,m,k,r1=r) => d.cyl(x*s,y*s,r*s,GZ+z*K+z0,GZ+z*K+z1,c,m,k,r1*s)});
 for (const o of B.items || []) { const draw = FURNITURE[o.type], q = {w:.6, d:.6, ...o}; if (!draw) { console.error('Unknown furniture type: ' + o.type); continue; } const {z, ...rest} = o; draw(frame(at(z ?? land(q.x+q.w/2, q.y+q.d/2)+((B.drives || []).some(v => q.x+q.w/2 > v.rect[0] && q.x+q.w/2 < v.rect[2] && q.y+q.d/2 > v.rect[1] && q.y+q.d/2 < v.rect[3]) ? .12 : 0)), q), rest, o.room && S.lights[o.room]); }
 if (B.custom) B.custom({box:bx, soft:(x0,y0,z0,x1,y1,z1,...q) => d.soft(x0*K,y0*K,GZ+z0*K,x1*K,y1*K,GZ+z1*K,...q), cyl:(x,y,r,z0,z1,c,m,k,r1=r) => d.cyl(x*K,y*K,r*K,GZ+z0*K,GZ+z1*K,c,m,k,r1*K)}, S);
 const R = Math.hypot(ST[2]-ST[0], ST[3]-ST[1])/2*K;
 return {draw:d.a, full:[], roof:[], c:[(ST[0]+ST[2])/2*K, (ST[1]+ST[3])/2*K, 0], r:R+30, fade:(R+5)/.95, lampZ:2.2, rects:[], day:[], lit:[], lamps:night > .3 ? (B.lamps || []).map(v => v.map(q => q*K)) : []};
}

// ---------- projection shared by the 3D view and the labels ----------
const P = (x, y, z = 0) => [(x-y)*.866*PXU, (x+y)*.46*PXU - z*PXU], M = (x, y, z = 0) => S.view == 'apt' ? P(x*KM, y*KM, z*KZ) : P(x*KZ, y*KZ, z*KZ+(HOUSE_VIEW ? GZ : 0));
const mobile = () => !TV && innerWidth <= 860;
const calls = () => ((S.view == 'apt' ? cur().callouts : H.building.callouts) || []).filter(c => (!c.room || H.rooms[c.room]) && (!c.show || c.show(S)));
function viewBox() {
 let q; if (S.view == 'apt') { const {a, b} = bounds(); q = [[a[0],a[1]],[b[0],a[1]],[a[0],b[1]],[b[0],b[1]]].flatMap(([x,y]) => [P(x,y,-2), P(x,y,x==b[0]||y==b[1] ? 2 : 10.5)]); }
 else if (HOUSE_VIEW) { const [x0, y0, x1, y1] = site(), t = houseTop(), v = H.building.volumes; q = [[x0,y0],[x1,y0],[x0,y1],[x1,y1]].map(([x,y]) => M(x, y, land(x, y))).concat(v.flatMap(({rect:[a,b,c,e], z}) => [M(a,b,Math.max(z[1],z[1] > t/2 ? t : 0)), M(c,b,z[1]), M(a,e,z[1])])); }
 else { const B = H.building, W = B.width*KZ, D = (B.depth||5.5)*KZ, h = B.floors*9+2; q = [P(0,0,h), P(W,0,h), P(0,D,h), P(W,D,h), P(-14,D+18,-7), P(W+14,D+18,-7), P(W+14,D*.4,4), P(-14,D*.7,4)]; }
 if (!mobile()) for (const c of calls()) { const [x, y] = M(...c.at); q.push([x+(c.left ? -190 : 190), y-(c.lift ?? 90)-24], [x, y-(c.lift ?? 90)+24]); }
 const pad = mobile() ? 14 : 24, x0 = Math.min(...q.map(v => v[0]))-pad, y0 = Math.min(...q.map(v => v[1]))-pad; return [x0, y0, Math.max(...q.map(v => v[0]))+pad-x0, Math.max(...q.map(v => v[1]))+pad-y0];
}
const val = (v, ...a) => typeof v == 'function' ? v(S, ...a) : v ?? '';
const bearingUp = () => S.view == 'apt' || HOUSE_VIEW ? H.bearing-90 : H.building.faces+180; // compass bearing of the -y axis
function overlay() {
 let o = ''; const vb = viewBox();
 if (S.view == 'apt') { for (const r of lit.filter(here)) o += `<g data-room="${r}"${TV ? '' : ` tabindex="0" role="button" aria-pressed="${S.lights[r]}" aria-label="${esc(H.rooms[r].name)}"`}>` + H.rooms[r].rects.map(([a,b,c,d]) => `<polygon points="${[[a,b],[c,b],[c,d],[a,d]].map(q => M(...q).map(v => v.toFixed(1)).join()).join(' ')}" fill="transparent"/>`).join('') + '</g>';
  const fs = mobile() ? ` style="font-size:${(11.5*vb[2]/(innerWidth-16)).toFixed(1)}px"` : '';
  for (const r of cids()) { const R = H.rooms[r], q = R.rects[0], [x, y] = M(...(R.label || R.lamp || [(q[0]+q[2])/2, (q[1]+q[3])/2])); if (!(mobile() && R.small)) o += `<text class="rn"${fs} x="${x}" y="${y}">${esc(R.name)}</text>`; } }
 if (!mobile()) { for (const c of calls()) { const [x, y] = M(...c.at), ly = y-(c.lift ?? 90), up = ly < y, k = c.left ? -9 : 9, a = c.left ? 'end' : 'start', tone = {ok:'#5fe39a', warm:'#ffbe5c', bad:'#ff9d5c'}[val(c.tone)] || '#eef0f5'; o += `<g pointer-events="none"><path class="cl" d="M${x} ${y}V${up ? ly-14 : ly+20}" stroke="#ffffff80"/><circle cx="${x}" cy="${y}" r="3.5" fill="#fff"/><text class="ct ${esc(val(c.tone))}" x="${x+k}" y="${ly}" fill="${tone}" text-anchor="${a}">${esc(val(c.title))}</text><text class="cs" x="${x+k}" y="${ly+18}" text-anchor="${a}">${esc(val(c.sub))}</text></g>`; }
  const cx = vb[0]+40, cy = vb[1]+vb[3]-50, f = (b, k) => { const t = (b-bearingUp())*Math.PI/180, [u, v] = P(Math.sin(t)*k, -Math.cos(t)*k); return [cx+u, cy+v]; }; o += `<g pointer-events="none"><polygon points="${f(0,4.2)} ${f(90,1.1)} ${f(270,1.1)}" fill="#ff5b4d"/><polygon points="${f(180,4.2)} ${f(90,1.1)} ${f(270,1.1)}" fill="#ffffffb0"/><text class="cs" x="${f(0,6)[0]}" y="${f(0,6)[1]+5}" text-anchor="middle">N</text></g>`; }
 return `<svg viewBox="${vb.join(' ')}" role="group" aria-label="${esc(H.name)}">${o}</svg>`;
}

// ---------- sun, sky and weather ----------
const rad = Math.PI/180, mix = (a, b, k) => a.map((v, i) => v*(1-k)+b[i]*k), smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x-a)/(b-a))); return x*x*(3-2*x); };
function sun(t) { const n = t/864e5+2440587.5-2451545, g = (357.528+.9856003*n)*rad, l = (280.46+.9856474*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad, e = 23.439*rad, dec = Math.asin(Math.sin(e)*Math.sin(l)), ra = Math.atan2(Math.cos(e)*Math.sin(l), Math.cos(l)), h = ((18.697374558+24.06570982441908*n)*15+H.lon)*rad-ra, p = H.lat*rad, el = Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(h)), az = Math.atan2(-Math.sin(h), Math.tan(dec)*Math.cos(p)-Math.sin(p)*Math.cos(h)); return {el:el/rad, az:(az/rad+360)%360}; }
const SKY = {sun:[1,1], partly:[.6,.95], cloudy:[.1,.8], rain:[.02,.5]}; // share of direct sun, share of sky light
function light() { const s = sun(+when()), [cs, ck] = SKY[S.weather], day = smooth(-7, 9, s.el), b = smooth(-1, 7, s.el)*cs, ce = Math.cos(s.el*rad), up = bearingUp();
 let D = [Math.cos((s.az-up-90)*rad)*ce, -Math.cos((s.az-up)*rad)*ce, Math.sin(s.el*rad)], C = mix([1,.42,.17], [1,.93,.82], smooth(0, 18, s.el)).map(v => v*3.4*b); const nt = 1-smooth(-9, -2, s.el); if (s.el < -1) { D = norm([-.35,-.55,.75]); C = [.1,.14,.27].map(v => v*nt*(cs*.8+.1)); }
 return {el:s.el, day, D, C, K:mix([.05,.065,.12], mix([.8,.87,1], [.84,.87,.92], 1-smooth(.2,.8,cs)), day).map(v => v*ck), ex:1.55-.6*day+(S.weather == 'rain' ? .12 : 0)}; }
function backdrop(z) { const g = 1-smooth(.2, .8, SKY[S.weather][0]), K = [[-14,[24,21,42],[8,9,14]],[-5,[74,56,104],[30,22,34]],[1,[122,88,120],[74,48,44]],[8,[98,118,148],[52,58,72]],[20,[78,114,152],[38,54,74]]]; let a = K[0][1], b = K[0][2]; for (let i = 1; i < K.length; i++) { const k = smooth(K[i-1][0], K[i][0], z.el); a = mix(a, K[i][1], k); b = mix(b, K[i][2], k); }
 const w = S.weather == 'rain' ? .8 : g*.75, q = mix([20,22,28], S.weather == 'rain' ? [70,80,92] : [100,110,122], z.day), c = v => `rgb(${v.map(Math.round)})`; a = mix(a, q, w); b = mix(b, q.map(v => v*.45), w); document.documentElement.style.background = `linear-gradient(180deg,${c(a)} 0,${c(mix(a,b,.55))} 45%,${c(b)} 100%) fixed`; }

// ---------- renderer: adds up to 128 slightly different passes, which gives soft shadows ----------
const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', {alpha:true, premultipliedAlpha:true, antialias:false, preserveDrawingBuffer:true});
const LV = `layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec3 c;layout(location=3)in vec2 m;`, HD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
const FS = HD + `in vec3 P,N,Cc;flat in vec2 M;out vec4 o;uniform mat4 sM,kM;uniform sampler2DShadow sT,kT,lT;uniform vec3 sD,sC,kD,kC,lP,lC,amb,gc;uniform vec2 lK;uniform vec4 rc[24];uniform float dy[24],lt[24];uniform int nr;uniform float fr,wet;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
float sh(sampler2DShadow t,mat4 m,vec3 q){vec3 s=(m*vec4(q,1)).xyz*.5+.5;if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(1))))return 1.;return texture(t,vec3(s.xy,s.z-.0012));}
void main(){int k=int(M.x+.5);vec3 n=normalize(N),a=Cc;float al=1.,gl=0.;
if(k==1){vec2 q=abs(n.z)>.5?P.xy:(abs(n.y)>.5?P.xz:P.yz);float r=floor(q.y/1.3),x=q.x+h(vec2(r,3.))*11.;float id=floor(x/11.);a*=.78+.36*h(vec2(r,id));a*=.9+.2*ns(vec2(x*.7,q.y*9.));float g=min(fract(q.y/1.3),fract(x/11.)*8.);a*=mix(.55,1.,smoothstep(0.,.07,g));gl=.35;}
if(k==2){vec2 q=abs(n.z)>.5?P.xy:(abs(n.y)>.5?P.xz:P.yz),f=abs(fract(q/3.4)-.5);a*=.93+.1*h(floor(q/3.4));a*=mix(1.,.66,smoothstep(.475,.49,max(f.x,f.y)));gl=.4;}
if(k==11){vec2 q=abs(n.z)>.5?P.xy:(abs(n.y)>.5?P.xz:P.yz),f=abs(fract(q/3.)-.5);a*=.62+.5*h(floor(q*5.5))+.24*h(floor(q*2.6));a*=mix(1.,.72,smoothstep(.482,.494,max(f.x,f.y)));gl=.6;}
if(k==5){float f=fract(P.z/.62);a*=mix(.5,1.,smoothstep(0.,.22,f))*mix(1.,.86,f);al=M.y;}
if(k==6){vec2 q=vec2(abs(n.y)>.5?P.x:P.y,P.z);float r=floor(q.y/.42);vec2 b=vec2(q.x/1.3+mod(r,2.)*.5,q.y/.42);a*=.82+.34*h(floor(b));vec2 f=fract(b);a*=mix(.8,1.,step(.08,f.x)*step(.16,f.y));}
if(k==7)a*=.86+.2*ns(P.xy*1.3+P.z*1.7)+.08*ns(P.xz*6.);
if(k==10)a*=.86+.26*ns(P.xy*7.+P.z*6.);
if(k==9){al=M.y;gl=1.;}if(k==0)al=M.y;
if(al<.999&&fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+fr*.61803399)>al)discard;
if(k==3){o=vec4(a*M.y,1);return;}
vec3 q=P+n*.12;float df=1.,li=0.,ins=0.;vec2 w=P.xy+n.xy*.6;for(int i=0;i<nr;i++){if(w.x>rc[i].x&&w.y>rc[i].y&&w.x<rc[i].z&&w.y<rc[i].w&&n.z>-.5){df=dy[i];li=lt[i];ins=1.;break;}}
float sv=max(dot(n,sD),0.);if(sv>0.)sv*=sh(sT,sM,q);float kv=max(dot(n,kD),0.);if(kv>0.)kv*=sh(kT,kM,q);
if(k==8){if(n.z<.5)discard;if(M.y<1.5){float e=1.-smoothstep(gc.z*.45,gc.z*1.2,length(P.xy-gc.xy));o=vec4(0,0,0,.62*(1.-2.*kv)*e);return;}
 float e=1.-smoothstep(gc.z*.5,gc.z*.95,length(P.xy-gc.xy));a*=.85+.3*ns(P.xy*.7)*ns(P.xy*3.);a*=mix(1.,.45,wet);vec3 c=a*(kC*2.*kv+sC*sv+amb)+wet*kC*.10*(.4+ns(P.xy*.25));o=vec4(c*e,e);return;}
vec3 L=lP-q;float d2=dot(L,L),lv=0.;L/=sqrt(d2);float dd=lP.z-q.z;if(dd>.3){vec2 u=(q.xy-lP.xy)/dd/lK.x;if(max(abs(u.x),abs(u.y))<1.){float z=(lK.y*dd-1.)*0.;float zn=(16.3*dd-9.6)/(15.7*dd);lv=texture(lT,vec3(u*.5+.5,zn*.5+.5-.0006));}}
vec3 V=normalize(vec3(1,1,.92));lv*=max(dot(n,L),0.)/(1.+d2/95.);
vec3 c=a*(kC*2.*kv*df+sC*sv+lC*lv+amb*df+li*vec3(1.,.72,.42)*.11);
if(gl>0.){c+=gl*.5*sC*pow(max(dot(n,normalize(sD+V)),0.),40.)*step(.001,sv)+gl*.35*lC*lv*pow(max(dot(n,normalize(L+V)),0.),30.)+gl*.05*kC*df*pow(1.-max(dot(n,V),0.),2.);if(k==9)c+=kC*.10*(.5+.5*n.z);}
o=vec4(c,1);}`;
const norm = v => { const l = Math.hypot(...v); return v.map(x => x/l); }, cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], dot = (a, b) => a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
let E = null, job = {n:0, key:''}, raf = 0; const PASSES = DRAW.passes;
function initGL() {
 if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return;
 const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const c = {}; return {p, u:n => n in c ? c[n] : c[n] = gl.getUniformLocation(p, n)}; };
 const QV = HD + 'void main(){vec2 p=vec2(gl_VertexID%2*4-1,gl_VertexID/2*4-1);gl_Position=vec4(p,0,1);}';
 E = {w:0, e:gl.createVertexArray(),
  main:prog(HD+LV+`out vec3 P,N,Cc;flat out vec2 M;uniform vec4 vb;uniform vec2 jt,dz;void main(){P=p;N=n;Cc=c;M=m;vec2 s=vec2((p.x-p.y)*6.928,(p.x+p.y)*3.68-p.z*8.);gl_Position=vec4((s.x-vb.x)/vb.z*2.-1.+jt.x,1.-(s.y-vb.y)/vb.w*2.+jt.y,-(dot(p,vec3(1,1,.92))-dz.x)/dz.y,1);}`, FS),
  dir:prog(HD+LV+'uniform mat4 u;void main(){gl_Position=(m.x>7.5&&m.x<9.5&&m.y<1.5)||m.x==3.?vec4(9,9,9,1):u*vec4(p,1);}', HD+'void main(){}'),
  lamp:prog(HD+LV+'uniform vec3 l;uniform float t;void main(){float d=l.z-p.z;gl_Position=m.x==3.||m.x==9.?vec4(9,9,9,1):vec4((p.xy-l.xy)/t,(16.3*d-9.6)/15.7,d);}', HD+'void main(){}'),
  add:prog(QV, HD+'uniform sampler2D t;out vec4 o;void main(){o=texelFetch(t,ivec2(gl_FragCoord.xy),0);}'),
  out:prog(QV, HD+'uniform sampler2D t;uniform float k,ex;out vec4 o;void main(){vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0)*k;float a=clamp(c.a,0.,1.);vec3 x=c.rgb/max(a,.001)*ex;x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);o=vec4(pow(clamp(x,0.,1.),vec3(1./2.2))*a,a);}'),
  sm:[2048,1024,1024].map(z => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, z, z); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); return {t, f, z}; }),
  vao:['draw','full','roof'].reduce((o, k) => { const v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); [[3,0],[3,12],[3,24],[2,36]].forEach(([n, s], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, s); }); o[k] = {v, b, n:0}; return o; }, {})};
}
function resize() { const q = viewBox(), w = Math.min(DRAW.width, Math.round(cv.clientWidth*Math.min(devicePixelRatio || 1, 2))), h = Math.round(w*q[3]/q[2]); E.vb = q; if (!w || (w == E.w && h == E.h)) return !!w; E.w = cv.width = w; E.h = cv.height = h;
 const make = depth => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let r; if (depth) { r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r); } return {t, f, r}; };
 for (const k of ['tmp','acc']) if (E[k]) { gl.deleteTexture(E[k].t); gl.deleteFramebuffer(E[k].f); if (E[k].r) gl.deleteRenderbuffer(E[k].r); } E.tmp = make(true); E.acc = make(false); return true; }
const lightMatrix = (d, c, r) => { const x = norm(cross(Math.abs(d[2]) > .95 ? [1,0,0] : [0,0,1], d)), y = cross(d, x), k = 1/r; return new Float32Array([x[0]*k,y[0]*k,-d[0]*k,0, x[1]*k,y[1]*k,-d[1]*k,0, x[2]*k,y[2]*k,-d[2]*k,0, -dot(x,c)*k,-dot(y,c)*k,dot(d,c)*k,1]); };
const halton = (i, b) => { let f = 1, r = 0; for (i++; i > 0; i = Math.floor(i/b)) { f /= b; r += f*(i%b); } return r; };
function render() { const z = light(); backdrop(z); if (!E || !cv.isConnected || !resize()) { job.z = z; return; } const night = 1-z.day, key = JSON.stringify([S.view, S.floor, S.lights, S.blinds, S.cleaning, S.garage, S.extra, night > .3, S.view == 'apt' ? 0 : night.toFixed(1), when().getMonth()]);
 if (key != job.key) { const own = S.view == 'apt' ? cur().scene : H.building.scene, s = (NIGHT = night, own) ? own({mesh, when}, S, night) : S.view == 'apt' ? apartment() : HOUSE_VIEW ? house(night) : building(night); if (s.rects.length > 24) throw Error('Too many room rectangles: the limit is 24'); for (const k in E.vao) { const o = E.vao[k]; gl.bindBuffer(gl.ARRAY_BUFFER, o.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(s[k]), gl.STATIC_DRAW); o.n = s[k].length/11; s[k] = 0; } job.s = s; job.key = key; }
 job.z = z; job.n = 0; gl.bindFramebuffer(gl.FRAMEBUFFER, E.acc.f); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); if (!raf) raf = requestAnimationFrame(loop); }
function pass(i) {
 const {s, z} = job, dr = (...k) => k.forEach(q => { const o = E.vao[q]; if (o.n) { gl.bindVertexArray(o.v); gl.drawArrays(gl.TRIANGLES, 0, o.n); } }), apt = S.view == 'apt'; gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
 // Every other indoor pass casts the sun through full-height walls and a roof, so sunlight only enters by the windows.
 const a = halton(i,2)*6.283, e = .035*Math.sqrt(halton(i,3)), D = norm([z.D[0]+Math.cos(a)*e, z.D[1]+Math.sin(a)*e, z.D[2]+e*.3]), cz = halton(i,5)*.96+.04, sz = Math.sqrt(1-cz*cz), ph = halton(i,7)*6.283, Kd = [sz*Math.cos(ph), sz*Math.sin(ph), cz], sM = lightMatrix(D, s.c, s.r), kM = lightMatrix(Kd, s.c, s.r), roofed = apt && i%2 == 0;
 const shadow = (k, f) => { const m = E.sm[k]; gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.z, m.z); gl.clear(gl.DEPTH_BUFFER_BIT); f(); };
 gl.useProgram(E.dir.p); shadow(0, () => { gl.uniformMatrix4fv(E.dir.u('u'), false, sM); roofed ? dr('full','roof') : dr('draw'); }); shadow(1, () => { gl.uniformMatrix4fv(E.dir.u('u'), false, kM); dr('draw'); });
 const nl = s.lamps.length, lp = nl ? s.lamps[i%nl] : [0,0], l = [lp[0]+(halton(i,11)-.5)*2, lp[1]+(halton(i,13)-.5)*2, apt ? 11.6 : s.lampZ || 4.2]; if (nl) { gl.useProgram(E.lamp.p); shadow(2, () => { gl.uniform3fv(E.lamp.u('l'), l); gl.uniform1f(E.lamp.u('t'), 4); dr(apt ? 'full' : 'draw'); }); }
 gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, E.tmp.f); gl.viewport(0, 0, E.w, E.h); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
 const u = E.main.u, sw = apt ? (roofed ? 2 : .5) : 1; gl.useProgram(E.main.p); E.sm.forEach((t, k) => { gl.activeTexture(gl.TEXTURE0+k); gl.bindTexture(gl.TEXTURE_2D, t.t); }); ['sT','kT','lT'].forEach((n, k) => gl.uniform1i(u(n), k));
 gl.uniform4fv(u('vb'), E.vb); gl.uniform2f(u('dz'), s.c[0]+s.c[1], s.r*2.2+40); gl.uniform3f(u('gc'), s.c[0], s.c[1], s.fade || s.r); gl.uniform2f(u('jt'), (halton(i,2)-.5)*2/E.w, (halton(i,3)-.5)*2/E.h); gl.uniformMatrix4fv(u('sM'), false, sM); gl.uniformMatrix4fv(u('kM'), false, kM);
 const v3 = {sD:D, sC:z.C.map(v => v*sw), kD:Kd, kC:z.K, amb:z.K.map(v => v*.22), lP:l, lC:[1,.7,.4].map(v => v*(apt ? 1.5 : 1.1)*nl)}; for (const k in v3) gl.uniform3fv(u(k), v3[k]); gl.uniform2f(u('lK'), 4, 1); gl.uniform1i(u('nr'), s.rects.length); if (s.rects.length) { gl.uniform4fv(u('rc[0]'), s.rects.flat()); gl.uniform1fv(u('dy[0]'), s.day); gl.uniform1fv(u('lt[0]'), s.lit); } gl.uniform1f(u('fr'), i); gl.uniform1f(u('wet'), S.weather == 'rain' ? 1 : 0); dr('draw');
 gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.bindFramebuffer(gl.FRAMEBUFFER, E.acc.f); gl.useProgram(E.add.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, E.tmp.t); gl.bindVertexArray(E.e); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
}
// On a TV the drawing gives way to the remote: it waits while the arrows are in use, and for the chip to finish one frame before asking for the next.
let arrow = -1e9; if (TV) addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) arrow = performance.now(); }, true);
const busy = () => TV && (performance.now()-arrow < 500 || (E.fence && gl.clientWaitSync(E.fence, 0, 0) == gl.TIMEOUT_EXPIRED));
function loop() { raf = 0; if (!E || !cv.isConnected || !job.s) return; if (busy()) { raf = requestAnimationFrame(loop); return; } const k = job.n < 16 ? DRAW.first : DRAW.next; for (let i = 0; i < k && job.n < PASSES; i++) pass(job.n++); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, E.w, E.h); gl.useProgram(E.out.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, E.acc.t); gl.uniform1f(E.out.u('k'), 1/job.n); gl.uniform1f(E.out.u('ex'), job.z.ex); gl.bindVertexArray(E.e); gl.drawArrays(gl.TRIANGLES, 0, 3); if (TV) { gl.deleteSync(E.fence || null); E.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); } if (job.n < PASSES) raf = requestAnimationFrame(loop); }

// ---------- rain and stars behind the house ----------
const rc = document.getElementById('rain'), rx = rc.getContext('2d'), drops = Array.from({length:260}, (_, i) => [halton(i,2), halton(i,3), .5+halton(i,5)]), still = TV || matchMedia('(prefers-reduced-motion:reduce)').matches; let rr = 0;
function sky(t = 0) { rr = 0; if (rc.width != innerWidth || rc.height != innerHeight) { rc.width = innerWidth; rc.height = innerHeight; } rx.clearRect(0, 0, rc.width, rc.height); if (S.weather == 'rain') { for (const [x, y, s] of drops) { const Y = ((y+t*.0011*s)%1)*(rc.height+60)-40, X = x*(rc.width+80)-Y*.08; rx.strokeStyle = `rgba(205,220,240,${.13*s})`; rx.beginPath(); rx.moveTo(X, Y); rx.lineTo(X-2.6*s, Y+30*s); rx.stroke(); } if (!still) rr = requestAnimationFrame(sky); } else { const k = (1-job.z.day)*SKY[S.weather][0]; if (k > .05) for (const [x, y, s] of drops.slice(0, 110)) { rx.fillStyle = `rgba(255,255,255,${k*.5*s})`; rx.fillRect(x*rc.width, y*rc.height*.6, s, s); } } }
const paint = () => { render(); cancelAnimationFrame(rr); sky(performance.now()); };

// ---------- page ----------
const ICON = {home:'M4 11l8-7 8 7v9h-5v-6H9v6H4z', bulb:'M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c1 1 1 1.5 1 2.5h6c0-1 0-1.5 1-2.5A6 6 0 0 0 12 3z', temp:'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0z', car:'M4 16v-4l2-5h12l2 5v4zM4 12h16M6 16v2M18 16v2', bolt:'M13 3L6 13h5l-1 8 7-11h-5z', garage:'M3 20V9l9-5 9 5v11M7 20v-8h10v8M7 16h10', blind:'M4 4h16M6 4v13h12V4M6 8h12M6 12h12M12 17v3', robot:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 8a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', flame:'M12 3c.5 3.5 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2.3-4.7.2 1.7 1 2.7 2.2 3.2C11.5 9 11 6 12 3z', snow:'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5', auto:'M5 11a7 7 0 0 1 12-4l2.5 2.5M19.5 4.5v5h-5M19 13a7 7 0 0 1-12 4l-2.5-2.5M4.5 19.5v-5h5', play:'M8 5l11 7-11 7z', pause:'M8 5v14M16 5v14', power:'M12 3v9M7 6.5a8 8 0 1 0 10 0', shield:'M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2 2 4-4', info:'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM12 11v5M12 8v.1'};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n] || ICON.info}"/></svg>`, head = (t, s) => `<header><div><h1>${esc(t)}</h1><p>${esc(s)}</p></div><div class="clock"><b class="t"></b><span class="dd"></span></div></header>`;
const card = c => { const w = val(c.warn); return `<div class="card ${w ? 'warn' : ''}"><small>${esc(c.title)}</small><div class="big">${esc(val(c.value))} <small>${esc(c.unit || '')}</small></div><small class="${w ? 'w' : ''}">${esc(val(c.note))}</small></div>`; };
const act = (a, i, t, on, none) => `<button data-a="${a}" class="${on ? 'on' : ''}"${none ? ' disabled' : ''}>${icon(i)}<span>${sending(a) ? T.sending : t}</span></button>`, kv = ([a, b, c, d]) => `<div class="kv"><span>${esc(a)}${d ? `<small class="last">${esc(val(d))}</small>` : ''}</span><span class="${val(c)}">${esc(val(b))}</span></div>`;
const pages = () => [{id:'home', icon:'home', title:T.home, sub:val(H.status)}, {id:'rooms', icon:'bulb', title:T.rooms, sub:`${nOn()} ${T.nOn}`}, ...(H.pages || []).map((p, i) => ({id:'p'+i, icon:p.icon, title:p.title, sub:val(p.sub), page:p}))];
const garageBtn = () => act('garage','garage', S.garage == null ? `${T.garage}: ${T.noData}` : S.garage ? T.closeG : T.openG, S.garage, S.garage == null), acsOn = () => S.ac.some(q => q.on && !q.fixed);
function homePage() { const vb = viewBox(), b = blindAvg(), hasB = Object.keys(S.blinds).length; const h = when();
 return head(T.home, val(H.status)) + (H.building || FLOORS.length > 1 ? `<div><span class="seg">${[...FLOORS.map((f, i) => ['f'+i, f.name]), ...(H.building ? [['bld', HOUSE_VIEW ? T.house : T.bld]] : [])].map(([k, t]) => `<button data-v="${k}" aria-pressed="${(S.view == 'bld' ? 'bld' : 'f'+S.floor) == k}">${t}</button>`).join('')}</span></div>` : '') +
 `<div class="sim"><label>${T.hour} <input id="hr" type="range" min="0" max="23.75" step=".25" value="${S.hour ?? h.getHours()+h.getMinutes()/60}"><b class="t"></b></label><button data-now="1" ${S.hour == null ? 'disabled' : ''}>${T.now}</button>${hasB ? `<label>${T.blinds} <input id="bl" type="range" min="0" max="100" step="5" value="${b}"><b id="blv">${b}%</b></label>` : ''}<span class="seg">${Object.keys(SKY).map(k => `<button data-w="${k}" aria-pressed="${S.weather == k}">${T[k]}</button>`).join('')}</span></div>` +
 `<div id="stage"><div id="scene" style="aspect-ratio:${vb[2]}/${vb[3]};--r:${vb[2]/vb[3]}">${overlay()}</div></div>${E ? '' : `<p class="note">${T.noGl}</p>`}<div class="acts">${HAS_GARAGE ? garageBtn() : ''}${hasB ? act('blinds','blind', b ? T.closeB : T.openB) : ''}${act('off','bulb', T.lightsOff, nOn())}${LIVE && S.ac.length ? act('acs','temp', T.acsShort, acsOn(), !acsOn()) : ''}${ROBOT ? act('clean','robot', S.cleaning ? T.stop : T.clean, S.cleaning) : ''}</div>` +
 `<div class="phone card">${FLOORS.flatMap(f => f.callouts || []).map(c => kv([val(c.sub), val(c.title)])).join('')}</div><div class="row">${(H.cards || []).map(card).join('')}</div>`; }
const blindRow = r => { const v = S.blinds[r], w = sending('blind'+r); return `<p class="sub">${w ? T.sending : `${T.blindAt} ${v == null ? T.noData : v+'%'}`}</p><div class="modes">${[[100, T.open], [50, T.half], [0, T.close], ['stop', T.halt]].map(([k, t]) => `<button data-b="${r},${k}" aria-pressed="${v === k}"${v == null ? ' disabled' : ''}>${t}</button>`).join('')}</div>`; };
const roomsPage = () => LIVE ? head(T.rooms, `${nOn()} ${T.nOn}`) + `<div class="page row">${lit.map(r => { const v = S.lights[r]; return `<div class="card room ${v ? 'on' : ''}"><button class="lamp ${v ? 'on' : ''}" data-room="${r}" aria-pressed="${!!v}"${v == null ? ' disabled' : ''}><span><b>${esc(H.rooms[r].name)}</b><small>${sending('room'+r) ? T.sending : v == null ? T.noData : v ? T.on : T.off}</small></span><span class="sw"></span></button>${r in S.blinds ? blindRow(r) : ''}</div>`; }).join('')}</div>` : head(T.rooms, `${nOn()} ${T.nOn}`) + `<div class="page row">${lit.map(r => `<button class="lamp ${S.lights[r] ? 'on' : ''}" data-room="${r}" aria-pressed="${!!S.lights[r]}"${S.lights[r] == null ? ' disabled' : ''}><span><b>${esc(H.rooms[r].name)}</b><small>${sending('room'+r) ? T.sending : S.lights[r] == null ? T.noData : S.lights[r] ? T.on : T.off}${r in S.blinds ? ` · ${T.blindAt} ${S.blinds[r] == null ? T.noData : S.blinds[r]+'%'}` : ''}</small></span><span class="sw"></span></button>`).join('')}</div>`;
// How an air conditioner looks on a TV: colour and symbol by mode. Without a mode, the two temperatures tell.
const MODE = {heat:'flame', cool:'snow', auto:'auto', off:'power', other:'temp'}, acMode = q => !q.on ? 'off' : q.mode in MODE ? q.mode : q.set < q.now ? 'cool' : 'heat';
const acText = q => { if (q.label) return q.label; const m = TV ? acMode(q) : q.on ? '' : 'off', now = q.set < q.now ? T.cooling : T.heating; return {off:T.acOff, heat:T.heating, cool:T.cooling, auto:`${T.auto} · ${now.toLowerCase()}`}[m] || now; };
const modeRow = (q, i) => `<div class="modes">${q.modes.map(m => `<button data-m="${i},${m}" aria-pressed="${q.on ? q.mode == m : q.on === false && m == 'off'}"${q.on == null ? ' disabled' : ''}>${T.mode[m] || m}</button>`).join('')}</div>`;
const acCard = a => { const i = S.ac.findIndex(q => q.name == a.name), q = S.ac[i], n = esc(q.name); if (q.fixed) return `<div class="card heat"><h2>${n}</h2>${kv([T.state, sending('ac'+i) ? T.sending : acText(q)])}${kv([T.temp, q.now == null ? T.noData : (+q.now).toLocaleString(H.lang)+'°'])}${modeRow(q, i)}</div>`; return `<div class="card"${TV ? ` data-mode="${acMode(q)}"` : ''}>${TV ? icon(MODE[acMode(q)]) : ''}<h2>${n}</h2><small>${T.nowAt} ${q.now == null ? T.noData : (+q.now).toLocaleString(H.lang)+'°'}${q.modes ? ` · ${sending('ac'+i) ? T.sending : acText(q)}` : ''}</small><div class="ac"><button data-t="${i},-1" aria-label="${T.lower} ${n}">−</button><strong>${q.set == null ? '–' : q.set+'°'}</strong><button data-t="${i},1" aria-label="${T.raise} ${n}">+</button></div>${q.modes ? modeRow(q, i) : `<button class="lamp ${q.on ? 'on' : ''}" data-ac="${i}" aria-pressed="${!!q.on}"><span>${acText(q)}</span><span class="sw"></span></button>`}</div>`; };
const bars = b => { const items = b.items.map(([n, v]) => [n, typeof v == 'function' ? v(S) : v]), top = Math.max(...items.map(q => q[1] ?? 0)) || 1; return `<div class="card"><h2>${esc(b.title)}</h2>${items.map(([n, v]) => `<div class="br"><span>${esc(n)}</span><b>${v == null ? T.noData : `${v.toLocaleString(H.lang || 'en')} ${esc(b.unit || '')}`}</b><div class="bar"><i style="width:${(v ?? 0)/top*100}%;background:${b.color || 'var(--blue)'}"></i></div></div>`).join('')}</div>`; };
const columns = b => { const top = Math.max(...b.items.map(q => q[1])); return `<div class="card"><h2>${esc(b.title)}</h2><div class="cols">${b.items.map(([n, v]) => `<div><small>${v.toLocaleString(H.lang || 'en')}</small><i style="height:calc(${v/top}*var(--col,130px));background:${b.color || 'var(--blue)'}"></i><small>${esc(n)}</small></div>`).join('')}</div></div>`; };
const group = g => `<div class="card group">${g.image ? `<img src="${esc(g.image)}" alt="">` : ''}<div><h2>${esc(g.title)}</h2>${g.big ? `<div class="big">${esc(val(g.big))}</div>` : ''}${g.level ? `<div class="bar"><i style="width:${val(g.level) ?? 0}%"></i></div>` : ''}${g.note ? `<small class="${val(g.warn) ? 'w' : ''}">${esc(val(g.note))}</small>` : ''}${(g.rows || []).map(kv).join('')}</div></div>`;
const camera = c => { const m = c.motion && window.HA?.st(c.motion); return `<div class="card cam"><span data-cam="${esc(c.entity)}"></span><b>${esc(c.name)}</b><small class="${m == 'on' ? 'w' : ''}">${m == 'on' ? T.motion : m == 'off' ? T.still : ''}</small></div>`; };
const customPage = p => head(p.title, val(p.sub)) + `${LIVE && (p.ac || p.garage) ? `<div class="acts">${p.garage ? garageBtn() : ''}${p.ac ? act('acs', 'temp', T.acsOff, acsOn(), !acsOn()) : ''}</div>` : ''}<div class="page">${p.bars && p.barsFirst ? bars(p.bars) : ''}${p.cards ? `<div class="row">${p.cards.map(card).join('')}</div>` : ''}${p.ac ? `<div class="row">${p.ac.filter(a => !a.fixed).map(acCard).join('')}</div>${p.ac.filter(a => a.fixed).map(acCard).join('')}` : ''}${p.columns ? columns(p.columns) : ''}${p.bars && !p.barsFirst ? bars(p.bars) : ''}${p.rows ? `<div class="card${p.cameras ? ' rows' : ''}">${p.rowsTitle ? `<h2>${esc(p.rowsTitle)}</h2>` : ''}${p.rows.map(kv).join('')}</div>` : ''}${p.groups ? p.groups.map(group).join('') : ''}${p.cameras ? `<div class="row">${p.cameras.map(camera).join('')}</div>` : ''}</div>`;
function tick() { const n = when(), set = (s, t) => document.querySelectorAll(s).forEach(e => e.textContent = t), l = H.lang || 'en'; set('.t', n.toLocaleTimeString(l, {hour:'2-digit', minute:'2-digit'})); set('.dd,#d', n.toLocaleDateString(l, {weekday:'long', day:'numeric', month:'long'})); set('#wt', S.weatherText ?? T[S.weather]); }
// Real data arrives all the time: only touch what changed, and only draw the house again when it looks different.
const html = {}; let drawnAs = ''; const put = (id, h) => { if (LIVE && html[id] == h) return false; document.getElementById(id).innerHTML = html[id] = h; return true; };
function draw() { const list = pages(), p = list.find(q => q.id == S.page) || list[0]; document.title = H.name; document.getElementById('hn').textContent = H.name; document.getElementById('ot').textContent = val(H.outdoor);
 put('nav', list.map(q => `<button data-p="${q.id}" ${q.id == p.id ? 'aria-current="page"' : ''}>${icon(q.icon)}<span><b>${esc(q.title)}</b><small>${esc(q.sub)}</small></span></button>`).join(''));
 if (H.people) { document.getElementById('ppl').hidden = false; put('ppl', H.people.map(q => `<span class="av${val(q.home) ? ' in' : ''}">${esc(q.name[0])}</span>`).join('')+`<small>${H.people.map(q => `${esc(q.name)}: ${esc(val(q.where))}`).join('<br>')}</small>`); }
 const fresh = put('m', (p.id == 'home' ? homePage() : p.id == 'rooms' ? roomsPage() : customPage(p.page)) + `<p class="note">${esc(H.note ?? (LIVE ? '' : T.note))}</p>`); tick(); const sc = document.getElementById('scene'); if (sc && fresh) sc.prepend(cv);
 const k = JSON.stringify([S.page, S.view, S.floor, S.lights, S.blinds, S.cleaning, S.garage, S.extra, S.weather]); if (!LIVE || k != drawnAs) { drawnAs = k; paint(); } }
const setBlinds = v => { for (const r in S.blinds) S.blinds[r] = v; };
const hit = e => { const b = e.target.closest('[data-now],[data-w],[data-p],[data-v],[data-a],[data-room],[data-t],[data-ac],[data-m],[data-b]'); if (!b || b.disabled || (TV && !b.matches('button'))) return; const d = b.dataset; if (d.now) S.hour = null; else if (d.w) S.weather = d.w; else if (d.p) { S.page = d.p; scrollTo(0, 0); } else if (d.v) { S.view = d.v == 'bld' ? 'bld' : 'apt'; if (d.v != 'bld') S.floor = +d.v.slice(1); } else if (LIVE) return HOME3D.send(d); else if (d.b) { const [r, v] = d.b.split(','); if (v != 'stop') S.blinds[r] = +v; } else if (d.m) { const [i, m] = d.m.split(','); Object.assign(S.ac[i], m == 'off' ? {on:false} : {on:true, mode:m}); } else if (d.t) { const [i, k] = d.t.split(',').map(Number); S.ac[i].set = Math.max(16, Math.min(30, S.ac[i].set+k)); } else if (d.ac) S.ac[d.ac].on = !S.ac[d.ac].on; else if (d.room) S.lights[d.room] = !S.lights[d.room]; else if (d.a == 'garage') S.garage = !S.garage; else if (d.a == 'blinds') setBlinds(blindAvg() ? 0 : 100); else if (d.a == 'clean') S.cleaning = !S.cleaning; else for (const r of lit) S.lights[r] = false; draw(); };
addEventListener('click', hit); addEventListener('keydown', e => { if ((e.key == 'Enter' || e.key == ' ') && e.target.matches('g[data-room]')) { e.preventDefault(); hit(e); } });
addEventListener('input', e => { if (e.target.id == 'hr') { S.hour = +e.target.value; document.querySelector('[data-now]').disabled = false; } else if (e.target.id == 'bl') { setBlinds(+e.target.value); document.getElementById('blv').textContent = e.target.value+'%'; } else return; tick(); paint(); }); addEventListener('change', e => { if (e.target.id == 'bl') draw(); });
let was = mobile(); addEventListener('resize', () => { if (mobile() != was) { was = mobile(); draw(); } }); setInterval(() => { tick(); if (S.hour == null && new Date().getMinutes()%5 == 0) paint(); }, 60000);
// Hook for real data: HOME3D.set({lights:{living:true}, blinds:{living:40}, weather:'rain'})
window.HOME3D = {state:S, tv:TV, text:T, icon, set(p) { for (const k in p) S[k] = k != 'sending' && p[k] && typeof p[k] == 'object' && !Array.isArray(p[k]) ? {...S[k], ...p[k]} : p[k]; draw(); }};
const startGL = () => { try { initGL(); } catch (e) { console.error(e); E = null; } };
// The browser may drop the graphics chip, for example when a TV sleeps: hide the empty picture and draw it again when the chip is back.
cv.addEventListener('webglcontextlost', e => { e.preventDefault(); E = null; job.key = ''; cv.style.visibility = 'hidden'; });
cv.addEventListener('webglcontextrestored', () => { startGL(); cv.style.visibility = ''; paint(); });
startGL(); draw(); new ResizeObserver(() => { if (E && cv.clientWidth && Math.abs(cv.clientWidth*Math.min(devicePixelRatio || 1, 2)-E.w) > 2 && E.w < DRAW.width) paint(); }).observe(cv);
})();
