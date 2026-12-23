/* 그림판: 정해진 틀의 게시판(영웅의 여정·봄여름가을겨울·4MAT)을 그림 위에 모아 보여 주고, 참여자는 한 창에서 칸마다 적는다.
   틀은 구역 이름의 앞말로 알아본다 (예: '봄 · 새로 시작한 일' → 봄). LP·BL 다음에 불러온다 */
const PIC = (() => {
  const esc = LP.esc, Q = v => Math.round(v * 10) / 10;
  const T = {
    hero: { n: '영웅의 여정', d: '내 경험을 여섯 장면으로', title: '나의 영웅의 여정', intro: '내가 겪은 변화 하나를 떠올려, 장면마다 짧게 적어 주세요.',
      secs: ['일상 · 떠나기 전의 나', '부름 · 변화가 시작된 순간', '시련 · 가장 힘들었던 때', '조력자 · 나를 도와준 사람', '변화 · 새로 알게 된 것', '귀환 · 돌아와서 나누는 것'] },
    season: { n: '봄여름가을겨울', d: '내 삶의 사계절', title: '나의 봄 여름 가을 겨울', intro: '계절마다 떠오르는 일을 하나씩 적어 주세요.',
      secs: ['봄 · 새로 시작한 일', '여름 · 열정을 다 바친 일', '가을 · 수확을 거둔 일', '겨울 · 시련을 겪거나 아팠던 일'] },
    mat4: { n: '4MAT', d: 'Why · What · How · If', title: '4MAT으로 정리하기', intro: '네 가지 질문에 한 줄씩 답해 주세요.',
      secs: ['Why · 왜 필요한가', 'What · 무엇인가', 'How · 어떻게 하는가', 'If · 어디에 써 볼까'] },
  };
  const head = s => String(s).split('·')[0].trim().toLowerCase(), tail = s => String(s).split('·').slice(1).join('·').trim();
  const of = secs => Object.keys(T).find(k => (secs || []).length === T[k].secs.length && T[k].secs.every((s, i) => head(s) === head(secs[i]))) || '';

  // ---------- 그림 (1920×1080). z: 구역마다 { x, y, w, h } ----------
  const pine = (x, y, k, c) => `<g transform="translate(${Q(x)} ${Q(y)}) scale(${k})"><rect x="-6" y="-26" width="12" height="28" fill="#6b4a2f"/><path fill="${c}" d="M0 -150 L34 -88 H-34 Z M0 -118 L44 -54 H-44 Z M0 -84 L54 -18 H-54 Z"/></g>`;
  const pts = (f, a, b) => { const o = []; for (let x = a; x <= b; x += 12) o.push(`${x},${Q(f(x))}`); return o; };
  function hero() {
    const f = x => 552 + 42 * Math.cos(Math.PI * (x - 210) / 300), w = x => 31 + 4 * Math.sin(x / 37) + 3 * Math.sin(x / 13), band = g => pts(x => f(x) - w(x) - g, -20, 1940).concat(pts(x => f(x) + w(x + 50) + g, -20, 1940).reverse()).join(' ');
    let step = ''; for (let x = 10, k = 0; x < 1920; x += 38, k++) step += `<ellipse cx="${x}" cy="${Q(f(x) + (k % 2 ? 9 : -9))}" rx="9" ry="4.6"/>`;
    const at = [0, 1, 2, 3, 4, 5].map(k => [210 + 300 * k, k % 2 ? 510 : 594]);
    return { bg: '#0b1420', dark: 1, svg: `<path d="M0 620 L0 420 L170 250 L320 400 L500 200 L700 400 L880 270 L1060 420 L1290 190 L1480 380 L1640 260 L1920 440 V620 Z" fill="#1b2d40"/><path d="M500 200 L455 246 L488 262 L512 242 L545 250 Z M1290 190 L1243 238 L1278 254 L1303 234 L1338 240 Z" fill="#dfeaf2" opacity=".8"/>
<polygon points="${pts(x => f(x) - 62 - 9 * Math.sin(x / 90), -20, 1940).join(' ')} 1940,1080 -20,1080" fill="#1c3a2e"/><polygon points="${band(7)}" fill="#6f5436"/><polygon points="${band(0)}" fill="#b98f5f"/><g fill="#7a5a38" opacity=".7">${step}</g>
${at.map(([x, y], k) => (k % 2 ? '' : pine(x - 52, y - 52, .5, '#2f6b4a') + pine(x + 44, y - 50, .42, '#3a7d57')) + `<circle cx="${x}" cy="${y}" r="25" fill="#E8A33D" stroke="#fff" stroke-width="5"/><text x="${x}" y="${y + 10}" text-anchor="middle" font-size="27" font-weight="800" fill="#1b2a4a">${k + 1}</text>`).join('')}`,
      z: at.map((p, k) => k % 2 ? { x: 100 + 600 * (k - 1) / 2, y: 140, w: 580, h: 330 } : { x: 40 + 600 * k / 2, y: 646, w: 580, h: 414 }) };
  }
  const SE = [['#fdeaf0', '#b23a66', '#f5a9c2', '#8fc79a'], ['#ddf2df', '#1f7a43', '#3fa35f', '#6fbf7c'], ['#fdebd0', '#b3541e', '#e58a3a', '#d9a860'], ['#e3edf7', '#2f5d8c', '#ffffff', '#f7fbff']];
  function season() {
    const tree = (k, x) => { const [, , c] = SE[k], y = 985;
      const trunk = `<path d="M${x - 13} ${y} C${x - 8} ${y - 60} ${x - 10} ${y - 90} ${x - 6} ${y - 130} L${x - 50} ${y - 175} M${x} ${y - 100} L${x + 48} ${y - 165} M${x} ${y} V${y - 180}" stroke="#7a5238" stroke-width="15" stroke-linecap="round" fill="none"/>`;
      const puff = [[-62, -178, 44], [58, -170, 46], [0, -205, 58], [-24, -160, 40], [30, -158, 40]].map(([a, b, r]) => `<circle cx="${x + a}" cy="${y + b}" r="${r}" fill="${c}"/>`).join('');
      const spot = (n, r, col, o = 1) => Array.from({ length: n }, (_, j) => `<circle cx="${Q(x - 205 + (j * 97 + k * 31) % 410)}" cy="${Q(y - 190 + (j * 61) % 185)}" r="${r}" fill="${col}" opacity="${o}"/>`).join('');
      return k === 0 ? trunk + puff + spot(16, 5, '#f08fb0', .8) : k === 1 ? `<circle cx="${x + 165}" cy="${y - 185}" r="36" fill="#ffc83d"/>` + trunk + puff
        : k === 2 ? trunk + puff + spot(14, 7, '#d8662a', .8) + [[-40, -185], [28, -200], [55, -160], [-8, -165]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="10" fill="#c0392b"/>`).join('')
          : trunk + `<path d="M${x - 6} ${y - 130} L${x - 50} ${y - 175} M${x} ${y - 100} L${x + 48} ${y - 165} M${x} ${y - 150} V${y - 182}" stroke="#fff" stroke-width="7" stroke-linecap="round" transform="translate(0 -7)"/>` + spot(26, 5.5, '#fff'); };
    return { bg: '#1b2a4a', dark: 1, light: 1, svg: SE.map(([bg, , , gr], k) => `<rect x="${k * 480}" y="124" width="480" height="956" fill="${bg}"/><path d="M${k * 480} 1080 V${k % 2 ? 960 : 985} Q${k * 480 + 240} ${k % 2 ? 1015 : 945} ${k * 480 + 480} ${k % 2 ? 985 : 960} V1080 Z" fill="${gr}"/>${tree(k, k * 480 + 240)}`).join(''),
      z: SE.map(([, c], k) => ({ x: k * 480 + 22, y: 148, w: 436, h: 570, c })) };
  }
  // 4MAT은 오른쪽 위 Why에서 시작해 시계 방향으로 돈다
  function mat4() {
    const C = ['#d9604a', '#d99a2b', '#3c9a76', '#4a80c4'], P = [[970, 136], [970, 608], [40, 608], [40, 136]], cx = 960, cy = 598;
    const arc = (k, r1, r2) => { const a = (k * 90 - 90 + 3) * Math.PI / 180, b = (k * 90 - 3) * Math.PI / 180, p = (t, r) => `${Q(cx + r * Math.cos(t))} ${Q(cy + r * Math.sin(t))}`; return `M${p(a, r2)} A${r2} ${r2} 0 0 1 ${p(b, r2)} L${p(b, r1)} A${r1} ${r1} 0 0 0 ${p(a, r1)} Z`; };
    return { bg: '#101a30', dark: 1, svg: P.map(([x, y], k) => `<rect x="${x}" y="${y}" width="910" height="452" rx="26" fill="${C[k]}" opacity=".2"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="186" fill="#101a30"/>` + C.map((c, k) => { const a = (k * 90 - 45) * Math.PI / 180; return `<path d="${arc(k, 62, 172)}" fill="${c}"/><text x="${Q(cx + 118 * Math.cos(a))}" y="${Q(cy + 118 * Math.sin(a) + 12)}" text-anchor="middle" font-size="35" font-weight="800" fill="#fff">${['Why', 'What', 'How', 'If'][k]}</text>`; }).join('') + `<path d="M${cx - 24} ${cy - 14} A28 28 0 1 1 ${cx - 14} ${cy + 24}" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M${cx - 30} ${cy + 26} L${cx - 8} ${cy + 12} L${cx - 6} ${cy + 36} Z" fill="#fff"/>`,
      z: P.map(([x, y], k) => ({ x: x + (x > 900 ? 190 : 26), y: y + 20, w: 694, h: 414, c: C[k] })) };
  }
  const ART = { hero, season, mat4 };

  const css = `
.pic{position:absolute;inset:0;overflow:hidden}.pic .st{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;color:#fff;font-family:Pretendard,'Malgun Gothic',sans-serif;word-break:keep-all;letter-spacing:-.01em}
.pic svg{position:absolute;inset:0;width:1920px;height:1080px}.pic .ti{position:absolute;left:48px;top:34px;max-width:1380px;font-size:50px;font-weight:800;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pic .z{position:absolute}.pic .zh{display:flex;align-items:baseline;gap:12px;height:48px;white-space:nowrap}.pic .zh b{font-size:36px;font-weight:800}.pic .zh span{font-size:22px;opacity:.78;overflow:hidden;text-overflow:ellipsis}.pic .zh em{margin-left:auto;font-style:normal;font-size:20px;font-weight:700;opacity:.8}
.pic.hero .z{background:rgba(8,16,26,.5);border-radius:20px;padding:8px 14px}.pic.season .zh{display:block;height:80px;line-height:1.25;color:var(--zc);position:relative}.pic.season .zh span{display:block;opacity:1;font-weight:600}.pic.season .zh em{position:absolute;right:0;top:12px}
.pic .ns{position:relative}.pic .n{position:absolute;box-sizing:border-box;background:#fff;color:#1d1d1f;border-radius:12px;padding:.5em .65em;line-height:1.35;box-shadow:0 3px 10px rgba(0,0,0,.2);cursor:pointer;word-break:break-word}
.pic .n p{margin:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:6;overflow:hidden;white-space:pre-wrap}.pic .n small{display:block;font-size:.72em;color:#6b7078;margin-top:.2em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pic .n img{display:block;width:100%;height:5.5em;object-fit:cover;border-radius:8px;margin-bottom:.3em}
.pic .n.new{animation:picin .6s ease}@keyframes picin{from{opacity:0;transform:scale(.7)}}.pic.season .no{color:var(--zc)}.pic .no{opacity:.6;font-size:22px;padding:10px 4px}
#stage.pic-on{position:relative;padding:0!important;overflow:hidden!important}#stage.pic-on>:not(.pic,.bl-lb){display:none!important}#stage.pic-on:not(:fullscreen){aspect-ratio:16/9;border-radius:16px;overflow:hidden}html.scr #stage.pic-on{aspect-ratio:auto;border-radius:0}
.wz label{display:grid;gap:4px;font-weight:700;font-size:15px}.wz label small{font-weight:500;color:var(--sub);font-size:13px}.wz textarea{font-size:16px}.wz .ok textarea{background:#eef6f0}`;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

  // el 안에 그림판을 그린다. 글이 많으면 글자를 줄이고, 그래도 넘치면 쪽을 나눠 7초마다 넘긴다
  function draw(el, D) {
    const k = of(D.sections); if (!k) return false; const g = ART[k](), old = el.querySelector(':scope>.pic'), was = old && old._ids; stop(el);
    const box = document.createElement('div'); box.className = 'pic ' + k; box.style.background = g.bg;
    const base = D.sections, ps = D.posts.filter(p => !p.hidden), by = base.map(s => ps.filter(p => p.section === s).sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || new Date(b.at) - new Date(a.at)));
    box.innerHTML = `<div class="st"><svg viewBox="0 0 1920 1080">${g.svg}</svg><div class="ti">${esc(D.title)}</div>${base.map((s, i) => { const z = g.z[i]; return `<div class="z" style="left:${z.x}px;top:${z.y}px;width:${z.w}px;height:${z.h}px;box-sizing:border-box;--zc:${z.c || '#fff'}"><div class="zh"><b>${k === 'hero' ? `<i style="font-style:normal;color:#E8A33D">${i + 1}</i> ` : ''}${esc(s.split('·')[0].trim())}</b><span>${esc(tail(s))}</span><em></em></div><div class="ns"></div></div>`; }).join('')}</div>`;
    if (old) old.replaceWith(box); else el.appendChild(box);
    const st = box.firstChild, fit = () => { const w = box.clientWidth, h = box.clientHeight, q = Math.min(w / 1920, h / 1080); st.style.transform = `translate(${(w - 1920 * q) / 2}px,${(h - 1080 * q) / 2}px) scale(${q})`; };
    fit(); box._ro = new ResizeObserver(fit); box._ro.observe(box); box._ids = new Set(ps.map(p => p.id)); box._t = [];
    [...box.querySelectorAll('.z')].forEach((z, i) => {
      const ns = z.querySelector('.ns'), em = z.querySelector('em'), L = by[i], W = ns.clientWidth, H = z.clientHeight - (z.querySelector('.zh').offsetHeight) - (k === 'hero' ? 18 : 0);
      if (!L.length) { ns.innerHTML = '<div class="no">아직 비어 있어요</div>'; return; }
      ns.innerHTML = L.map(p => { const src = p.image ? BL.imgUrl(p.image) : ''; return `<div class="n${was && !was.has(p.id) ? ' new' : ''}" data-p="${p.id}" style="background:${BL.COLORS[p.color] || '#fff'}">${src ? `<img src="${esc(src)}" alt="">` : ''}<p>${esc([p.title, p.body, !p.title && !p.body ? p.link : ''].filter(Boolean).join('\n'))}</p>${p.name ? `<small>${esc(p.name)}</small>` : ''}</div>`; }).join('');
      const N = [...ns.children], gap = 10; let pages;
      const pack = (fs, cols) => { const cw = (W - gap * (cols - 1)) / cols; N.forEach(n => { n.style.fontSize = fs + 'px'; n.style.width = cw + 'px'; }); const hs = N.map(n => n.offsetHeight); const P = []; let y;
        N.forEach((n, j) => { if (!P.length) { P.push([]); y = Array(cols).fill(0); } let c = y.indexOf(Math.min(...y)); if (y[c] && y[c] + hs[j] > H) { P.push([]); y = Array(cols).fill(0); c = 0; } P[P.length - 1].push([n, c * (cw + gap), y[c]]); y[c] += hs[j] + gap; }); return P; };
      const TRY = W > 500 ? [[32, 1], [30, 2], [26, 2], [23, 3], [21, 3]] : [[30, 1], [26, 1], [24, 2], [21, 2]];
      for (const t of TRY) { pages = pack(...t); if (pages.length === 1) break; }
      pages.flat().forEach(([n, x, y]) => { n.style.left = x + 'px'; n.style.top = y + 'px'; });
      let pg = 0; const show = () => { pages.forEach((P, j) => P.forEach(([n]) => n.style.visibility = j === pg ? '' : 'hidden')); em.textContent = `${L.length}개` + (pages.length > 1 ? ` · ${pg + 1}/${pages.length}` : ''); };
      show(); if (pages.length > 1) box._t.push(setInterval(() => { pg = (pg + 1) % pages.length; show(); }, 7000));
    });
    box.onclick = e => { const n = e.target.closest('[data-p]'), p = n && ps.find(x => x.id === n.dataset.p); if (p) BL.lightbox(`<div style="background:#fff;color:#1d1d1f;border-radius:20px;padding:36px 44px;max-width:min(900px,86vw);max-height:80vh;overflow:auto;font-size:clamp(20px,3.4vh,38px);line-height:1.5;white-space:pre-wrap;word-break:keep-all">${p.image ? `<img src="${esc(BL.imgUrl(p.image))}" alt="" style="max-width:100%;max-height:44vh;border-radius:12px;display:block;margin-bottom:14px">` : ''}${esc([p.title, p.body, p.link].filter(Boolean).join('\n'))}<div style="font-size:.6em;color:#6b7078;margin-top:.6em">${esc(p.name || '익명')}</div></div>`), document.fullscreenElement && document.fullscreenElement.appendChild(document.querySelector('body>.bl-lb')); };
    return true;
  }
  const stop = el => { const b = el.querySelector(':scope>.pic'); if (b) { (b._t || []).forEach(clearInterval); b._ro && b._ro.disconnect(); } };
  const off = el => { stop(el); const b = el.querySelector(':scope>.pic'); if (b) b.remove(); };

  // 참여자: 칸마다 한 번에 적기. 올라간 칸은 비우고, 실패한 칸은 글을 남겨 둔다
  function wizard(o) {
    const key = 'bl_wz_' + o.code, save = JSON.parse(sessionStorage.getItem(key) || '{}'), d = document.createElement('div'); d.className = 'bl-sheet wz';
    d.innerHTML = `<form><h3>${esc(o.title)}</h3>${o.intro ? `<p style="margin:0;color:var(--sub);font-size:14px;white-space:pre-wrap">${esc(o.intro)}</p>` : ''}${o.sections.map((s, i) => `<label><span>${esc(s.split('·')[0].trim())} <small>${esc(tail(s))}</small></span><textarea rows="2" maxlength="300" data-i="${i}">${esc(save[s] || '')}</textarea></label>`).join('')}
<input name="name" maxlength="30" placeholder="이름 (선택)" value="${esc(localStorage.bl_name || '')}"><p class="msg"></p><div class="row"><button type="button" class="btn" data-x>닫기</button><button class="btn pri">올리기</button></div></form>`;
    document.body.appendChild(d); const f = d.querySelector('form'), A = [...d.querySelectorAll('textarea')], m = d.querySelector('.msg'), keep = () => sessionStorage.setItem(key, JSON.stringify(Object.fromEntries(A.map((a, i) => [o.sections[i], a.value]))));
    d.oninput = keep; d.onclick = e => { if (e.target.hasAttribute && e.target.hasAttribute('data-x')) d.remove(); };
    f.onsubmit = async e => { e.preventDefault(); const L = A.map((a, i) => [a, o.sections[i]]).filter(([a]) => a.value.trim()), name = f.elements.name.value.trim();
      if (!L.length) return m.textContent = '한 칸 이상 적어 주세요'; if ([name, ...L.map(([a]) => a.value)].some(BL.isBad)) return m.textContent = '바르고 고운 말로 다시 적어 주세요';
      localStorage.bl_name = name; const b = f.querySelector('.pri'); b.disabled = true; let n = 0;
      try { for (const [a, s] of L) { m.textContent = `올리는 중… ${n + 1}/${L.length}`; await LP.rpc('bl_post', { p_code: o.code, p_client: BL.client, p_data: { section: s, title: '', body: a.value.trim(), link: '', image: '', name, color: '' } }); a.value = ''; keep(); n++; }
        d.remove(); LP.toast('올렸습니다'); } catch (err) { m.textContent = (n ? `${n}칸은 올라갔습니다. ` : '') + BL.msg(err); b.disabled = false; }
      o.done && o.done(); };
    setTimeout(() => A[0].focus(), 50);
  }
  return { T, of, draw, off, wizard };
})();
