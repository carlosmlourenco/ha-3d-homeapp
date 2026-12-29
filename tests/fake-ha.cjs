// A pretend Home Assistant: serves the live panel, answers its websocket and writes down every command. Nothing real is contacted.
const fs = require('fs'), path = require('path'), {execFileSync} = require('child_process');
const URL0 = 'http://ha.test:8123', TYPE = {html:'text/html', js:'text/javascript', json:'application/json'};
module.exports = async (page, {folder, house, states, obey = true, token = true}) => {
 const ha = {calls:[], states:JSON.parse(JSON.stringify(states)), obey, sockets:[], url:URL0+'/local/panel/index.html', logins:0};
 const pack = ids => Object.fromEntries(ids.filter(i => ha.states[i]).map(i => [i, {s:ha.states[i].s, a:ha.states[i].a || {}}]));
 ha.set = (i, s, a = {}) => { ha.states[i] = {s, a:{...ha.states[i]?.a, ...a}}; for (const k of ha.sockets) if (k.sub && k.ids.includes(i)) k.ws.send(JSON.stringify({id:k.sub, type:'event', event:{c:{[i]:{'+':{s, a:ha.states[i].a}}}}})); };
 ha.drop = () => { for (const k of ha.sockets.splice(0)) k.ws.close(); };
 const apply = c => { for (const i of [].concat(c.target.entity_id)) { const d = c.service_data, was = ha.states[i]?.s;
  if (c.service == 'turn_on' || c.service == 'turn_off') i == ha.gate?.button ? ha.set(ha.gate.sensor, ha.states[ha.gate.sensor].s == 'on' ? 'off' : 'on') : ha.set(i, c.service.slice(5));
  else if (c.service == 'set_temperature') ha.set(i, was, {temperature:d.temperature}); else if (c.service == 'set_hvac_mode') ha.set(i, d.hvac_mode);
  else if (c.service == 'set_cover_position') ha.set(i, d.position ? 'open' : 'closed', {current_position:d.position}); else if (c.service == 'stop_cover');
  else if (/_cover$/.test(c.service)) ha.set(i, c.service == 'open_cover' ? 'open' : 'closed', {current_position:c.service == 'open_cover' ? 100 : 0});
  else if (c.domain == 'vacuum') ha.set(i, c.service == 'start' ? 'cleaning' : 'returning'); } };
 await page.route('**/*', r => { const u = new URL(r.request().url()); if (u.origin != URL0) return r.abort();
  if (u.pathname.startsWith('/local/panel/')) { const f = path.join(folder, path.basename(u.pathname)); return fs.existsSync(f) ? r.fulfill({contentType:TYPE[f.split('.').pop()], body:fs.readFileSync(f)}) : r.fulfill({status:404}); }
  if (u.pathname == '/auth/authorize') { ha.logins++; ha.authorize = u; return r.fulfill({contentType:'text/html', body:'login'}); }
  if (u.pathname == '/auth/token') return r.fulfill({contentType:'application/json', body:JSON.stringify({access_token:'a', refresh_token:'r', expires_in:1800})});
  if (u.pathname.startsWith('/api/camera')) return r.fulfill({contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#30405a"/><text x="320" y="190" fill="#fff" font-size="30" text-anchor="middle">camera</text></svg>'});
  return r.fulfill({status:404}); });
 await page.routeWebSocket(/\/api\/websocket/, ws => { const k = {ws, ids:[]}; ha.sockets.push(k); ws.send('{"type":"auth_required"}');
  ws.onMessage(m => { const d = JSON.parse(m), ok = result => ws.send(JSON.stringify({id:d.id, type:'result', success:true, result:result ?? null}));
   if (d.type == 'auth') return ws.send('{"type":"auth_ok"}'); if (d.type == 'ping') return ws.send(JSON.stringify({id:d.id, type:'pong'}));
   if (d.type == 'frontend/get_system_data') return ok({value:house ? {code:house} : null});
   if (d.type == 'subscribe_entities') { ok(); k.sub = d.id; k.ids = d.entity_ids; return ws.send(JSON.stringify({id:d.id, type:'event', event:{a:pack(d.entity_ids)}})); }
   if (d.type == 'history/history_during_period') return ok({[d.entity_ids[0]]:[{s:'off', lu:Date.now()/1000-9}, {s:'on', lu:Date.now()/1000}]});
   if (d.type == 'call_service') { ha.calls.push(d); if (ha.refuse) return ws.send(JSON.stringify({id:d.id, type:'result', success:false, error:{message:'refused'}})); ok(); if (ha.obey) setTimeout(() => apply(d), 30); return; }
   ok(); }); });
 if (token) await page.addInitScript(() => { if (!localStorage.getItem('out')) localStorage.setItem('ha-painel', JSON.stringify({refresh:'r', access:'a', exp:Date.now()+1e9})); });
 return ha;
};
module.exports.build = folder => execFileSync('python3', [path.join(__dirname, '../skills/ha-3d-homeapp/scripts/build_live.py'), folder]);
