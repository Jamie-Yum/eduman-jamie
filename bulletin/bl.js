// BULLETIN 공통: 카드·미디어·사진 압축·글쓰기 창 (LP 필요)
const BL = (() => {
  const esc = LP.esc;
  const BASE = LP.cfg.url.replace(/\/rest\/v1\/rpc\/$/, '');
  const client = localStorage.bl_client || (localStorage.bl_client = crypto.randomUUID().replace(/-/g, ''));
  const COLORS = { '': '#ffffff', y: '#fff5d4', g: '#e4f2e8', b: '#e3ecf8', p: '#fbe4e8', v: '#ece6f6' };
  const BAD = ['씨발', '시발', '씨바', 'ㅅㅂ', 'ㅆㅂ', '병신', 'ㅂㅅ', '븅신', '개새', '좆', '존나', '졸라', '지랄', 'ㅈㄹ', '미친놈', '미친년', '닥쳐', '꺼져', '엿먹', '느금', '니미', '니애미', '애미', '애비', '섹스', 'fuck', 'shit', 'bitch', 'asshole'];
  const norm = s => String(s || '').toLowerCase().replace(/[\s\d_.,!?~\-*^"'`()\[\]{}<>@#$%&+=|\\/:;]/g, '');
  const isBad = s => { const t = norm(s); return !!t && BAD.some(w => t.includes(w)); };
  const imgUrl = p => p ? `${BASE}/storage/v1/object/public/bulletin/${p}` : '';
  const ago = s => { const m = Math.floor((Date.now() - new Date(s)) / 60000); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : LP.date(s); };
  const url = u => { u = String(u || '').trim(); return !u ? '' : /^https?:\/\//i.test(u) ? u : 'https://' + u; };
  const ERR = { locked: '작성이 마감되었습니다', empty: '내용을 적어 주세요', 'too fast': '잠시 후 다시 올려 주세요', full: '게시판이 가득 찼습니다', 'bad image': '사진을 다시 올려 주세요' };
  const msg = e => ERR[e.message] || e.message;

  function media(link) {
    const u = url(link); if (!u) return '';
    let m = u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/);
    if (m) return `<button class="bl-media" data-act="play" data-src="https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0"${/shorts\//.test(u) ? ' data-tall="1"' : ''}><img src="https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg" loading="lazy" alt=""><i>▶</i></button>`;
    if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return `<button class="bl-media vimeo" data-act="play" data-src="https://player.vimeo.com/video/${m[1]}?autoplay=1"><i>▶</i><span>Vimeo 영상</span></button>`;
    if (/\.(jpe?g|png|gif|webp|avif)(\?|#|$)/i.test(u)) return `<img class="bl-photo" src="${esc(u)}" data-act="img" data-src="${esc(u)}" loading="lazy" alt="">`;
    if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u)) return `<video src="${esc(u)}" controls playsinline preload="metadata"></video>`;
    let host = u; try { host = new URL(u).hostname.replace(/^www\./, ''); } catch (e) {}
    return `<a class="bl-link" href="${esc(u)}" target="_blank" rel="noopener"><b>🔗 ${esc(host)}</b><span>${esc(u)}</span></a>`;
  }

  const opened = new Set();
  function card(p, o = {}) {
    const n = p.comments.length, show = opened.has(p.id);
    const tools = o.host
      ? `<button data-act="pin">${p.pinned ? '📌 고정 해제' : '📌 고정'}</button><button data-act="hide">${p.hidden ? '🙈 보이기' : '👁 숨김'}</button>${o.sections.length > 1 ? `<select data-act="move" title="섹션 옮기기">${o.sections.map(s => `<option ${s === p.section ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select>` : ''}<button data-act="hdel" title="삭제" style="margin-left:auto">🗑</button>`
      : p.mine ? `<button data-act="edit" title="고치기">✏️</button><button data-act="del" title="지우기">🗑</button>` : '';
    return `<article class="bl-post${p.hidden ? ' hid' : ''}" data-id="${p.id}" style="--pc:${COLORS[p.color] || '#fff'}">
${p.pinned ? '<div class="tag">📌 고정</div>' : ''}${p.hidden ? '<div class="tag">숨김 (참여자에게 안 보임)</div>' : ''}
${p.title ? `<h4 class="tt">${esc(p.title)}</h4>` : ''}
${p.image ? `<img class="bl-photo" src="${imgUrl(p.image)}" data-act="img" data-src="${imgUrl(p.image)}" loading="lazy" alt="">` : ''}${media(p.link)}
${p.body ? `<div class="bd"><p>${LP.link(p.body)}</p></div>` : ''}
<div class="ft"><span class="who">${esc(p.name || '익명')} · ${ago(p.at)}</span><button class="lk ${p.liked ? 'on' : ''}" data-act="like">♥ ${p.likes || ''}</button><button data-act="cm">💬 ${n || ''}</button>${o.host ? '' : tools}</div>${o.host ? `<div class="ft adm">${tools}</div>` : ''}
${show ? `<div class="bl-cms">${p.comments.map(c => `<div class="bl-cm" data-cid="${c.id}"><b>${esc(c.name || '익명')}</b>${esc(c.body)}${c.mine || o.host ? ' <button data-act="cdel" title="지우기">✕</button>' : ''}</div>`).join('')}${o.locked ? '' : `<div class="bl-cmrow"><input data-cmi maxlength="500" placeholder="댓글 달기"><button class="btn sm" data-act="csend">등록</button></div>`}</div>` : ''}
</article>`;
  }

  function board(el, D, o = {}) {
    const base = D.sections.length ? D.sections : ['자유롭게'], secs = [...base];
    const secOf = p => base.includes(p.section) ? p.section : (p.section || base[0]);
    D.posts.forEach(p => { if (!secs.includes(secOf(p))) secs.push(secOf(p)); });
    const oo = { ...o, sections: base, locked: D.locked };
    el.innerHTML = (secs.length > 1 ? `<div class="secnav">${secs.map((s, i) => `<button data-act="jump" data-i="${i}">${esc(s)}</button>`).join('')}</div>` : '') + `<div class="cols">${secs.map(s => {
      const ps = D.posts.filter(p => secOf(p) === s);
      return `<section class="col"><div class="col-h">${o.host ? `<b class="ed" data-act="rsec" data-sec="${esc(s)}" title="눌러서 이름 바꾸기">${esc(s)} <small>✏️</small></b>` : `<b>${esc(s)}</b>`}<em>${ps.length}</em>${o.host ? `<label class="secph" title="섹션 사진 ${D.sec_images?.[s] ? '바꾸기' : '넣기'}">📷<input type="file" accept="image/*" data-secfile="${esc(s)}" hidden></label>` : ''}${D.locked && !o.host ? '' : `<button data-act="add" data-sec="${esc(s)}" title="이 섹션에 글쓰기">+</button>`}</div>${D.sec_images?.[s] ? `<div class="secimg"><img src="${imgUrl(D.sec_images[s])}" data-act="img" data-src="${imgUrl(D.sec_images[s])}" loading="lazy" alt="">${o.host ? `<button data-act="secimgdel" data-sec="${esc(s)}" title="사진 빼기">✕</button>` : ''}</div>` : ''}${ps.map(p => card(p, oo)).join('') || '<div class="none">아직 글이 없어요</div>'}</section>`;
    }).join('')}${o.host ? '<button class="col addcol" data-act="asec">+ 섹션 추가</button>' : ''}</div>`;
  }

  // 사진 압축: 긴 변 1280px, 200KB 안팎 (아이폰 HEIC 포함)
  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('변환 도구를 불러오지 못했어요')); document.head.appendChild(s); });
  async function decode(file, tried) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) {}
    try { const i = new Image(); i.src = URL.createObjectURL(file); await i.decode(); return i; } catch (e) {}
    if (!tried && /hei[cf]/i.test(file.type + file.name)) {
      if (!window.heic2any) await loadScript('https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js');
      const j = await heic2any({ blob: file, toType: 'image/jpeg', quality: .85 });
      return decode(Array.isArray(j) ? j[0] : j, true);
    }
    throw new Error('이 사진 형식은 열 수 없어요');
  }
  async function compress(file) {
    const img = await decode(file), W = img.width, H = img.height;
    let max = 1280, q = .6, blob;
    for (let i = 0; i < 10; i++) {
      const k = Math.min(1, max / Math.max(W, H)), c = document.createElement('canvas');
      c.width = Math.round(W * k); c.height = Math.round(H * k);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      blob = await new Promise(r => c.toBlob(r, 'image/webp', q));
      if (!blob || blob.type !== 'image/webp') blob = await new Promise(r => c.toBlob(r, 'image/jpeg', q));
      if (blob.size <= 200 * 1024) break;
      if (q > .4) q -= .1; else max = Math.round(max * .8);
    }
    return blob;
  }
  async function upload(code, blob) {
    const path = `b/${code}/${crypto.randomUUID()}.${blob.type === 'image/webp' ? 'webp' : 'jpg'}`;
    const r = await fetch(`${BASE}/storage/v1/object/bulletin/${path}`, { method: 'POST', headers: { apikey: LP.cfg.key, Authorization: 'Bearer ' + LP.cfg.key, 'Content-Type': blob.type }, body: blob }).catch(() => null);
    if (!r || !r.ok) throw new Error('사진을 올리지 못했어요. 다시 시도해 주세요');
    return path;
  }

  function lightbox(html) {
    const d = document.createElement('div'); d.className = 'bl-lb';
    d.innerHTML = html + '<button class="x">닫기 ✕</button>';
    d.onclick = e => { if (e.target === d || e.target.classList.contains('x')) d.remove(); };
    document.body.appendChild(d);
  }

  // 글쓰기 창
  let sheet = null, st = {};
  function compose(opt) {
    st = { ...opt, blob: null, image: opt.post?.image || '', color: opt.post?.color || '' };
    if (!sheet) {
      sheet = document.createElement('div'); sheet.className = 'bl-sheet'; sheet.hidden = true;
      sheet.innerHTML = `<form><h3 id="blT">새 글</h3>
<select name="section"></select>
<input name="title" maxlength="120" placeholder="제목 (선택)">
<textarea name="body" rows="4" maxlength="2000" placeholder="내용을 적어 주세요"></textarea>
<div class="att"><label class="btn sm">📷 사진<input type="file" accept="image/*" hidden></label><input name="link" maxlength="500" placeholder="링크 (유튜브·사진·웹페이지 주소)" inputmode="url"></div>
<div class="bl-pv" hidden></div>
<div class="bl-colors">카드 색 ${Object.keys(COLORS).map(k => `<button type="button" data-c="${k}" style="background:${COLORS[k]}"></button>`).join('')}</div>
<input name="name" maxlength="30" placeholder="이름 (선택)">
<p class="msg"></p>
<div class="row"><button type="button" class="btn" data-x>취소</button><button class="btn pri">올리기</button></div></form>`;
      document.body.appendChild(sheet);
      const f = sheet.querySelector('form');
      sheet.onclick = e => { if (e.target === sheet || e.target.hasAttribute('data-x')) sheet.hidden = true; };
      f.querySelector('.bl-colors').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { st.color = b.dataset.c; paint(); } };
      f.querySelector('input[type=file]').onchange = async e => {
        const file = e.target.files[0]; e.target.value = ''; if (!file) return;
        const pv = f.querySelector('.bl-pv'); pv.hidden = false; pv.innerHTML = '<small>사진 줄이는 중...</small>';
        try { st.blob = await compress(file); st.image = ''; paint(); } catch (err) { pv.innerHTML = `<small>${esc(err.message)}</small>`; }
      };
      f.querySelector('.bl-pv').onclick = e => { if (e.target.tagName === 'BUTTON') { st.blob = null; st.image = ''; paint(); } };
      f.onsubmit = async e => {
        e.preventDefault();
        const v = k => f.elements[k].value.trim(), m = f.querySelector('.msg'), btn = f.querySelector('.pri');
        const d = { section: v('section'), title: v('title'), body: v('body'), link: url(v('link')), name: v('name'), color: st.color };
        if (!d.title && !d.body && !d.link && !st.blob && !st.image) return m.textContent = '내용이나 사진, 링크 중 하나는 있어야 해요';
        if ([d.title, d.body, d.name].some(isBad)) return m.textContent = '바르고 고운 말로 다시 적어 주세요';
        localStorage.bl_name = d.name; btn.disabled = true; m.textContent = st.blob ? '사진 올리는 중...' : '';
        try {
          d.image = st.blob ? await upload(st.code, st.blob) : st.image;
          if (st.post) d.id = st.post.id;
          await LP.rpc('bl_post', { p_code: st.code, p_client: client, p_data: d });
          sheet.hidden = true; st.done && st.done();
        } catch (err) { m.textContent = msg(err); }
        btn.disabled = false;
      };
    }
    const f = sheet.querySelector('form'), p = opt.post || {};
    sheet.querySelector('#blT').textContent = opt.post ? '글 고치기' : '새 글';
    f.elements.section.innerHTML = opt.sections.map(s => `<option ${s === (p.section || opt.section) ? 'selected' : ''}>${esc(s)}</option>`).join('');
    f.elements.section.hidden = opt.sections.length < 2;
    f.elements.title.value = p.title || ''; f.elements.body.value = p.body || ''; f.elements.link.value = p.link || '';
    f.elements.name.value = opt.post ? p.name : (opt.name ?? localStorage.bl_name ?? '');
    f.querySelector('.msg').textContent = ''; f.querySelector('.pri').textContent = opt.post ? '고치기' : '올리기';
    paint(); sheet.hidden = false; setTimeout(() => f.elements.body.focus(), 50);
  }
  function paint() {
    const f = sheet.querySelector('form'), pv = f.querySelector('.bl-pv');
    f.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c === st.color));
    const src = st.blob ? URL.createObjectURL(st.blob) : imgUrl(st.image);
    pv.hidden = !src;
    pv.innerHTML = src ? `<img src="${src}" alt=""><button type="button" title="사진 빼기">✕</button>${st.blob ? `<small>${Math.round(st.blob.size / 1024)}KB로 줄였어요</small>` : ''}` : '';
  }
  const busy = () => (sheet && !sheet.hidden) || !!document.querySelector('.bl-lb') || (document.activeElement && (document.activeElement.matches('[data-secin]') || (document.activeElement.matches('[data-cmi]') && document.activeElement.value)));

  // 카드 안 공통 동작 (좋아요·댓글·사진·영상). 진행자 전용 동작은 o.extra 로
  function bind(el, o) {
    const run = async (act, id, t) => {
      const P = o.data().posts.find(p => p.id === id);
      if (act === 'jump') return el.querySelectorAll('.col')[t.dataset.i].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
      if (act === 'rsec') {
        const old = t.dataset.sec, i = document.createElement('input');
        i.value = old; i.maxLength = 60; i.className = 'secin'; i.setAttribute('data-secin', '');
        t.replaceWith(i); i.focus(); i.select();
        let done = false;
        const fin = async save => {
          if (done) return; done = true; i.onblur = null; i.blur();
          const v = i.value.trim();
          if (save && v && v !== old) { try { await o.extra('rsec', null, { from: old, to: v }); } catch (err) { LP.toast(msg(err), true); } }
          o.render(); o.reload();
        };
        i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); fin(true); } else if (e.key === 'Escape') fin(false); };
        i.onblur = () => fin(true);
        return;
      }
      if (act === 'img') return lightbox(`<img src="${esc(t.dataset.src)}" alt="">`);
      if (act === 'play') return lightbox(`<iframe class="${t.dataset.tall ? 'tall' : ''}" src="${esc(t.dataset.src)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`);
      if (act === 'add') return compose({ code: o.code(), sections: o.data().sections.length ? o.data().sections : [t.dataset.sec], section: t.dataset.sec, name: o.name, done: o.reload });
      if (act === 'cm') { opened.has(id) ? opened.delete(id) : opened.add(id); o.render(); if (opened.has(id)) el.querySelector(`[data-id="${id}"] [data-cmi]`)?.focus(); return; }
      try {
        if (act === 'like') await LP.rpc('bl_like', { p_code: o.code(), p_client: client, p_post: id });
        else if (act === 'csend') {
          const i = t.closest('.bl-cmrow').querySelector('input'), b = i.value.trim(); if (!b) return;
          if (isBad(b)) return LP.toast('바르고 고운 말로 다시 적어 주세요', true);
          i.value = ''; await LP.rpc('bl_comment', { p_code: o.code(), p_client: client, p_post: id, p_name: o.name ?? localStorage.bl_name ?? '', p_body: b });
        } else if (act === 'cdel') {
          const cid = t.closest('[data-cid]').dataset.cid;
          if (o.extra) await o.extra('cdel', cid); else await LP.rpc('bl_comment', { p_code: o.code(), p_client: client, p_post: id, p_name: '', p_body: '', p_id: cid });
        } else if (act === 'edit') return compose({ code: o.code(), sections: o.data().sections, post: P, done: o.reload });
        else if (act === 'del') { if (!confirm('이 글을 지울까요?')) return; await LP.rpc('bl_unpost', { p_code: o.code(), p_client: client, p_id: id }); }
        else if (o.extra) await o.extra(act, id, t, P);
        o.reload();
      } catch (err) { LP.toast(msg(err), true); }
    };
    el.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t || t.tagName === 'SELECT') return; run(t.dataset.act, t.closest('[data-id]')?.dataset.id, t); });
    el.addEventListener('change', async e => {
      const f = e.target.closest('input[data-secfile]');
      if (f) { const file = f.files[0]; f.value = ''; if (!file || !o.extra) return; LP.toast('사진 올리는 중...'); try { await o.extra('secimg', null, { sec: f.dataset.secfile, path: await upload(o.code(), await compress(file)) }); o.reload(); } catch (err) { LP.toast(msg(err), true); } return; }
      const t = e.target.closest('select[data-act]'); if (t) run(t.dataset.act, t.closest('[data-id]').dataset.id, t); });
    el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-cmi]')) { e.preventDefault(); run('csend', e.target.closest('[data-id]').dataset.id, e.target); } });
  }

  return { client, COLORS, isBad, imgUrl, media, card, board, compress, upload, compose, lightbox, busy, bind, msg, url };
})();
