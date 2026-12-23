// LIVE 공통: PDF 보관(IndexedDB), PDF 그리기, 활동 주소 해석, 창 사이 신호
window.LV = (() => {
  const PDFJS = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/';
  let libP = null;
  const lib = () => libP || (libP = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
    s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; ok(pdfjsLib); };
    s.onerror = () => no(new Error('PDF 도구를 불러오지 못했습니다')); document.head.appendChild(s);
  }));

  // IndexedDB: 덱 id → { name, data(ArrayBuffer) }
  const idb = () => new Promise((ok, no) => {
    const r = indexedDB.open('live', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pdf');
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
  });
  async function tx(mode, fn) {
    const db = await idb();
    return new Promise((ok, no) => { const t = db.transaction('pdf', mode); const q = fn(t.objectStore('pdf')); t.oncomplete = () => ok(q && q.result); t.onerror = () => no(t.error); });
  }
  const pdfPut = (id, name, data) => tx('readwrite', s => s.put({ name, data }, id));
  const pdfGet = id => tx('readonly', s => s.get(id));
  const pdfDel = id => tx('readwrite', s => s.delete(id));

  const docs = {};
  async function doc(id) {
    if (docs[id]) return docs[id];
    const f = await pdfGet(id); if (!f) return null;
    const L = await lib();
    return docs[id] = await L.getDocument({ data: f.data.slice(0) }).promise;
  }
  async function open(data) { const L = await lib(); return L.getDocument({ data: data.slice(0) }).promise; }
  // 캔버스에 페이지를 상자(w×h)에 맞춰 그림
  async function draw(pdf, p, canvas, w, h) {
    const page = await pdf.getPage(p), v1 = page.getViewport({ scale: 1 });
    const scale = Math.min(w / v1.width, h / v1.height), dpr = Math.min(devicePixelRatio || 1, 2);
    const v = page.getViewport({ scale: scale * dpr });
    canvas.width = Math.floor(v.width); canvas.height = Math.floor(v.height);
    canvas.style.width = Math.floor(v.width / dpr) + 'px'; canvas.style.height = Math.floor(v.height / dpr) + 'px';
    if (canvas._task) try { canvas._task.cancel(); } catch (e) {}
    canvas._task = page.render({ canvasContext: canvas.getContext('2d'), viewport: v });
    try { await canvas._task.promise; } catch (e) { if (e && e.name !== 'RenderingCancelledException') throw e; }
  }

  // 활동 주소: 붙여넣은 링크 → 'vt/?c=1234' 형태
  const TOOLS = { actively: ['ACTIVELY', /actively\/?(?:index\.html)?\?.*\bjoin=(\d{4,8})/, c => 'actively/?join=' + c],
    vt: ['VISUAL TALK', /vt\/?(?:index\.html)?\?.*\bc=(\d{4})/, c => 'vt/?c=' + c],
    fc: ['FC 카드', /fc\/?(?:index\.html)?\?.*\bc=(\d{4})/, c => 'fc/?c=' + c],
    bulletin: ['BULLETIN', /bulletin\/?(?:index\.html)?\?.*\bc=([A-Za-z0-9]{3,10})/, c => 'bulletin/?c=' + c] };
  function actUrl(s) {
    s = String(s || '').trim();
    for (const k in TOOLS) { const m = s.match(TOOLS[k][1]); if (m) return TOOLS[k][2](m[1]); }
    return '';
  }
  // 활동 결과 화면 (송출용): 'vt/?c=1234' → '../vt/host.html?screen=1234'
  function resUrl(u) {
    const m = String(u || '').match(/^(actively|vt|fc|bulletin)\/\?(?:join|c)=([A-Za-z0-9]+)/); if (!m) return '';
    return m[1] === 'actively' ? `${SITE.tools}actively/screen.html?c=${m[2]}&v=2` : `${SITE.tools}${m[1]}/host.html?screen=${m[2]}&v=2`;
  }
  const actName = u => { const k = String(u || '').split('/')[0]; return TOOLS[k] ? TOOLS[k][0] : '활동'; };
  // MAZE는 휴대폰 참여가 없어 참여 주소 없이 act 이름만으로 연결한다
  const game = s => s && s.k === 'act' && s.act === 'maze' && !s.url ? SITE.tools + 'maze/' : '';
  const joinUrl = code => location.origin + location.pathname.replace(/[^/]*$/, '') + '?c=' + code;
  const chan = sid => new BroadcastChannel('live-' + sid);
  const mmss = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  return { pdfPut, pdfGet, pdfDel, doc, open, draw, actUrl, actName, resUrl, game, joinUrl, chan, mmss, drop: id => delete docs[id] };
})();
