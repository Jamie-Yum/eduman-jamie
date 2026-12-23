/* 장표 내려받기: PDF · PNG(여러 장이면 ZIP) · PPT · 오프라인 발표 파일(HTML)
   EX.make(deck, picks, fmt, { page, hf, notes, on(k, n), stop() }) → { blob, name, miss } : picks는 장표 번호(0부터) 배열 */
const EX = (() => {
  const W = 1920, H = 1080, XH = 'http://www.w3.org/1999/xhtml';
  const FONT = 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';
  const JS = { pptx: 'https://cdn.jsdelivr.net/gh/gitbrent/pptxgenjs@3.12.0/dist/pptxgen.bundle.js', pdf: 'https://cdn.jsdelivr.net/npm/jspdf@2.5.2/dist/jspdf.umd.min.js' };
  const got = {};
  const js = k => got[k] = got[k] || new Promise((ok, no) => { const s = document.createElement('script'); s.src = JS[k]; s.onload = ok; s.onerror = () => { delete got[k]; no(new Error('파일 만드는 도구를 불러오지 못했습니다. 인터넷 연결을 확인해 주세요')); }; document.head.appendChild(s); });
  const b64 = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });

  // ---------- 글꼴: 쓰인 글자가 든 조각만 파일 안에 넣는다 ----------
  let faces = null; const fdata = {};
  async function fonts(text, mark) {   // mark: 글꼴 조각마다 보이는 글자 하나씩을 담아 준다 (다 그려졌는지 확인용)
    try {
      if (!faces) {
        const css = await fetch(FONT).then(r => { if (!r.ok) throw 0; return r.text(); });
        faces = [...css.matchAll(/@font-face\{([^}]*)\}/g)].map(m => { const ur = (m[1].match(/unicode-range:([^;}]*)/) || [])[1] || '';
          return { url: new URL(m[1].match(/url\(([^)]+)\)/)[1].replace(/['"]/g, ''), FONT).href, ur, R: ur.split(',').map(x => x.trim().replace(/^U\+/i, '').split('-').map(h => parseInt(h, 16))) }; });
      }
      const cs = [...new Set(text)].map(c => c.codePointAt(0)), has = f => c => f.R.some(([a, b]) => c >= a && c <= (b || a)), use = faces.filter(f => cs.some(has(f)));
      if (mark) use.forEach(f => { const c = cs.filter(x => /[\p{L}\p{N}]/u.test(String.fromCodePoint(x))).find(has(f)); if (c) mark.push(String.fromCodePoint(c)); });
      return (await Promise.all(use.map(async f => {
        fdata[f.url] = fdata[f.url] || await fetch(f.url).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b64);
        return `@font-face{font-family:Pretendard;font-weight:45 920;src:url(${fdata[f.url]}) format('woff2');unicode-range:${f.ur}}`; }))).join('');
    } catch (e) { return null; }   // 글꼴을 못 받으면 PC 기본 글꼴로
  }

  // ---------- 사진: 인터넷 주소의 사진도 파일 안에 넣는다 ----------
  const pics = {};
  const pic = url => pics[url] = pics[url] || (async () => {
    const u = URL.createObjectURL(await fetch(url).then(r => { if (!r.ok) throw new Error(); return r.blob(); }));
    try { const im = new Image(); im.src = u; await im.decode(); const k = Math.min(1, W / (im.naturalWidth || W)), c = document.createElement('canvas');
      c.width = Math.round((im.naturalWidth || W) * k); c.height = Math.round((im.naturalHeight || H) * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/webp', .9); }
    finally { URL.revokeObjectURL(u); }
  })().catch(() => { delete pics[url]; return null; });

  // ---------- 장표 하나 → 캔버스 ----------
  // 활동·타이머는 제목 화면으로
  const flat = s => s.k === 'act' ? { title: s.label || '활동', body: s.desc || '' } : s.k === 'timer' ? { title: `${s.min}분`, body: s.label || '' } : s;
  const tone = s => s.k === 'act' || s.k === 'timer' ? 'act' : '';
  const vars = deck => Object.entries(KN.tones(KN.mainOf(deck))).map(([k, v]) => `${k}:${v}`).join(';');

  async function pdfPage(deck, s, page) {
    const pdf = await LV.doc(deck.id).catch(() => null); if (!pdf) throw new Error('이 PC에 PDF가 없습니다. 더보기에서 같은 PDF를 다시 올리거나, PDF 장표를 빼고 골라 주세요');
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    if (+s.p <= pdf.numPages) { const pg = await pdf.getPage(+s.p), v = pg.getViewport({ scale: 1 }), k = Math.min(W / v.width, H / v.height), p = document.createElement('canvas'), vp = pg.getViewport({ scale: k });
      p.width = Math.floor(vp.width); p.height = Math.floor(vp.height); await pg.render({ canvasContext: p.getContext('2d'), viewport: vp }).promise; x.drawImage(p, (W - p.width) / 2, (H - p.height) / 2); }
    if (page) { x.font = "600 26px Pretendard,'Malgun Gothic',sans-serif"; x.textAlign = 'right'; x.fillStyle = 'rgba(128,128,128,.9)'; x.fillText(page, W - 70, H - 50); }
    return c;
  }
  async function shot(deck, s, o, bad) {
    if (s.k === 'pdf') return pdfPage(deck, s, o.page);
    const box = document.body.appendChild(Object.assign(document.createElement('div'), { style: `position:fixed;left:-30000px;top:0;width:${W}px;height:${H}px` }));
    try {
      KN.render(box, flat(s), { still: 1, tone: tone(s), page: o.page, ...(s.k === 'text' ? o.hf : {}) });
      const kn = box.firstChild; kn.style.cssText = `height:${H}px;bottom:auto`; kn.querySelectorAll('.whl svg').forEach(x => x.style.animation = 'none');
      for (const im of kn.querySelectorAll('img[src^="http"]')) { const d = await pic(im.getAttribute('src')); if (d) im.setAttribute('src', d); else { bad.add(s); im.remove(); } }
      const root = document.createElementNS(XH, 'div'); root.setAttribute('style', `position:relative;width:${W}px;height:${H + 40}px;overflow:hidden;font-family:Pretendard,'Malgun Gothic',sans-serif;word-break:keep-all;font-size:16px;${vars(deck)}`);
      const st = document.createElementNS(XH, 'style'), mark = [], f = await fonts(kn.textContent, mark); if (f == null) o.nofont();
      st.textContent = (f || '') + KN.css; root.append(st, kn);
      // 장표 아래(잘려 나갈 자리)에 조각별 글자를 찍어 두고, 전부 보일 때까지 기다렸다가 그린다
      const row = document.createElementNS(XH, 'div'), cell = 40; row.setAttribute('style', `position:absolute;left:0;top:${H}px;width:${W}px;height:${cell}px;background:#000;color:#fff;font-size:28px;line-height:${cell}px`);
      mark.slice(0, 48).forEach((t, k) => { const b = document.createElementNS(XH, 'b'); b.setAttribute('style', `position:absolute;left:${k * cell}px;width:${cell}px;text-align:center`); b.textContent = t; row.append(b); }); root.append(row);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H + cell}"><foreignObject width="100%" height="100%">${new XMLSerializer().serializeToString(root)}</foreignObject></svg>`;
      const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); await im.decode();
      const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); 
      const m = document.createElement('canvas'), mx = m.getContext('2d', { willReadFrequently: true }), cnt = Math.min(48, mark.length); m.width = W; m.height = cell;
      for (let t = 0; f && cnt && t < 100; t++) {
        mx.clearRect(0, 0, W, cell); mx.drawImage(im, 0, H, W, cell, 0, 0, W, cell); const p = mx.getImageData(0, 0, W, cell).data, on = new Set();
        for (let q = 0; q < p.length; q += 4) if (p[q] > 128) on.add(Math.floor((q / 4 % W) / cell));
        if (on.size >= cnt) break; await new Promise(r => setTimeout(r, 30));
      }
      x.drawImage(im, 0, 0, W, H, 0, 0, W, H);
      return c;
    } finally { box.remove(); }
  }
  const heavy = s => s.k === 'pdf' || s.img || s.link;   // 사진이 든 장표는 JPEG로 (용량)
  const url = (c, s) => heavy(s) ? c.toDataURL('image/jpeg', .92) : c.toDataURL('image/png');

  // ---------- 오프라인 발표 파일 안에서 도는 코드 ----------
  function player(D) {
    const $ = id => document.getElementById(id), n = D.slides.length; let i = 0, step = 0, tick = 0, buf = '', bt = 0, ht = 0;
    const mm = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
    const page = () => D.page ? `${i + 1} / ${n}` : '';
    function draw() {
      const s = D.slides[i], st = $('st'); clearInterval(tick); st.innerHTML = ''; st._kn = null;
      if (s.k === 'pic') { st.innerHTML = `<img class="full" src="${s.src}" alt="">`; }
      else if (s.k === 'timer') { const end = Date.now() + s.min * 60000; KN.render(st, { title: mm(s.min * 60), body: s.label || '' }, { still: 1, tone: 'act', page: page() });
        tick = setInterval(() => { const l = (end - Date.now()) / 1000; st.querySelector('h1').textContent = l > 0 ? mm(l) : '시간 종료'; }, 250); }
      else KN.render(st, s, { tone: s.tone || '', progress: s.tone ? null : (i + 1) / n, page: page(), hd: s.hd, ft: s.ft, an: s.tone ? undefined : KN.anim(D, s), step });
      $('pos').textContent = `${i + 1} / ${n}`; wake();
    }
    const max = () => KN.steps(D, D.slides[i]);
    function go(k, st) { k = Math.max(0, Math.min(n - 1, k)); if (k === i) return; i = k; step = st ? max() : 0; draw(); }
    function move(d) { const m = max(), t = Math.min(step, m) + d; if (m && t >= 0 && t <= m) { step = t; $('st')._kn.to(t); return; } go(i + d, d < 0); }
    function wake() { $('bar').classList.remove('hide'); clearTimeout(ht); ht = setTimeout(() => $('bar').classList.add('hide'), 2500); }
    const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    $('prev').onclick = e => { e.stopPropagation(); e.currentTarget.blur(); move(-1); }; $('next').onclick = e => { e.stopPropagation(); e.currentTarget.blur(); move(1); }; $('fs').onclick = e => { e.stopPropagation(); e.currentTarget.blur(); full(); };
    $('st').onclick = e => { if (!e.target.closest('a')) move(e.clientX < innerWidth / 3 ? -1 : 1); };
    addEventListener('mousemove', wake);
    addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (/^[0-9]$/.test(e.key)) { buf += e.key; clearTimeout(bt); bt = setTimeout(() => buf = '', 4000); return; }
      if (e.key === 'Enter' && buf) { go(parseInt(buf) - 1); buf = ''; return; }
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); move(1); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); move(-1); }
      else if (e.key === 'Home') go(0); else if (e.key === 'End') go(n - 1); else if (e.key === 'f' || e.key === 'F') full();
    });
    let rt = 0; addEventListener('resize', () => { if (D.slides[i].k === 'timer') return; clearTimeout(rt); rt = setTimeout(draw, 150); });
    KN.setMain(KN.mainOf(D)); draw();
  }
  async function offline(deck, picks, o, bad) {
    const out = [];
    for (const [k, i] of picks.entries()) {
      o.on(k, picks.length); if (o.stop()) return null;
      const s = deck.slides[i];
      if (s.k === 'pdf') { out.push({ k: 'pic', src: (await pdfPage(deck, s, o.page ? `${k + 1} / ${picks.length}` : '')).toDataURL('image/jpeg', .92) }); continue; }
      if (s.k === 'timer') { out.push({ k: 'timer', min: +s.min, label: s.label || '' }); continue; }
      if (s.k === 'act') { out.push({ ...flat(s), k: 'act', tone: 'act' }); continue; }
      const { note, link, ...t } = s, l = String(link || '').trim(), h = o.hf ? KN.hf(deck, s) : {};
      if (l && !t.img) {   // 유튜브는 대표 그림으로, 사진 주소는 사진으로, 나머지 링크는 그대로
        const yt = (l.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/) || [])[1];
        if (yt || /\.(jpe?g|png|gif|webp|avif|svg)(\?|#|$)/i.test(l)) { const d = await pic(yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : l); if (d) t.img = d; else bad.add(s); } else t.link = l;
      }
      out.push({ ...t, hd: h.hd || '', ft: h.ft || '' });
    }
    const D = { title: deck.title || '', opts: { main: KN.mainOf(deck), anim: KN.anim(deck) }, page: !!o.page, slides: out };
    const src = await fetch(document.querySelector('script[src^="keynote.js"]').src).then(r => r.text()), safe = t => t.replace(/<\/script/gi, '<\\/script');
    const f = await fonts(out.map(s => [s.title, s.body, s.label, s.hd, s.ft, s.link].join('')).join('') + '0123456789:/ .,%PART“”·…시간종료ABCD▶'); if (f == null) o.nofont();
    return new Blob([`<!DOCTYPE html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${LP.esc(deck.title || '강의 장표')}</title>
<style>${f || ''}
html,body{margin:0;height:100%;background:#000;color:#f5f5f7;font-family:Pretendard,"Malgun Gothic",sans-serif;overflow:hidden;word-break:keep-all}
#st{position:fixed;inset:0;cursor:pointer}.full{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
#bar{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;background:rgba(40,40,46,.85);border-radius:999px;padding:6px;transition:opacity .4s}#bar.hide{opacity:0;pointer-events:none}
#bar button{border:0;background:none;color:#f5f5f7;font:inherit;font-size:15px;min-width:40px;height:36px;border-radius:999px;cursor:pointer}#bar button:hover{background:rgba(255,255,255,.14)}#pos{font-size:14px;min-width:64px;text-align:center;color:#c7c7cc}
</style></head><body><div id="st"></div><div id="bar"><button id="prev" aria-label="이전">◀</button><span id="pos"></span><button id="next" aria-label="다음">▶</button><button id="fs" title="전체 화면 (F)">⛶</button></div>
<script>${safe(src)}</script><script>(${safe(player.toString())})(${JSON.stringify(D).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')})</script></body></html>`], { type: 'text/html' });
  }

  // ---------- 파일 만들기 ----------
  async function make(deck, picks, fmt, opt) {
    const bad = new Set(); let nofont = false; const n = picks.length, o = { ...opt, nofont: () => nofont = true };
    const base = (deck.title || '강의 장표').replace(/[\\/:*?"<>|\n\r\t]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || '강의 장표', name = base + (n < deck.slides.length && !o.all ? ` (${n}장)` : '');
    const done = (blob, ext) => ({ blob, name: `${name}.${ext}`, miss: bad.size, nofont });
    if (fmt === 'html') { const b = await offline(deck, picks, o, bad); return b && done(b, 'html'); }
    if (fmt === 'pdf') await js('pdf'); else if (fmt === 'pptx' || n > 1) await js('pptx');
    const P = fmt === 'pdf' ? new jspdf.jsPDF({ orientation: 'landscape', unit: 'pt', format: [960, 540], compress: true }) : fmt === 'pptx' ? new PptxGenJS() : n > 1 ? new JSZip() : null;
    if (fmt === 'pptx') { P.layout = 'LAYOUT_WIDE'; P.title = deck.title || '강의 장표'; }
    for (const [k, i] of picks.entries()) {
      o.on(k, n); if (o.stop()) return null;
      const s = deck.slides[i], c = await shot(deck, s, { ...o, page: o.page ? `${k + 1} / ${n}` : '', hf: o.hf ? KN.hf(deck, s) : {} }, bad);
      if (fmt === 'pdf') { if (k) P.addPage([960, 540], 'landscape'); P.addImage(url(c, s), heavy(s) ? 'JPEG' : 'PNG', 0, 0, 960, 540, undefined, 'FAST'); }
      else if (fmt === 'pptx') { const sl = P.addSlide(), t = KN.plain(flat(s)); sl.background = { color: '000000' }; sl.addImage({ data: url(c, s), x: 0, y: 0, w: 13.333, h: 7.5, altText: LP.esc((t.title + ' ' + t.body).replace(/\s+/g, ' ').trim().slice(0, 300)) }); if (o.notes && (s.note || '').trim()) sl.addNotes(s.note); }
      else { const b = await new Promise(r => c.toBlob(r, 'image/png')); if (!P) return done(b, 'png'); P.file(`${String(k + 1).padStart(String(n).length < 2 ? 2 : String(n).length, '0')}.png`, b); }
      await new Promise(r => setTimeout(r));
    }
    o.on(n, n); if (o.stop()) return null;
    return fmt === 'pdf' ? done(P.output('blob'), 'pdf') : fmt === 'pptx' ? done(await P.write({ outputType: 'blob' }), 'pptx') : done(await P.generateAsync({ type: 'blob' }), 'zip');
  }
  const save = r => { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(r.blob), download: r.name }); document.body.appendChild(a).click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
  return { make, save };
})();
