// 휴대폰 리모컨 통로: 비밀 열쇠를 이름으로 쓰는 실시간 방송. 서버에 저장되는 것은 없다
window.RC = (() => {
  const newKey = () => [...crypto.getRandomValues(new Uint8Array(18))].map(x => x.toString(16).padStart(2, '0')).join('');
  const okKey = k => /^[0-9a-f]{36}$/.test(k || '');
  // on(메시지), state(연결됨 여부). 끊기면 알아서 다시 잇는다
  function open(key, on, state = () => {}) {
    const topic = 'realtime:live-rc-' + key, url = LP.cfg.url.replace(/^http/, 'ws').replace(/rest\/v1.*$/, 'realtime/v1/websocket') + '?vsn=1.0.0&apikey=' + LP.cfg.key;
    let ws = null, ref = 0, dead = false, up = false, wait = 500, hb = null, asked = 0, re = null;
    const raw = (t, event, payload) => { if (!ws || ws.readyState !== 1) return false; ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref) })); return true; };
    // 가려진 창은 브라우저가 시계를 1분에 한 번만 돌리므로, 메시지를 받을 때도 생존 신호를 챙긴다
    let last = 0; const pulse = () => { if (Date.now() - last < 14000) return; last = Date.now(); if (raw('phoenix', 'heartbeat', {})) asked++; };
    const set = v => { if (up !== v) { up = v; state(v); } };
    function link() {
      if (dead) return; clearTimeout(re); const w = ws = new WebSocket(url); asked = 0; last = Date.now();
      w.onopen = () => raw(topic, 'phx_join', { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, private: false } });
      w.onmessage = e => { if (w !== ws) return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } asked = 0; pulse();
        if (m.topic !== topic) return;
        if (m.event === 'phx_reply' && !up) { if (m.payload.status === 'ok') { wait = 500; set(true); } else w.close(); }
        else if (m.event === 'broadcast') on(m.payload.payload || {});
        else if (m.event === 'phx_error' || m.event === 'phx_close') w.close(); };
      w.onclose = () => { if (w !== ws) return; ws = null; set(false); if (!dead) { re = setTimeout(link, wait); wait = Math.min(wait * 2, 8000); } };
    }
    const kick = () => { if (dead) return; const w = ws; ws = null; w && w.close(); set(false); wait = 500; link(); };
    hb = setInterval(() => { if (asked > 1) return kick(); pulse(); }, 15000);
    link();
    return { send: p => up && raw(topic, 'broadcast', { type: 'broadcast', event: 'm', payload: p }), kick, get up() { return up; }, close() { dead = true; clearInterval(hb); clearTimeout(re); const w = ws; ws = null; w && w.close(); } };
  }
  return { newKey, okKey, open };
})();
