/* 무대에서 바로 고치기: 편집 창의 큰 미리보기에서 글자를 누르면 고르고, 한 번 더 누르면 그 자리에서 고치고, 끌면 옮긴다.
   위치는 s.pos = { 이름: [x, y] }. STE.mount(미리보기, 도구줄, 장표, { panel: 왼쪽 칸 다시 그리기, redraw: 미리보기 다시 그리기 }) */
(() => {
  const css = `
.ste{touch-action:none;user-select:none;-webkit-user-select:none}.ste [data-e],.ste [data-mv]{cursor:pointer}
.ste [contenteditable]{cursor:text;user-select:text;-webkit-user-select:text;outline:0;min-width:40px;caret-color:var(--kn-ac)}
.ste-o{position:absolute;z-index:9;pointer-events:none;border:2px solid #2f8cff;border-radius:3px;box-shadow:0 0 0 1px rgba(255,255,255,.55)}.ste-o.hov{border-style:dashed;border-width:1px;opacity:.75}.ste-o.fix{border-style:dashed}.ste-o.ed{border-color:#ffb020}
.ste-g{position:absolute;z-index:8;pointer-events:none;background:#ff3d8b}
.stbar{display:flex;gap:6px;align-items:center;flex-wrap:wrap;min-height:32px;font-size:12.5px;color:var(--sub)}.stbar span{flex:1;min-width:180px;line-height:1.4}`;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));
  let A = null;   // 지금 열린 편집기
  const real = L => L.map((l, i) => l.trim() ? i : -1).filter(i => i >= 0);   // 빈 줄을 뺀 줄 번호 → 진짜 줄 번호
  const round = p => p.map(v => Math.round(v * 10) / 10);

  function mount(box, bar, s, api) {
    close(); box.classList.add('ste'); bar.hidden = false;
    let sel = null, ed = null, drag = null, was = s.body || '', playing = false, tm = null, hov = null;
    const $k = (a, k) => k == null ? null : box.querySelector(`[data-${a}="${k}"]`);
    const stage = () => box.querySelector('.kn-stage'), scale = () => stage().getBoundingClientRect().width / 1920;
    // 글자가 실제로 차지하는 네모 (화면 좌표)
    const rect = el => { if (!el) return null; if (el.matches('.met .lb')) { const L = [...el.children].map(x => rect(x)), l = Math.min(...L.map(q => q.left)), t = Math.min(...L.map(q => q.top)), r = Math.max(...L.map(q => q.right)), b = Math.max(...L.map(q => q.bottom)); return { left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }; }
      if (el.dataset.mv != null && el.dataset.e == null) return el.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return b.width || b.height ? b : el.getBoundingClientRect(); };
    const over = (cls, r) => { const o = box.appendChild(document.createElement('div')), b = box.getBoundingClientRect(); o.className = cls; o.style.cssText = `left:${r.left - b.left}px;top:${r.top - b.top}px;width:${r.width}px;height:${r.height}px`; return o; };
    const wipe = c => box.querySelectorAll(c).forEach(x => x.remove());
    const pad = (r, n) => ({ left: r.left - n, top: r.top - n, width: r.width + 2 * n, height: r.height + 2 * n });
    const node = () => sel && ($k('mv', sel) || $k('e', sel));
    function mark() {
      wipe('.ste-o'); const el = ed ? ed.el : node(); if (!el) { if (!ed) sel = null; } else over('ste-o' + (ed ? ' ed' : el.dataset.mv == null ? ' fix' : ''), pad(rect(el), 4));
      const fixd = el && !ed && el.dataset.mv == null, moved = s.pos && Object.keys(s.pos).length;
      bar.innerHTML = `<span>${ed ? '고치는 중 · 다 되면 Esc나 바깥을 누르세요' : fixd ? '한 번 더 누르면 고칩니다 · 그림에 붙은 글자라 옮길 수는 없습니다' : el ? '한 번 더 누르면 고칩니다 · 끌거나 방향키로 옮깁니다' : '글자를 누르면 고치거나 옮길 수 있습니다'}</span>`
        + (ed && !ed.el.dataset.plain ? '<button class="btn sm" data-a="em">강조</button>' : '') + (!ed && el && s.pos && s.pos[sel] ? '<button class="btn sm" data-a="home">제자리로</button>' : '') + (!ed && moved ? '<button class="btn sm" data-a="all">모두 제자리로</button>' : '');
    }
    // 누른 곳에 글자가 겹쳐 있으면 가장 작은 것
    const hit = (e, a, root = box) => [...root.querySelectorAll(`[data-${a}]`)].map(x => [x, pad(rect(x), 6)]).filter(([x, r]) => e.clientX >= r.left && e.clientX <= r.left + r.width && e.clientY >= r.top && e.clientY <= r.top + r.height && (x.textContent.trim() || a === 'mv')).sort((x, y) => x[1].width * x[1].height - y[1].width * y[1].height).map(x => x[0])[0];
    const unit = e => { const t = hit(e, 'e'), g = t && t.closest('[data-mv]'); return g || t || hit(e, 'mv'); };
    const keyOf = el => el.dataset.mv != null ? el.dataset.mv : el.dataset.e;

    // ---------- 고치기 ----------
    const at = k => { const [n, c] = k.split('.').map(Number), P = SE.parse(s.body), i = real(P.lines)[n]; return { n, c, P, i }; };
    const read = k => { if (k === 'T') return s.title || ''; const { c, P, i } = at(k), l = P.lines[i] || ''; return c >= 0 ? (l.split('|')[c] || '').trim() : l.trim(); };
    function write(k, v) {
      if (k === 'T') { s.title = v.slice(0, 200); return; }
      const { n, c, P, i } = at(k); if (i == null) return; v = v.replace(/\n/g, ' ');
      if (c >= 0) { const r = P.lines[i].split('|').map(x => x.trim()); while (r.length <= c) r.push(''); r[c] = v.replace(/\|/g, '/').trim(); P.lines[i] = r.join(' | ').replace(/( \| )+$/, '').replace(/( \|)+$/, ''); }
      else P.lines[i] = n === 0 && !P.mode ? v.replace(/^\s*@/, '＠') : v;
      s.body = SE.build(P.mode, P.lines, P.center);
    }
    const text = el => { let o = ''; const go = n => n.childNodes.forEach(x => { if (x.nodeType === 3) o += x.nodeValue; else if (x.nodeName === 'BR') o += '\n'; else if (x.nodeName === 'EM') { const a = o.length; go(x); const t = o.slice(a); o = o.slice(0, a) + (t.trim() ? '*' + t.replace(/\*/g, '') + '*' : t); } else { if (/^(DIV|P)$/.test(x.nodeName) && o && !o.endsWith('\n')) o += '\n'; go(x); } }); go(el); return o.replace(/\u00a0/g, ' ').replace(/\*\*/g, '').replace(/\n$/, ''); };
    function edit(el, all) {
      done(); if (!el) return; const k = el.dataset.e, raw = read(k), pl = el.dataset.plain; sel = keyOf(el.closest('[data-mv]') || el);
      if (pl) el.textContent = pl === 'star' ? raw.replace(/\*/g, '') : raw; else el.innerHTML = KN.em(raw);
      ed = { el, k, star: pl === 'star' && /^\*.*\*$/.test(raw), body: s.body || '', raw }; el.contentEditable = 'plaintext-only'; if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true';
      el.spellcheck = false; el.focus({ preventScroll: true }); const g = getSelection(), r = document.createRange(); r.selectNodeContents(el); if (!all) r.collapse(false); g.removeAllRanges(); g.addRange(r);
      el.oninput = () => { const v = el.dataset.plain ? el.textContent : text(el); write(k, ed.star && v.trim() ? `*${v.trim()}*` : v); mark(); clearTimeout(tm); tm = setTimeout(api.panel, 300); };
      mark();
    }
    function done() {
      if (!ed) return; const E = ed; ed = null; E.el.oninput = null; E.el.removeAttribute('contenteditable'); getSelection().removeAllRanges(); clearTimeout(tm);
      if (E.k !== 'T' && !E.k.includes('.') && !read(E.k)) sel = null;
      fix(); api.panel(); api.redraw();
    }
    // 줄이 늘거나 줄면 옮긴 위치도 그 줄을 따라간다. 장면을 바꾸면 위치는 처음으로
    function fix() {
      const b = s.body || ''; if (b === was) return; const o = SE.parse(was), n = SE.parse(b); if (ed) return; was = b; if (!s.pos) return;
      if (o.mode !== n.mode) { delete s.pos; return; }
      const O = o.lines.filter(l => l.trim()), N = n.lines.filter(l => l.trim()); if (O.length === N.length) return;
      let p = 0, q = 0; while (p < O.length && p < N.length && O[p] === N[p]) p++; while (q < O.length - p && q < N.length - p && O[O.length - 1 - q] === N[N.length - 1 - q]) q++;
      const r = {}; for (const k in s.pos) { if (k === 'T') { r[k] = s.pos[k]; continue; } const i = +k, j = i < p ? i : i >= O.length - q ? i + N.length - O.length : i < N.length - q ? i : -1; if (j >= 0) r[j] = s.pos[k]; }
      if (Object.keys(r).length) s.pos = r; else delete s.pos;
    }
    // 고른 글자 강조하기·풀기
    function emph() {
      const g = getSelection(); if (!ed || !g.rangeCount) return; const r = g.getRangeAt(0), up = n => (n.nodeType === 3 ? n.parentNode : n).closest('em'), m = up(r.startContainer) || up(r.endContainer);
      if (m && ed.el.contains(m)) { while (m.firstChild) m.before(m.firstChild); m.remove(); ed.el.normalize(); }
      else { if (r.collapsed) return LP.toast('강조할 글자를 먼저 드래그해서 고르세요', 1); const x = document.createElement('em'); x.textContent = r.toString(); r.deleteContents(); r.insertNode(x); g.selectAllChildren(x); }
      ed.el.oninput();
    }

    // ---------- 옮기기 ----------
    const put = (k, p) => { p = round(p); const el = $k('mv', k); if (p[0] || p[1]) s.pos = { ...s.pos, [k]: p }; else if (s.pos) { delete s.pos[k]; if (!Object.keys(s.pos).length) delete s.pos; } el.style.setProperty('--px', p[0] + 'px'); el.style.setProperty('--py', p[1] + 'px'); };
    const cur = k => (s.pos && s.pos[k]) || [0, 0];
    // 화면 밖으로 못 나가게. r: 지금 네모, d: 더 옮길 거리(무대 기준)
    const clamp = (r, d) => { const b = stage().getBoundingClientRect(), k = scale(), L = (r.left - b.left) / k, T = (r.top - b.top) / k, W = r.width / k, H = r.height / k, c = (v, z, w, S) => w > S ? v : Math.max(-z, Math.min(S - w - z, v)); return [c(d[0], L, W, 1920), c(d[1], T, H, 1080)]; };
    function snap(r, d, others) {
      const b = stage().getBoundingClientRect(), k = scale(), t = 7 / k, box3 = q => { const l = (q.left - b.left) / k, u = (q.top - b.top) / k, w = q.width / k, h = q.height / k; return [[l, l + w / 2, l + w], [u, u + h / 2, u + h]]; };
      const me = box3(r), O = others.map(box3), G = [];
      [0, 1].forEach(x => { let best = null; const T = [[x ? 540 : 960, 1]]; O.forEach(o => o[x].forEach((v, j) => T.push([v, j]))); T.forEach(([v, j], n) => { const f = v - (me[x][j] + d[x]); if (Math.abs(f) < t && (!best || Math.abs(f) < Math.abs(best[0]) - .01)) best = [f, v]; }); if (best) { d[x] += best[0]; G.push([x, best[1]]); } });
      return G;
    }
    function guide(G) { wipe('.ste-g'); const b = box.getBoundingClientRect(), z = stage().getBoundingClientRect(), k = scale(); G.forEach(([x, v]) => { const g = box.appendChild(document.createElement('div')); g.className = 'ste-g'; g.style.cssText = x ? `left:0;right:0;height:1px;top:${z.top - b.top + v * k}px` : `top:0;bottom:0;width:1px;left:${z.left - b.left + v * k}px`; }); }
    box.onpointerdown = e => {
      if (e.button || !stage() || e.target.closest('a,iframe')) return; if (ed && ed.el.contains(e.target)) return;
      if (ed) done(); if (playing) api.redraw();
      e.preventDefault(); document.activeElement && document.activeElement.blur(); wipe('.ste-o.hov'); const u = unit(e); if (!u) { sel = null; return mark(); }
      const k = keyOf(u), again = k === sel; sel = k; mark();
      drag = { k, again, x: e.clientX, y: e.clientY, on: false, can: u.dataset.mv != null, r: rect(u), p: cur(k).slice(), o: [...box.querySelectorAll('[data-mv]')].filter(x => x !== u && x.textContent.trim()).map(rect) }; try { box.setPointerCapture(e.pointerId); } catch (x) {}
    };
    box.onpointermove = e => {
      if (!drag) { if (ed || playing || e.pointerType === 'touch' || !stage()) return; const u = unit(e); if (u !== hov) { hov = u; wipe('.ste-o.hov'); if (u && keyOf(u) !== sel) over('ste-o hov', pad(rect(u), 3)); } return; }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.on) { if (Math.hypot(dx, dy) < 4 || !drag.can) return; drag.on = true; }
      const k = scale(), d = [dx / k, dy / k], G = []; if (e.shiftKey) d[Math.abs(dx) > Math.abs(dy) ? 1 : 0] = 0;   // Shift: 가로·세로로만
      if (!e.altKey) G.push(...snap(drag.r, d, drag.o)); const c = clamp(drag.r, d); put(drag.k, [drag.p[0] + c[0], drag.p[1] + c[1]]); mark(); guide(G.filter(([x]) => Math.abs(c[x] - d[x]) < .5));
    };
    box.onpointerup = e => { const D = drag; drag = null; wipe('.ste-g'); if (!D) return; if (D.on) return mark(); if (D.again) { const g = $k('mv', D.k); edit(g && g.dataset.e == null ? hit(e, 'e', g) || g.querySelector('[data-e]') : g || $k('e', D.k)); } };
    box.onpointercancel = () => { if (drag && drag.on) put(drag.k, drag.p); drag = null; wipe('.ste-g'); mark(); };
    box.onpointerleave = () => { hov = null; wipe('.ste-o.hov'); };
    bar.onmousedown = e => { if (e.target.dataset.a) e.preventDefault(); };
    bar.onclick = e => { const a = e.target.dataset.a; if (a === 'em') emph(); if (a === 'home') { put(sel, [0, 0]); mark(); } if (a === 'all') { delete s.pos; api.redraw(); } };
    // 편집 창의 단축키보다 먼저 본다. 처리했으면 true
    function key(e) {
      if (ed) {
        if (!ed.el.contains(e.target)) return false; if (e.isComposing || e.keyCode === 229) return e.key === 'Escape';
        if (e.key === 'Escape') { e.preventDefault(); done(); return true; }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); if (!ed.el.dataset.plain) emph(); return true; }
        if (e.key !== 'Enter' || ed.k === 'T') return false; e.preventDefault();
        const k = ed.k, P = SE.parse(s.body), i = real(P.lines)[+k];   // 설명 줄에서 Enter: 아래에 새 줄
        if (k.includes('.') || SE.M[P.mode].cols || (P.mode === 'cover' || P.mode === 'part') && k === '0' || !read(k)) { done(); return true; }
        done(); const Q = SE.parse(s.body); Q.lines.splice(i + 1, 0, '새 줄'); s.body = SE.build(Q.mode, Q.lines, Q.center); fix(); api.panel(); api.redraw(); edit($k('e', String(+k + 1)), 1); return true;
      }
      if (!sel || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return false;
      if (e.key === 'Escape') { e.preventDefault(); sel = null; mark(); return true; }
      if (e.key === 'Enter' && !e.target.closest('button')) { e.preventDefault(); const g = $k('mv', sel); edit(g && g.dataset.e == null ? g.querySelector('[data-e]') : g || $k('e', sel)); return true; }
      const v = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!v || !$k('mv', sel)) return false;
      e.preventDefault(); const n = e.shiftKey ? 30 : 5, c = clamp(rect(node()), [v[0] * n, v[1] * n]), p = cur(sel); put(sel, [p[0] + c[0], p[1] + c[1]]); mark(); return true;
    }
    A = { key, done, fix, drawn(p) { playing = p; hov = null; if (ed && !ed.el.isConnected) { clearTimeout(tm); ed = null; fix(); } if (p) { sel = null; wipe('.ste-o'); } mark(); },
      close() { clearTimeout(tm); box.classList.remove('ste'); bar.hidden = true; bar.innerHTML = ''; ['down', 'move', 'up', 'cancel', 'leave'].forEach(x => box['onpointer' + x] = null); } };
    return A;
  }
  function close() { if (A) { const a = A; A = null; a.close(); } }
  window.STE = { mount, close, key: e => !!A && A.key(e), done: () => A && A.done() };
})();
