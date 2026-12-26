/* みんなで運転（2〜8 人）。部屋を作った人が運転士。ほかの人は車掌か乗客。通信はタワーを通す */
export const net = { on: false, me: '', room: null, host: false, h: {}, ok: window.parent !== window };
const post = m => { try { window.parent.postMessage(Object.assign({ type: 'eu_net' }, m), location.origin); } catch (e) {} };
net.send = post; net.lobby = v => post({ op: 'lobby', on: v }); net.make = pub => post({ op: 'make', pub }); net.join = code => post({ op: 'join', code }); net.pick = c => post({ op: 'pick', c }); net.start = () => post({ op: 'start' }); net.leave = () => { post({ op: 'leave' }); net.room = null; net.on = false; net.host = false; };
net.st = d => post({ op: 'st', d: JSON.stringify(d) }); net.cmd = d => post({ op: 'cmd', d: JSON.stringify(d) }); net.ev = d => post({ op: 'ev', d: JSON.stringify(d) }); net.gap = () => post({ op: 'gap' });
export const SEATS = ['paa', 'pab', 'pac', 'pad', 'pae', 'paf', 'pag'];
net.role = () => { const r = net.room; if (!r) return ''; if (r.host === net.me) return 'drv'; const m = r.mem.find(q => q.n === net.me); return m && m.c === 'con' ? 'con' : 'pas'; };
net.crew = () => !!(net.room && net.room.mem.some(m => m.c === 'con' && m.on && m.n !== net.room.host));
addEventListener('message', e => {
  if (e.source !== window.parent || !e.data || e.data.type !== 'eu_net' || !e.data.m) return; const m = e.data.m, t = String(m.type).slice(3), H = net.h;
  if (t === 'me') { net.me = m.n; H.me && H.me(); } else if (t === 'lobby') H.lobby && H.lobby(m.rooms || []); else if (t === 'room') { const f = !net.room; net.room = m.room; if (m.room.you) net.me = m.room.you; net.host = m.room.host === net.me; if (m.room.started) net.on = true; H.room && H.room(m.room, f); }
  else if (t === 'start') { net.room = m.room; if (m.room.you) net.me = m.room.you; net.host = m.room.host === net.me; net.on = true; H.start && H.start(); } else if (t === 'st') { try { H.st && H.st(JSON.parse(m.d)); } catch (x) {} } else if (t === 'ev') { try { H.ev && H.ev(JSON.parse(m.d)); } catch (x) {} } else if (t === 'cmd') { try { H.cmd && H.cmd(m.from, m.n, JSON.parse(m.d)); } catch (x) {} }
  else if (t === 'host') { net.host = true; H.host && H.host(); } else if (t === 'need') H.need && H.need(); else if (t === 'err') H.err && H.err(m.why); else if (t === 'left' || t === 'back') H.mem && H.mem(t, m.n); else if (t === 'chat') H.chat && H.chat(m.n, m.s);
});
net.hello = () => { const r = net.room; post(r && net.on ? { op: 'hello', code: r.code, you: net.me, re: { host: r.host, mem: r.mem } } : { op: 'hello' }); };
setInterval(() => { if (net.on) net.hello(); }, 4000);
