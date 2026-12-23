/* 키노트 장표: 글 장표(title/body)를 1920×1080 무대에 큰 키워드 + 등장 애니메이션으로 그린다.
   body 첫 줄이 @로 시작하면 장면:
   @vs        → 줄마다 "숫자 | 제목 | 설명" 2개 (왼쪽은 흐리게, 오른쪽 강조)
   @count     → 줄마다 "숫자 | 단위 | 설명" (숫자 카운트업)
   @steps     → 줄마다 "제목 | 설명" (번호와 함께 차례로)
   @wheel     → 줄마다 단계 (가운데 회전하는 휠)
   @cloud     → 줄마다 키워드 하나, 워드클라우드로 하나씩 등장 (*키워드* 는 가장 크게 강조)
   @flow      → 줄마다 "제목 | 설명" (오른쪽으로 이어지는 화살표)
   @pyramid   → 줄마다 "제목 | 설명" (위가 꼭대기)
   @funnel    → 줄마다 "제목 | 설명" (위에서 아래로 좁아지는 깔때기)
   @matrix    → 4줄 "제목 | 설명" (2×2, 왼쪽 위부터)
   @venn      → 줄마다 원 이름 2~3개, 제목은 겹치는 가운데 글자
   @timeline  → 줄마다 "시점 | 제목 | 설명" (가로 시간선)
   @tree      → 4줄 "부위 | 제목 | 설명" 위에서부터 열매·가지·토양·뿌리 (뿌리부터 차례로 등장)
   @iceberg   → 줄마다 "제목 | 설명" (첫 줄은 물 위, 나머지는 물 아래로)
   @mountain · @road · @river · @wave · @cave → 줄마다 "제목 | 설명" (산은 아래에서 정상으로, 나머지는 왼쪽에서 오른쪽으로)
   @quote     → 제목이 인용문, 다음 줄은 출처
   @cover     → 표지 (제목 크게, 다음 줄은 부제·작은 글씨) · @cover center 는 가운데 정렬
   @part      → 파트 전환 (첫 줄 번호, 다음 줄 부제)
   그 외       → 제목은 크게, body 줄은 차례로 등장. *강조* 는 포인트 색 */
(() => {
  const css = `
.kn{position:absolute;inset:0;overflow:hidden;background:var(--kn-bg)}
.kn-stage{position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;color:var(--kn-fg);font-family:Pretendard,'Malgun Gothic',sans-serif;word-break:keep-all;letter-spacing:-.02em}
.kn[data-tone=navy]{--kn-bg:#1b2a4a;--kn-fg:#fff;--kn-dim:rgba(255,255,255,.55);--kn-ac:#E8A33D;--kn-card:rgba(255,255,255,.07)}
.kn[data-tone=act]{--kn-bg:var(--m-bg,#2997ff);--kn-fg:var(--m-fg,#fff);--kn-dim:var(--m-dim,#e6f2ff);--kn-ac:var(--m-ac,#fff);--kn-card:rgba(255,255,255,.2)}
.kn[data-tone=black]{--kn-bg:#000;--kn-fg:#f5f5f7;--kn-dim:rgba(245,245,247,.5);--kn-ac:var(--m-on,#2997ff);--kn-card:rgba(255,255,255,.08)}
.kn .sc{position:absolute;inset:0;padding:130px 170px;display:flex;flex-direction:column;justify-content:center}
.kn .wimg .sc{right:860px;padding-right:40px}
.kn .ph{position:absolute;right:130px;top:130px;bottom:130px;width:700px;display:flex;align-items:center;justify-content:center}
.kn .ph{aspect-ratio:auto;border-radius:0;overflow:visible;background:none;cursor:auto;border:0}.kn .ph img,.kn .phf img{width:auto;height:auto;max-width:100%;max-height:100%;border-radius:18px;object-fit:contain;display:block}
.kn .phf{position:absolute;inset:70px;display:flex;align-items:center;justify-content:center}
.kn .wimg.l .sc{left:860px;right:0;padding-left:40px;padding-right:170px}.kn .wimg.l .ph{right:auto;left:130px}
.kn .phb{position:absolute;inset:0}.kn .phb img{width:100%;height:100%;object-fit:cover;opacity:.42}
.kn .wbg .sc{text-shadow:0 4px 30px rgba(0,0,0,.6)}.kn .yt{display:block;width:100%;aspect-ratio:16/9;border:0;border-radius:18px;position:relative;overflow:hidden;background:#111}.kn .ph .yt img,.kn .phf .yt img,.kn .phb .yt img,.kn .yt img{width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;border-radius:0}.kn .yt i{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:120px;height:84px;border-radius:24px;background:rgba(255,0,0,.9);color:#fff;font-style:normal;font-size:44px;display:flex;align-items:center;justify-content:center}.kn .phf .yt{width:1671px;max-width:100%}.kn .phb .yt{width:100%;height:100%;aspect-ratio:auto;border-radius:0;opacity:.42;pointer-events:none}.kn .lkc{display:flex;flex-direction:column;gap:16px;padding:48px;border-radius:24px;background:#1c1c1e;border:2px solid #2c2c2e;color:#f5f5f7;text-decoration:none;max-width:100%;box-sizing:border-box}.kn .lkc b{font-size:48px}.kn .lkc span{font-size:26px;color:#2997ff;word-break:break-all;line-height:1.4}.kn .phb .lkc{display:none}
.kn .actr .sc:not(.whl){align-items:center;text-align:center}.kn .argt .sc:not(.whl){align-items:flex-end;text-align:right}.kn .argt .cover .eb,.kn .argt .part .eb{align-self:flex-end}.kn .actr .cover .eb,.kn .actr .part .eb{align-self:center}
.kn em{font-style:normal;color:var(--kn-ac)}.kn[data-tone=act] p em{font-weight:800}
.kn .a,.kn .z,.kn .f{opacity:0;animation:kn-fade var(--du,.7s) ease forwards;animation-delay:calc(var(--i,0)*var(--gp,.3s) + .1s)}
.kn[data-spd=fast]{--du:.35s;--gp:.15s}.kn[data-spd=slow]{--du:1.2s;--gp:.6s}
.kn[data-fx=cut] :is(.a,.z,.f){animation-duration:.01s}.kn[data-fx=up] :is(.a,.z,.f){animation-name:kn-up}.kn[data-fx=zoom] :is(.a,.z,.f){animation-name:kn-zoom}.kn[data-fx=wipe] :is(.a,.z,.f){animation-name:kn-wipe}
@keyframes kn-up{from{opacity:0;translate:var(--px,0px) calc(var(--py,0px) + 70px)}to{opacity:1;translate:var(--px,0px) var(--py,0px)}}
.kn [data-mv]{translate:var(--px,0px) var(--py,0px)}
@keyframes kn-zoom{from{opacity:0;scale:.75}to{opacity:1;scale:1}}
@keyframes kn-wipe{from{opacity:1;clip-path:inset(-10% 110% -10% -10%)}to{opacity:1;clip-path:inset(-10%)}}
@keyframes kn-fade{to{opacity:1}}
.kn .key h1{font-size:150px;font-weight:800;line-height:1.12;margin:0}
.kn .key h1.l{font-size:112px}
.kn .key p{font-size:46px;line-height:1.5;margin:46px 0 0;color:var(--kn-dim);font-weight:500}
.kn .key p + p{margin-top:18px}
.kn .cover .eb,.kn .part .eb{font-size:34px;font-weight:700;letter-spacing:.18em;color:var(--kn-ac)}
.kn .cover h1{font-size:136px;font-weight:800;line-height:1.12;margin:30px 0 0}
.kn .cover p{font-size:40px;color:var(--kn-dim);margin:50px 0 0}
.kn .cover.ctr{align-items:center;justify-content:center;text-align:center}.kn .cover.ctr h1{font-size:180px}
.kn .part{--kn-ac:var(--m-lt,#2997ff);background:#f5f5f7;color:#111;justify-content:flex-end;padding-bottom:150px}
.kn .part .eb{font-size:34px;font-weight:700;letter-spacing:.24em;color:#111;opacity:.45;margin-bottom:auto}
.kn .part .n{font-size:420px;font-weight:800;line-height:.8;color:var(--kn-ac);letter-spacing:-.04em;font-variant-numeric:tabular-nums}
.kn .part h1{font-size:130px;font-weight:800;margin:50px 0 0;color:#111}
.kn .part p{font-size:44px;color:#555;margin:28px 0 0}
.kn .pg{position:absolute;right:70px;bottom:44px;font-size:26px;font-weight:600;color:var(--kn-dim);font-variant-numeric:tabular-nums;letter-spacing:.04em}
.kn .part ~ .pg{color:rgba(0,0,0,.4)}
.kn .quote{align-items:flex-start}
.kn .quote .m{font-family:Georgia,'Times New Roman',serif;font-size:340px;line-height:.75;color:var(--kn-ac);font-weight:700;height:170px}
.kn .quote h1{font-size:108px;font-weight:800;line-height:1.25;margin:40px 0 0}
.kn .quote p{font-size:40px;color:var(--kn-dim);margin:60px 0 0}
.kn .hd{font-size:60px;font-weight:800;margin:0 0 70px}
.kn .vs .kn-row{display:grid;grid-template-columns:1fr 1fr;gap:60px}
.kn .vs .c{background:var(--kn-card);border-radius:36px;padding:60px 70px}
.kn .vs .c b{display:block;font-size:260px;font-weight:800;line-height:1;color:var(--kn-dim);font-variant-numeric:tabular-nums}
.kn .vs .c.hi b{color:var(--kn-ac)}
.kn .vs .c h2{font-size:56px;margin:30px 0 0}.kn .vs .c p{font-size:36px;color:var(--kn-dim);margin:18px 0 0;line-height:1.45}
.kn .cnt .kn-row{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:50px}
.kn .cnt .c{min-width:0}.kn .cnt .c b{font-size:190px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums;color:var(--kn-ac)}
.kn .cnt .c small{font-size:60px;font-weight:700;margin-left:10px}
.kn .cnt .c p{font-size:44px;font-weight:600;margin:24px 0 0;color:var(--kn-dim)}
.kn .stp .kn-row{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:46px}
.kn .stp .c{border-top:6px solid var(--kn-ac);padding-top:40px}
.kn .stp .c i{font-style:normal;font-size:110px;font-weight:200;color:var(--kn-ac);line-height:1}
.kn .stp .c h2{font-size:76px;font-weight:800;margin:24px 0 0}
.kn .stp .kn-row[style*='--n:4'] h2,.kn .stp .kn-row[style*='--n:5'] h2{font-size:58px}.kn .stp .kn-row[style*='--n:5'] .c i{font-size:84px}
.kn .stp .c p{font-size:36px;color:var(--kn-dim);margin:20px 0 0;line-height:1.45}
.kn .whl{flex-direction:row;align-items:center;gap:110px}
.kn .whl .w{position:relative;width:620px;height:620px;flex:none}
.kn .whl svg{position:absolute;inset:0;animation:kn-spin 30s linear infinite}
.kn .whl .core{position:absolute;inset:170px;border-radius:50%;background:var(--kn-ac);color:var(--kn-bg);display:flex;align-items:center;justify-content:center;text-align:center;font-size:64px;font-weight:800;line-height:1.1}
@keyframes kn-spin{to{transform:rotate(360deg)}}
.kn .whl ol{list-style:none;margin:0;padding:0;flex:1}
.kn .whl li{display:flex;gap:34px;align-items:baseline;margin:0 0 44px}
.kn .whl li i{font-style:normal;font-size:64px;font-weight:200;color:var(--kn-ac);width:60px}
.kn .whl li span{font-size:50px;font-weight:700;line-height:1.3}
.kn .cld{align-items:center;justify-content:center;text-align:center}
.kn .cld .hd{margin:0 0 50px}
.kn .cld .ws{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:26px 64px;max-width:1500px}
.kn .cld .ws span{font-weight:800;line-height:1.1;white-space:nowrap}
.kn .flw .kn-row{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:10px}
.kn .flw .ar{position:relative;height:250px;display:flex;flex-direction:column;justify-content:center;padding:0 70px 0 96px;color:var(--kn-fg)}
.kn .flw .c:first-child .ar{padding-left:50px}
.kn .flw .ar::before{content:'';position:absolute;inset:0;background:var(--kn-ac);opacity:var(--o);clip-path:polygon(0 0,calc(100% - 60px) 0,100% 50%,calc(100% - 60px) 100%,0 100%,60px 50%);z-index:-1}
.kn .flw .c:first-child .ar::before{clip-path:polygon(0 0,calc(100% - 60px) 0,100% 50%,calc(100% - 60px) 100%,0 100%)}
.kn .flw .ar{z-index:0}.kn .flw .ar i{font-style:normal;font-size:30px;font-weight:700;opacity:.75}
.kn .flw .ar h2{font-size:56px;font-weight:800;margin:6px 0 0;line-height:1.15}.kn .flw .kn-row[style*='--n:5'] .ar h2{font-size:44px}
.kn .flw .c p{font-size:34px;color:var(--kn-dim);margin:34px 20px 0 30px;line-height:1.45}
.kn .pyr .kn-row,.kn .fnl .kn-row{display:flex;flex-direction:column;gap:12px}
.kn .pyr .r,.kn .fnl .r{display:grid;grid-template-columns:var(--w) 1fr;gap:70px;align-items:center;height:var(--h)}
.kn .pyr .sh,.kn .fnl .sh{height:100%;position:relative;display:flex;align-items:center;justify-content:center}
.kn .pyr .sh::before,.kn .fnl .sh::before{content:'';position:absolute;inset:0;background:var(--kn-ac);opacity:var(--o);clip-path:var(--cp)}
.kn .fnl .sh b{position:relative;font-size:48px;font-weight:800}.kn .pyr .sh b{position:relative;font-size:40px;font-weight:200;align-self:flex-end;margin-bottom:6px}
.kn .pyr .t h2{font-size:54px;font-weight:800;margin:0}.kn .pyr .t p,.kn .fnl .t p{font-size:34px;color:var(--kn-dim);margin:10px 0 0;line-height:1.4}.kn .fnl .t p{font-size:38px;margin:0}
.kn .mtx .kn-row{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:24px;flex:1;min-height:0;max-height:640px}
.kn .mtx .c{background:var(--kn-card);border-radius:30px;padding:46px 56px;display:flex;flex-direction:column;justify-content:center}
.kn .mtx .c i{font-style:normal;font-size:28px;font-weight:700;color:var(--kn-ac);letter-spacing:.1em}
.kn .mtx .c h2{font-size:60px;font-weight:800;margin:10px 0 0}.kn .mtx .c p{font-size:34px;color:var(--kn-dim);margin:14px 0 0;line-height:1.45}
.kn .vnn{align-items:center}.kn .vnn .hd{margin:0 0 10px}
.kn .vnn .v{position:relative;width:980px;height:800px}
.kn .vnn .o{position:absolute;border-radius:50%;background:color-mix(in srgb,var(--kn-ac) 24%,transparent);border:3px solid var(--kn-ac)}
.kn .vnn .lb{position:absolute;transform:translate(-50%,-50%);font-size:54px;font-weight:800;text-align:center;width:340px;line-height:1.2}
.kn .vnn .lb small{display:block;font-size:32px;font-weight:500;color:var(--kn-dim);margin-top:10px;line-height:1.35}
.kn .vnn .ct{position:absolute;transform:translate(-50%,-50%);font-size:46px;font-weight:800;color:var(--kn-fg);text-align:center;width:260px;line-height:1.15}
.kn .tml .kn-row{display:grid;grid-template-columns:repeat(var(--n),1fr);gap:40px;position:relative;padding-top:80px}
.kn .tml .kn-row::before{content:'';position:absolute;left:0;right:0;top:18px;height:4px;background:var(--kn-dim);opacity:.6}
.kn .tml .c{position:relative}.kn .tml .c::before{content:'';position:absolute;left:0;top:-80px;width:40px;height:40px;border-radius:50%;background:var(--kn-ac);box-shadow:0 0 0 10px var(--kn-bg)}
.kn .tml .c b{display:block;font-size:64px;font-weight:800;color:var(--kn-ac);line-height:1}
.kn .tml .c h2{font-size:50px;font-weight:800;margin:22px 0 0}.kn .tml .c p{font-size:32px;color:var(--kn-dim);margin:14px 0 0;line-height:1.45}
.kn .hf{position:absolute;left:70px;font-size:26px;font-weight:600;color:var(--kn-dim);letter-spacing:.02em;max-width:1400px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.kn .hf.t{top:40px}.kn .hf.b{bottom:44px}.kn .hf.t.r{left:auto;right:70px}
.kn .tre{padding:0}.kn .tre svg{position:absolute;left:150px;top:110px;width:640px;height:860px}
.kn .tre .hd{position:absolute;left:900px;top:96px;margin:0}
.kn .tre .lb{position:absolute;left:900px;right:120px;transform:translateY(-50%)}
.kn .tre .lb small{display:block;font-size:28px;font-weight:700;letter-spacing:.12em;color:var(--kn-ac)}
.kn .tre .lb h2{font-size:58px;font-weight:800;margin:4px 0 0;line-height:1.15}.kn .tre .lb p{font-size:32px;color:var(--kn-dim);margin:8px 0 0;line-height:1.4}
.kn .tre .ln{position:absolute;height:0;border-top:3px dashed var(--kn-dim);opacity:.5}
.kn .met{padding:0}.kn .met>svg,.kn .met>.z>svg{position:absolute;left:0;top:0;width:1920px;height:1080px}
.kn .met .hd{position:absolute;left:120px;top:92px;margin:0;max-width:1500px}.kn .met.iceberg .hd{left:1000px;max-width:800px}
.kn .met .lb{position:absolute;text-align:center;transform:translate(-50%,-50%)}.kn .met .lb.up{transform:translate(-50%,-100%)}.kn .met .lb.dn{transform:translate(-50%,0)}.kn .met .lb.sd{transform:translate(0,-50%);text-align:left}
.kn .met .lb h2{font-size:46px;font-weight:800;margin:0;line-height:1.2}.kn .met .lb p{font-size:30px;color:var(--kn-dim);margin:8px 0 0;line-height:1.35}
.kn .met .pt{position:absolute;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:var(--kn-ac);border:6px solid #fff;box-sizing:border-box}
.kn .bar{position:absolute;left:0;bottom:0;height:8px;background:var(--kn-ac);transition:width .6s ease}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const em = t => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>').replace(/\n/g, '<br>');
  const parts = l => l.split('|').map(x => x.trim());

  // 메타포 그림: 항목 수(n)에 맞춰 그림(svg)과 글자 자리(at)를 정한다. 그라데이션은 여러 장표가 한 화면에 있을 때 깨져서 쓰지 않는다
  const Q = v => Math.round(v * 10) / 10, seq = n => [...Array(n).keys()];
  const line = (f, a, b, st = 12) => { const o = []; for (let x = a; x <= b; x += st) o.push(`${x},${Q(f(x))}`); return o; };
  const MET = {
    iceberg: n => ({ svg: `<rect y="400" width="1920" height="680" fill="#0f4c75" opacity=".55"/><rect y="700" width="1920" height="380" fill="#08263f" opacity=".5"/>
<path d="M330 400 L400 285 L455 305 L530 165 L600 240 L640 225 L735 400 Z" fill="#f4fbff"/><path d="M530 165 L600 240 L640 225 L735 400 L560 400 L590 300 Z" fill="#cfe6f3"/>
<path d="M330 400 L735 400 L850 520 L800 690 L700 850 L560 1010 L470 930 L330 800 L230 610 L250 480 Z" fill="#7fb8d8" opacity=".85"/><path d="M735 400 L850 520 L800 690 L700 850 L560 1010 L600 760 L560 560 L600 400 Z" fill="#4f90b8" opacity=".7"/><path d="M330 400 L250 480 L230 610 L380 560 L430 400 Z" fill="#a9d3ea" opacity=".6"/>
<path d="M0 400 ${seq(16).map(k => `q30 -14 60 0 t60 0`).join(' ')}" fill="none" stroke="#bfe4f7" stroke-width="5"/>`,
      at: seq(n).map(k => ({ x: 1000, y: k ? 400 + 620 * (k - .5) / Math.max(1, n - 1) + 10 : 305, w: 800, c: 'sd' })) }),
    mountain: n => { const P = k => { const t = n > 1 ? k / (n - 1) : 1; return [Q(330 + 990 * t), Q(910 - 660 * t)]; };
      const tr = seq(n).map(P);
      return { svg: `<path d="M0 1080 L0 800 L230 610 L420 760 L640 560 L900 800 L1200 1080 Z" fill="#33485f" opacity=".5"/><path d="M1300 1080 L1620 520 L1760 640 L1920 470 L1920 1080 Z" fill="#33485f" opacity=".5"/>
<path d="M60 1080 L330 910 L1320 250 L1920 940 L1920 1080 Z" fill="#26394e"/><path d="M1320 250 L1222 315 L1262 335 L1305 305 L1345 345 L1392 333 Z" fill="#eef6fb"/>
<polyline points="60,1080 ${tr.map(p => p.join()).join(' ')}" fill="none" stroke="var(--kn-ac)" stroke-width="7" stroke-dasharray="4 18" stroke-linecap="round"/><path d="M1320 250 V140" stroke="#fff" stroke-width="7" stroke-linecap="round"/><path d="M1323 142 L1400 168 L1323 196 Z" fill="var(--kn-ac)"/>`,
        at: tr.map(([x, y], k) => ({ x: x + (k === n - 1 ? 110 : 60), y: k === n - 1 ? y - 40 : y + 20, w: k === n - 1 ? 450 : 620, c: 'sd', dot: [x, y] })) }; },
    road: n => { const w = 1680 / n, f = x => 640 + 85 * Math.cos(Math.PI * (x - 120 - w / 2) / w), hw = x => 44 + 6 * Math.sin(x / 37) + 4 * Math.sin(x / 13), band = (a, b) => line(x => f(x) - a(x), -40, 1960).concat(line(x => f(x) + b(x), -40, 1960).reverse()).join(' ');
      const pine = (x, y, k, c) => `<g transform="translate(${Q(x)} ${Q(y)}) scale(${k})" fill="${c}"><rect x="-6" y="-26" width="12" height="28" fill="#6b4a2f"/><path d="M0 -150 L34 -88 H-34 Z M0 -118 L44 -54 H-44 Z M0 -84 L54 -18 H-54 Z"/></g>`;
      const rock = (x, y, k) => `<path transform="translate(${Q(x)} ${Q(y)}) scale(${k})" d="M-26 0 L-18 -20 L2 -28 L22 -16 L28 0 Z" fill="#7d8791"/>`;
      // 글자가 없는 쪽(굽이 안쪽)에 나무와 바위를 세운다. 길이 낮으면 길 위쪽, 높으면 길 아래쪽
      const wood = seq(n).map(k => { const x = 120 + w * (k + .5), up = k % 2, y = up ? f(x) + 215 : f(x) - 66; return pine(x - 62, y, .8, '#2f6b4a') + pine(x + 58, y + 6, .68, '#2a5f43') + pine(x - 4, y + 14, 1, '#3a7d57') + rock(x + 96, y + 14, .8); }).join('');
      const step = line(f, 0, 1920, 40).map((p, k) => { const [x, y] = p.split(',').map(Number), a = Math.atan2(f(x + 1) - f(x - 1), 2), o = k % 2 ? 13 : -13; return `<ellipse cx="${Q(x - Math.sin(a) * o)}" cy="${Q(y + Math.cos(a) * o)}" rx="11" ry="5.5" transform="rotate(${Q(a * 57.3)} ${Q(x - Math.sin(a) * o)} ${Q(y + Math.cos(a) * o)})"/>`; }).join('');
      return { svg: `<path d="M0 760 L0 470 L170 330 L300 430 L480 270 L690 450 L860 350 L1040 470 L1270 260 L1460 420 L1610 320 L1800 450 L1920 370 V760 Z" fill="#22364a" opacity=".6"/><path d="M480 270 L438 307 L470 322 L492 304 L522 306 Z M1270 260 L1228 298 L1262 312 L1284 296 L1311 295 Z" fill="#dfeaf2" opacity=".75"/>
<polygon points="${line(x => f(x) - 78 - 12 * Math.sin(x / 90), -40, 1960).join(' ')} 1960,1080 -40,1080" fill="#1c3a2e"/><polygon points="${band(x => hw(x) + 8, x => hw(x + 50) + 10)}" fill="#6f5436"/><polygon points="${band(hw, x => hw(x + 50))}" fill="#b98f5f"/><g fill="#7a5a38" opacity=".75">${step}</g>${wood}`,
        at: seq(n).map(k => { const x = Q(120 + w * (k + .5)), y = Q(f(x)), up = k % 2; return { x, y: up ? y - 85 : y + 80, w: Q(Math.min(n < 3 ? 620 : 560, w * 1.7, 2 * Math.min(x - 40, 1880 - x))), c: up ? 'up' : 'dn', dot: [x, y] }; }) }; },
    river: n => { const w = 1500 / n, u = x => Math.max(0, Math.min(1, x / 1700)), c = x => 440 + 250 * u(x) + (26 + 24 * u(x)) * Math.sin(x / 150), h = x => 12 + 66 * u(x) + (x > 1700 ? Math.pow((x - 1700) / 220, 2) * 380 : 0);
      const up = line(x => c(x) - h(x), 130, 1930), dn = line(x => c(x) + h(x), 130, 1930).reverse(), fl = (o, d) => `<polyline points="${line(x => c(x) + h(x) * o, 260 + d, 1900).join(' ')}" fill="none" stroke="#bfe6fb" stroke-width="4" stroke-dasharray="70 ${150 + d}" stroke-linecap="round" opacity=".7"/>`;
      return { svg: `<path d="M-20 485 L70 320 L125 385 L190 285 L310 485 Z" fill="#3d5468"/><path d="M190 285 L162 332 L190 350 L217 330 Z" fill="#eef6fb"/><polygon points="${up.concat(dn).join(' ')}" fill="#2f86c1"/>${fl(-.45, 0)}${fl(.4, 90)}`,
        at: seq(n).map(k => { const x = Q(170 + w * (k + .5)), a = k % 2, y = Q(c(x)), W = Q(Math.min(540, w * 1.7, 2 * (x - 50), 2 * (1740 - x))), near = seq(9).map(j => x + (j - 4) * W / 9);
        return { x, y: Q(a ? Math.min(...near.map(v => c(v) - h(v))) - 26 : Math.max(...near.map(v => c(v) + h(v))) + 26), w: W, c: a ? 'up' : 'dn', dot: [x, y] }; }) }; },
    wave: n => { const w = 1720 / n, W = Math.min(w * .92, 420), H = k => n > 1 ? 150 + 260 * k / (n - 1) : 380, B = 900;
      const one = k => { const x0 = 100 + w * k + (w - W) / 2 - W * .08, h = H(k), X = a => Q(x0 + a * W), Y = a => Q(B - h + a * h);
        return `<path d="M${X(-.12)} ${B + 4} C${X(.3)} ${B} ${X(.36)} ${Y(0)} ${X(.74)} ${Y(0)} C${X(.96)} ${Y(0)} ${X(1.06)} ${Y(.2)} ${X(1)} ${Y(.42)} C${X(.95)} ${Y(.24)} ${X(.8)} ${Y(.22)} ${X(.74)} ${Y(.42)} C${X(.66)} ${Y(.68)} ${X(.85)} ${Y(.96)} ${X(1.2)} ${B + 4} Z" fill="#2f86c1" opacity="${Q(.55 + .45 * (k + 1) / n)}"/><path d="M${X(.3)} ${Y(.42)} C${X(.42)} ${Y(.1)} ${X(.6)} ${Y(0)} ${X(.74)} ${Y(0)} C${X(.96)} ${Y(0)} ${X(1.06)} ${Y(.2)} ${X(1)} ${Y(.42)}" fill="none" stroke="#e9f7ff" stroke-width="9" stroke-linecap="round"/>`; };
      return { svg: `${seq(n).map(one).join('')}<rect y="${B}" width="1920" height="180" fill="#2f86c1"/><rect y="980" width="1920" height="100" fill="#1d5f91"/><path d="M0 948 ${seq(16).map(() => 'q30 -14 60 0 t60 0').join(' ')}" fill="none" stroke="#bfe6fb" stroke-width="4" opacity=".7"/>`,
        at: seq(n).map(k => ({ x: Q(100 + w * (k + .5)), y: Q(B - H(k) - 34), w: Q(Math.min(520, w - 24)), c: 'up' })) }; },
    cave: n => { const w = 1560 / n, top = x => 320 + 26 * Math.sin(x / 130) + 14 * Math.sin(x / 47), bot = x => 890 + 18 * Math.sin(x / 160 + 1) + 8 * Math.sin(x / 41);
      const tip = [90, 330, 560, 800, 1040, 1280, 1500], T0 = tip.map((x, k) => `<path d="M${x - 26} ${Q(top(x) - 24)} L${x} ${Q(top(x) + 46 + k % 3 * 18)} L${x + 26} ${Q(top(x) - 24)} Z" fill="#4a4038"/>`).join('');
      const fire = x => { const y = Q(bot(x)); return `<path d="M${x} ${y} V${y - 74}" stroke="#8a5a3b" stroke-width="11" stroke-linecap="round"/><path d="M${x} ${y - 142} C${x + 34} ${y - 106} ${x + 24} ${y - 72} ${x} ${y - 70} C${x - 24} ${y - 72} ${x - 34} ${y - 106} ${x} ${y - 142} Z" fill="#f29a2e"/><path d="M${x} ${y - 116} C${x + 15} ${y - 98} ${x + 11} ${y - 78} ${x} ${y - 76} C${x - 11} ${y - 78} ${x - 15} ${y - 98} ${x} ${y - 116} Z" fill="#ffe08a"/>`; };
      return { svg: `<rect width="1920" height="1080" fill="#4a4038"/><polygon points="${line(top, 0, 1920).concat(line(bot, 0, 1920).reverse()).join(' ')}" fill="#14110f"/>
<ellipse cx="1930" cy="605" rx="330" ry="275" fill="#ffe9b0" opacity=".12"/><ellipse cx="1930" cy="605" rx="215" ry="245" fill="#ffe9b0" opacity=".3"/><ellipse cx="1930" cy="605" rx="120" ry="215" fill="#fff6dc"/>${T0}${seq(n).map(k => fire(Q(90 + w * (k + .5)))).join('')}`,
        at: seq(n).map(k => ({ x: Q(90 + w * (k + .5)), y: 575, w: Q(Math.min(560, w - 40)) })) }; },
  };
  Object.entries({ iceberg: 5, mountain: 5, road: 6, river: 5, wave: 5, cave: 4 }).forEach(([k, v]) => MET[k].max = v);

  function html(s) {
    const lines = String(s.body || '').split('\n').map(x => x.trim()).filter(Boolean);
    const mode = lines[0] && lines[0][0] === '@' ? lines.shift().slice(1).trim().toLowerCase() : '';
    const T = em(s.title || '');
    let i = 0; const d = () => `style="--i:${i++}"`;
    if (mode === 'cover' || mode === 'cover center') return `<div class="sc cover${mode.endsWith('center') ? ' ctr' : ''}"><div class="eb a" ${d()}>${em(lines[0] || '')}</div><h1 class="z" ${d()}>${T}</h1>${lines.slice(1).map(l => `<p class="a" ${d()}>${em(l)}</p>`).join('')}</div>`;
    if (mode === 'part') return `<div class="sc part"><div class="eb">PART</div><div class="n z" ${d()}>${esc(lines[0] || '')}</div><h1 class="a" ${d()}>${T}</h1>${lines.slice(1).map(l => `<p class="a" ${d()}>${em(l)}</p>`).join('')}</div>`;
    if (mode === 'quote') return `<div class="sc quote"><div class="m f" ${d()}>“</div><h1 class="a" ${d()}>${T}</h1>${lines.map(l => `<p class="a" ${d()}>${em(l)}</p>`).join('')}</div>`;
    if (mode === 'vs') { const r = lines.slice(0, 2).map(parts);
      return `<div class="sc vs">${T ? `<div class="hd a" ${d()}>${T}</div>` : ''}<div class="kn-row">${r.map((c, k) => `<div class="c ${k ? 'hi' : ''} a" ${d()}><b data-n="${esc(c[0])}">${esc(c[0])}</b><h2>${em(c[1] || '')}</h2><p>${em(c[2] || '')}</p></div>`).join('')}</div></div>`; }
    if (mode === 'count') { const r = lines.map(parts);
      return `<div class="sc cnt">${T ? `<div class="hd a" ${d()}>${T}</div>` : ''}<div class="kn-row" style="--n:${r.length}">${r.map(c => `<div class="c a" ${d()}><b data-n="${esc(c[0])}">${esc(c[0])}</b><small>${esc(c[1] || '')}</small><p>${em(c[2] || '')}</p></div>`).join('')}</div></div>`; }
    if (mode === 'steps') { const r = lines.map(parts);
      return `<div class="sc stp">${T ? `<div class="hd a" ${d()}>${T}</div>` : ''}<div class="kn-row" style="--n:${r.length}">${r.map((c, k) => `<div class="c a" ${d()}><i>${k + 1}</i><h2>${em(c[0])}</h2><p>${em(c[1] || '')}</p></div>`).join('')}</div></div>`; }
    if (mode === 'cloud') {
      const sz = [150, 96, 120, 84, 132, 104, 90, 116, 80, 140], col = ['var(--kn-fg)', 'var(--kn-dim)', 'var(--kn-ac)'];
      const order = lines.map((l, k) => k).sort((a, b) => ((a * 7 + 3) % 11) - ((b * 7 + 3) % 11));
      return `<div class="sc cld">${T ? `<div class="hd a" ${d()}>${T}</div>` : ''}<div class="ws">${order.map((k, n) => { const hi = /^\*.*\*$/.test(lines[k]);
        return `<span class="a" data-k="${k}" style="--i:${n + (T ? 1 : 0)};font-size:${hi ? 170 : sz[k % sz.length]}px;color:${hi ? col[2] : col[k % 2]}">${esc(lines[k].replace(/\*/g, ''))}</span>`; }).join('')}</div></div>`;
    }
    if (mode === 'wheel') {
      const seg = [0, 1, 2, 3].map(k => { const a = k * 90 - 90 + 8, b = a + 74, R = 290, r = 230, p = (an, rr) => `${310 + rr * Math.cos(an * Math.PI / 180)},${310 + rr * Math.sin(an * Math.PI / 180)}`;
        return `<path d="M${p(a, R)} A${R},${R} 0 0 1 ${p(b, R)} L${p(b, r)} A${r},${r} 0 0 0 ${p(a, r)} Z" fill="var(--kn-ac)" opacity="${0.35 + k * 0.2}"/>`; }).join('');
      return `<div class="sc whl"><div class="w z" ${d()}><svg viewBox="0 0 620 620">${seg}</svg><div class="core">${T}</div></div><ol>${lines.map((l, k) => `<li class="a" ${d()}><i>${k + 1}</i><span>${em(l)}</span></li>`).join('')}</ol></div>`;
    }
    if (mode === 'flow') { const r = lines.slice(0, 5).map(parts), n = r.length;
      return `<div class="sc flw">${T ? `<div class="hd a" ${d()}>${T}</div>` : ''}<div class="kn-row" style="--n:${n}">${r.map((c, k) => `<div class="c a" ${d()}><div class="ar" style="--o:${(0.3 + 0.7 * k / Math.max(1, n - 1)).toFixed(2)}"><i>${String(k + 1).padStart(2, '0')}</i><h2>${em(c[0])}</h2></div>${c[1] ? `<p>${em(c[1])}</p>` : ''}</div>`).join('')}</div></div>`; }
    if (mode === 'pyramid' || mode === 'funnel') { const r = lines.slice(0, 5).map(parts), n = r.length, py = mode === 'pyramid', H = Math.floor((py ? 700 : 640) / n) - 12;
      const pc = v => (v * 100).toFixed(1) + '%';
      return `<div class="sc ${py ? 'pyr' : 'fnl'}">${T ? `<div class="hd a" ${d()}>${T}</div>` : ''}<div class="kn-row">${r.map((c, k) => {
        const a = py ? k / n : 1 - 0.62 * k / n, b = py ? (k + 1) / n : 1 - 0.62 * (k + 1) / n, cp = `polygon(${pc((1 - a) / 2)} 0,${pc((1 + a) / 2)} 0,${pc((1 + b) / 2)} 100%,${pc((1 - b) / 2)} 100%)`;
        const o = (py ? 0.35 + 0.65 * k / Math.max(1, n - 1) : 1 - 0.6 * k / Math.max(1, n - 1)).toFixed(2);
        return `<div class="r a" style="--i:${i++};--w:${py ? 760 : 900}px;--h:${H}px"><div class="sh" style="--cp:${cp};--o:${o}">${py ? '' : `<b>${em(c[0])}</b>`}</div><div class="t">${py ? `<h2>${em(c[0])}</h2>${c[1] ? `<p>${em(c[1])}</p>` : ''}` : `<p>${em(c[1] || '')}</p>`}</div></div>`; }).join('')}</div></div>`; }
    if (mode === 'matrix') { const r = lines.slice(0, 4).map(parts);
      return `<div class="sc mtx">${T ? `<div class="hd a" ${d()} style="margin-bottom:40px">${T}</div>` : ''}<div class="kn-row">${r.map((c, k) => `<div class="c a" ${d()}><i>${['A', 'B', 'C', 'D'][k]}</i><h2>${em(c[0])}</h2>${c[1] ? `<p>${em(c[1])}</p>` : ''}</div>`).join('')}</div></div>`; }
    if (mode === 'venn') { const r = lines.slice(0, 3).map(parts), three = r.length > 2;
      const C = three ? [[490, 270], [350, 500], [630, 500]] : [[320, 400], [660, 400]], R = three ? 240 : 330;
      const mx = C.reduce((a, c) => a + c[0], 0) / C.length, my = C.reduce((a, c) => a + c[1], 0) / C.length;
      return `<div class="sc vnn"><div class="v">${r.map((t, k) => { const [x, y] = C[k], dx = x - mx, dy = y - my, L = Math.hypot(dx, dy) || 1;
        return `<div class="o z" style="left:${x - R}px;top:${y - R}px;width:${2 * R}px;height:${2 * R}px;--i:${k}"></div><div class="lb a" style="--i:${k + 0.5};left:${x + dx / L * R * (three ? 0.5 : 0.52)}px;top:${y + dy / L * R * 0.5}px"><span>${em(t[0])}</span>${t[1] ? `<small>${em(t[1]).replace(/ · /g, '<br>')}</small>` : ''}</div>`; }).join('')}${T ? `<div class="ct a" style="--i:${r.length + 0.5};left:${mx}px;top:${my}px">${T}</div>` : ''}</div></div>`; }
    if (mode === 'timeline') { const r = lines.slice(0, 6).map(parts);
      return `<div class="sc tml">${T ? `<div class="hd a" ${d()}>${T}</div>` : ''}<div class="kn-row" style="--n:${r.length}">${r.map(c => `<div class="c a" ${d()}><b>${esc(c[0])}</b><h2>${em(c[1] || '')}</h2>${c[2] ? `<p>${em(c[2])}</p>` : ''}</div>`).join('')}</div></div>`; }
    if (mode === 'tree') { const r = lines.slice(0, 4).map(parts), A = [[175, 470], [390, 395], [605, 645], [815, 345]];
      const svg = `<svg viewBox="0 0 640 860"><rect x="0" y="598" width="640" height="262" rx="20" fill="#6b4a2f" opacity=".28"/><rect x="0" y="592" width="640" height="12" rx="6" fill="#6b4a2f"/>
<g stroke="#8a5a3b" stroke-width="11" stroke-linecap="round" fill="none"><path d="M330 600 C330 680 250 700 200 790"/><path d="M330 600 C340 690 420 700 470 800"/><path d="M330 600 L330 830"/><path d="M305 608 C260 650 180 660 110 700"/><path d="M355 608 C400 650 480 660 550 700"/></g>
<path d="M285 598 L300 380 L245 318 L262 306 L316 362 L320 290 L342 290 L346 362 L398 306 L414 318 L362 380 L377 598 Z" fill="#8a5a3b"/>
<g fill="#3f8a4f"><circle cx="320" cy="205" r="150"/><circle cx="195" cy="255" r="112"/><circle cx="445" cy="255" r="112"/></g><g fill="#5aa86a"><circle cx="255" cy="140" r="100"/><circle cx="390" cy="140" r="100"/><circle cx="320" cy="250" r="96"/></g>
<g fill="#E8A33D"><circle cx="225" cy="205" r="16"/><circle cx="385" cy="160" r="16"/><circle cx="455" cy="285" r="16"/><circle cx="300" cy="300" r="16"/><circle cx="170" cy="305" r="16"/><circle cx="315" cy="105" r="16"/></g></svg>`;
      const n = r.length; i = 1;
      return `<div class="sc tre"><div class="z" style="--i:0">${svg}</div>${T ? `<div class="hd a" style="--i:0">${T}</div>` : ''}${r.map((c, k) => { const [y, x] = A[k], o = n - k;
        return `<div class="ln a" style="--i:${o};left:${150 + x}px;width:${880 - 150 - x - 10}px;top:${110 + y}px"></div><div class="lb a" style="--i:${o};top:${110 + y}px">${c[0] ? `<small>${esc(c[0])}</small>` : ''}<h2>${em(c[1] || '')}</h2>${c[2] ? `<p>${em(c[2])}</p>` : ''}</div>`; }).join('')}</div>`; }
    if (MET[mode]) { const r = lines.slice(0, MET[mode].max).map(parts), n = Math.max(1, r.length), g = MET[mode](n); i = 1;
      return `<div class="sc met ${mode}"><div class="z" style="--i:0"><svg viewBox="0 0 1920 1080">${g.svg}</svg></div>${T ? `<div class="hd a" style="--i:0">${T}</div>` : ''}${r.map((c, k) => { const p = g.at[k];
        return `${p.dot ? `<div class="pt a" style="--i:${i};left:${p.dot[0]}px;top:${p.dot[1]}px"></div>` : ''}<div class="lb a ${p.c || ''}" style="--i:${i++};left:${p.x}px;top:${p.y}px;width:${p.w}px"><h2>${em(c[0])}</h2>${c[1] ? `<p>${em(c[1])}</p>` : ''}</div>`; }).join('')}</div>`; }
    const long = (s.title || '').length > 14;
    return `<div class="sc key"><h1 class="z ${long ? 'l' : ''}" ${d()}>${T}</h1>${lines.map(l => `<p class="a" ${d()}>${em(l)}</p>`).join('')}</div>`;
  }
  function countUp(root) {
    root.querySelectorAll('.cnt b[data-n], .vs b[data-n]').forEach((b, k) => {
      const m = /^([^\d]*)(\d+)(.*)$/.exec(b.dataset.n); if (!m) return;
      const to = +m[2], t0 = performance.now() + 300 + k * 380, dur = 1400;
      b.textContent = m[1] + '0' + m[3];
      const f = now => { const p = Math.min(1, Math.max(0, (now - t0) / dur)), e = 1 - Math.pow(1 - p, 3);
        b.textContent = m[1] + Math.round(to * e) + m[3]; if (p < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
  }
  // 플라이휠: 처음엔 천천히, 점점 빨라져 관성으로 돈다 (30초에 한 바퀴 → 2.5초에 한 바퀴)
  // 플라이휠은 항목이 다 뜬 뒤(wait ms)에 돌기 시작한다. on이 false면 멈추고 처음 자리로
  function spinUp(root, on, wait = 0) {
    const g = root.querySelector('.whl svg'); if (!g) return;
    const id = g._spin = (g._spin || 0) + 1; g.style.animation = 'none'; g.style.transform = '';
    if (!on) return;
    const t0 = performance.now() + wait, w0 = 12, w1 = 144, T = 14000; let a = 0, last = t0;
    const f = now => { if (!g.isConnected || g._spin !== id) return; if (now < t0) return requestAnimationFrame(f); const dt = (now - last) / 1000; last = now;
      const p = Math.min(1, Math.max(0, (now - t0) / T)); a = (a + (w0 + (w1 - w0) * p * p) * dt) % 360;
      g.style.transform = `rotate(${a}deg)`; requestAnimationFrame(f); };
    requestAnimationFrame(f);
  }
  // 애니메이션 설정: 강의 전체는 deck.opts.anim, 장표 하나만 다르게는 s.an ({how: auto|click|none, fx: fade|cut|up|zoom|wipe(cut은 효과 없이 바로 나타내기), spd: slow|normal|fast})
  const AN = { how: ['auto', 'click', 'none'], fx: ['fade', 'cut', 'up', 'zoom', 'wipe'], spd: ['normal', 'slow', 'fast'] };
  function anim(deck, s) {
    const a = (deck && deck.opts && deck.opts.anim) || {}, b = (s && s.an) || {};
    return Object.fromEntries(Object.entries(AN).map(([k, L]) => [k, L.includes(b[k]) ? b[k] : L.includes(a[k]) ? a[k] : L[0]]));
  }
  // 등장 순서대로 묶기. 첫 묶음(제목까지)은 장표를 열 때 바로 보인다
  function groups(root) {
    const m = new Map(); let base = -1;
    root.querySelectorAll('.a,.z,.f').forEach(x => {
      if (x.matches('h1,p,.eb,.hd') && !x.textContent.trim()) return;
      const i = Math.floor(parseFloat(x.style.getPropertyValue('--i')) || 0);
      if (x.matches('h1,.hd')) base = Math.max(base, i);
      m.has(i) ? m.get(i).push(x) : m.set(i, [x]);
    });
    const out = []; let first = null;
    [...m.keys()].sort((a, b) => a - b).forEach(i => { if (i <= base && first) first.push(...m.get(i)); else { out.push(m.get(i)); if (!first) first = out[0]; } });
    return out;
  }
  // '다음'을 몇 번 눌러야 이 장표가 다 나오는지 (자동·없음이면 0)
  function steps(deck, s) {
    if (!s || s.k !== 'text' || anim(deck, s).how !== 'click') return 0;
    const t = document.createElement('template'); t.innerHTML = markup(s, { still: 1 }).inner; return Math.max(0, groups(t.content).length - 1);
  }
  function animate(el, kn, opts) {
    const an = opts.an || { how: 'auto', fx: 'fade', spd: 'normal' }, G = groups(kn), last = Math.max(0, G.length - 1);
    const cut = an.fx === 'cut', count = x => cut || countUp(x);
    const show = x => { x.style.animation = 'none'; x.style.opacity = 1; }, hide = x => { x.style.animation = 'none'; x.style.opacity = 0; };
    const play = x => { x.style.animation = 'none'; x.style.opacity = ''; void x.offsetWidth; x.style.animation = ''; x.style.animationDelay = '0s'; };
    kn.dataset.fx = an.fx; kn.dataset.spd = an.spd;
    let cur = !opts.still && an.how === 'click' ? Math.max(0, Math.min(last, opts.step ?? last)) : last;
    if (opts.still || an.how === 'none') kn.querySelectorAll('.a,.z,.f').forEach(show);
    else if (an.how === 'click') { G.forEach((g, k) => k > cur ? g.forEach(hide) : (cur || cut) && g.forEach(show)); if (!cur) (G[0] || []).forEach(count); }
    else count(kn);
    // 마지막 항목이 다 뜨기까지 남은 시간
    const left = () => Math.max(0, ...[...kn.querySelectorAll('.a,.z,.f')].map(x => { const c = getComputedStyle(x); return c.animationName === 'none' ? 0 : (parseFloat(c.animationDelay) + parseFloat(c.animationDuration)) * 1000; }));
    if (!opts.still) spinUp(kn, cur === last, left());
    el._kn = { last, get cur() { return cur; }, to(n) {
      n = Math.max(0, Math.min(last, n)); if (n === cur) return;
      G.forEach((g, k) => { if (k > n) g.forEach(hide); else if (k > cur) g.forEach(x => { if (n - cur === 1 && !cut) { play(x); countUp(x); } else show(x); }); else if (n < cur) g.forEach(show); });
      const was = cur === last; cur = n; if (was !== (n === last)) spinUp(kn, n === last, left()); } };
  }
  function markup(s, opts) {
    const img = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s.img || '') ? s.img : '';
    const lk = !img && /^https?:\/\/[^\s"'<>]+$/.test(String(s.link || '').trim()) ? String(s.link).trim() : '';
    const yt = (lk.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/) || [])[1];
    const media = img ? `<img src="${img}" alt="">` : !lk ? '' : yt ? (opts.still ? `<div class="yt"><img src="https://i.ytimg.com/vi/${yt}/hqdefault.jpg" alt=""><i>▶</i></div>` : `<iframe class="yt" src="https://www.youtube-nocookie.com/embed/${yt}?rel=0" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`)
      : /\.(jpe?g|png|gif|webp|avif|svg)(\?|#|$)/i.test(lk) ? `<img src="${esc(lk)}" alt="">` : `<a class="lkc" href="${esc(lk)}" target="_blank" rel="noopener"><b>${esc(lk.replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0])}</b><span>${esc(lk)}</span></a>`;
    const bare = media && !String(s.title || '').trim() && !String(s.body || '').trim();
    const wide = /^@(steps|vs|count|cloud|wheel|flow|pyramid|funnel|matrix|venn|timeline|tree|iceberg|mountain|road|river|wave|cave)\b/i.test(String(s.body || '').trim());
    const pos = ['r', 'l', 'bg'].includes(s.imgPos) ? s.imgPos : wide ? 'bg' : 'r';
    const inner = bare ? `<div class="phf f">${media}</div>` : !media ? html(s) : pos === 'bg' ? `<div class="phb f">${media}</div>` + html(s) : html(s) + `<div class="ph f" style="--i:1">${media}</div>`;
    const cls = !media || bare ? '' : pos === 'bg' ? ' wbg' : ' wimg' + (pos === 'l' ? ' l' : '');
    return { inner, cls };
  }
  // 글자마다 이름표를 붙인다. data-e: 고치는 칸(T 제목, n 줄, n.c 줄의 칸), data-mv: 옮기는 단위. 옮긴 거리는 s.pos = { 이름: [x, y] } (1920×1080 기준)
  const CELL = { vs: ['b', 'h2', 'p'], count: ['b', 'small', 'p'], steps: ['h2', 'p'], flow: ['h2', 'p'], matrix: ['h2', 'p'], timeline: ['b', 'h2', 'p'], pyramid: ['h2', 'p'], funnel: ['b', '.t p'], tree: ['small', 'h2', 'p'], venn: ['span', 'small'] };
  function tag(st, s) {
    const sc = st.querySelector('.sc'); if (!sc || s.k && s.k !== 'text') return;
    const L = String(s.body || '').split('\n').map(x => x.trim()).filter(Boolean), m = L[0] && L[0][0] === '@' ? L[0].slice(1).trim().toLowerCase().split(' ')[0] : '', P = s.pos || {};
    const e = (x, k, plain) => { if (x) { x.dataset.e = k; if (plain) x.dataset.plain = plain; } };
    const mv = (x, k) => { if (!x) return; x.dataset.mv = k; const p = P[k]; if (Array.isArray(p) && p.every(Number.isFinite)) { x.style.setProperty('--px', p[0] + 'px'); x.style.setProperty('--py', p[1] + 'px'); } };
    const both = (x, k, plain) => { e(x, k, plain); mv(x, k); };
    const T = sc.querySelector('h1,.hd,.core,.ct'); e(T, 'T'); if (m !== 'wheel') mv(T, 'T');
    const C = CELL[m] || (MET[m] && ['h2', 'p']);
    if (C) sc.querySelectorAll(m === 'tree' || m === 'venn' || MET[m] ? '.lb' : '.kn-row>*').forEach((x, k) => { C.forEach((q, c) => { const y = x.querySelector(q); e(y, k + '.' + c, y && /^(B|SMALL)$/.test(y.tagName) && !['funnel', 'venn'].includes(m) ? '1' : ''); }); if (!['pyramid', 'funnel', 'tree', 'venn'].includes(m)) mv(x, String(k)); });
    else if (m === 'cloud') sc.querySelectorAll('.ws span').forEach(x => both(x, x.dataset.k, 'star'));
    else if (m === 'wheel') sc.querySelectorAll('li span').forEach((x, k) => e(x, String(k)));
    else { const z = m === 'cover' ? '.eb' : m === 'part' ? '.n' : ''; if (z && L.length > 1) both(sc.querySelector(z), '0', m === 'part' ? '1' : ''); sc.querySelectorAll('p').forEach((x, k) => both(x, String(k + (z ? 1 : 0)))); }
  }
  // el 안에 무대를 만들고 장표를 그린다. opts.tone: navy|black|act, opts.still: 애니메이션 없이, opts.progress: 0~1, opts.an: 애니메이션 설정, opts.step: 지금까지 띄운 단계
  function render(el, s, opts = {}) {
    if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    el.style.overflow = 'hidden';
    const { inner, cls } = markup(s, opts);
    el.innerHTML = `<div class="kn" data-tone="${opts.tone || 'black'}"><div class="kn-stage${cls}${s.align === 'center' ? ' actr' : s.align === 'right' ? ' argt' : ''}">${inner}${opts.progress != null ? `<div class="bar" style="width:${opts.progress * 100}%"></div>` : ''}${opts.page ? `<div class="pg">${esc(opts.page)}</div>` : ''}${!opts.hd || /^@(cover|part)\b/i.test(String(s.body || '').trim()) ? '' : opts.hd.split('|').map((x, k) => x.trim() ? `<div class="hf t${k ? ' r' : ''}">${esc(x.trim())}</div>` : '').slice(0, 2).join('')}${opts.ft && !/^@(cover|part)\b/i.test(String(s.body || '').trim()) ? `<div class="hf b">${esc(opts.ft)}</div>` : ''}</div></div>`;
    const kn = el.firstChild, stage = kn.firstChild; tag(stage, s);
    const fit = () => { const w = el.clientWidth, h = el.clientHeight, k = Math.min(w / 1920, h / 1080);
      stage.style.transform = `translate(${(w - 1920 * k) / 2}px,${(h - 1080 * k) / 2}px) scale(${k})`; };
    fit();
    animate(el, kn, opts);
    return fit;
  }
  // 휴대폰용: 장면 표시는 빼고 글만
  function plain(s) {
    const lines = String(s.body || '').split('\n').map(x => x.trim()).filter(Boolean);
    if (lines[0] && lines[0][0] === '@') lines.shift();
    return { title: String(s.title || '').replace(/\*/g, ''), body: lines.map(l => l.replace(/\*/g, '').split('|').map(x => x.trim()).filter(Boolean).join(' · ')).join('\n') };
  }
  // 머리글·바닥글: deck.opts {hd, ft, hdOn, ftOn}. {파트} → 이 장표가 속한 간지 제목
  function hf(deck, s) {
    const o = (deck && deck.opts) || {}, L = (deck && deck.slides) || [], i = L.indexOf(s);
    let part = '';
    for (let j = i; j >= 0; j--) { const x = L[j]; if (x && x.k === 'text' && /^@part\b/i.test(String(x.body || '').trim())) { part = String(x.title || '').replace(/\*/g, '').replace(/\n/g, ' ').trim(); break; } }
    const f = t => String(t || '').replace(/\{파트\}/g, part).replace(/^\s*[·|\-]\s*|\s*[·\-]\s*$/g, '').replace(/\s*·\s*(?=\||$)/g, '').trim();
    return { hd: o.hdOn !== false ? f(o.hd) : '', ft: o.ftOn !== false ? f(o.ft) : '' };
  }
  // 메인색: deck.opts.main 하나로 강조색·참여 장표 배경을 정하고, 읽히는 글자색을 계산해 CSS 변수로 넣는다
  const MAIN = (window.SITE || {}).main || '#2997ff', rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const lum = c => c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((a, v, i) => a + v * [.2126, .7152, .0722][i], 0);
  const con = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const css1 = c => `rgb(${c})`, W = [255, 255, 255], K0 = [0, 0, 0];
  // 색감(색상)은 그대로 두고 밝기만 조절
  const hue = c => { const M = Math.max(...c), m = Math.min(...c), d = M - m, [r, g, b] = c;
    return { h: !d ? 0 : M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4, s: d ? d / (255 - Math.abs(M + m - 255)) : 0, l: (M + m) / 510 }; };
  const hsl = (h, s, l) => [0, 8, 4].map(n => { const k = (n + h * 2) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); });
  // bg 위에서 대비 min이 될 때까지 밝게(dir 1)·어둡게(dir -1)
  const shift = (c, bg, min, dir, sat) => { let { h, s, l } = hue(c), r = c; if (con(r, bg) >= min) return r; if (sat && s >= .1) s = Math.max(s, sat);
    while (con(r, bg) < min && l > 0 && l < 1) { l = Math.max(0, Math.min(1, l + dir * .01)); r = hsl(h, s, l); } return r; };
  const mainOf = deck => { const m = deck && deck.opts && deck.opts.main; return /^#[0-9a-f]{6}$/i.test(m || '') ? m.toLowerCase() : MAIN; };
  // 배경색 하나로 제목·본문·강조색을 한 벌로 맞춘다
  function tones(hex) {
    const c = rgb(hex), light = con(c, W) >= 2.6;          // 흰 글자가 어울리는 색인지, 같은 색감의 짙은 글자가 어울리는 색인지
    const bg = light ? shift(c, W, 3, -1) : c;            // 흰 글자가 또렷하도록 배경을 살짝만 짙게
    const { h, s } = hue(bg), tint = hsl(h, s < .1 ? s : Math.max(s, .8), .94);
    const fg = light ? W : shift(bg, bg, 8.5, -1), dim = light ? tint : shift(bg, bg, 6, -1);
    return { '--m': hex, '--m-bg': css1(bg), '--m-fg': css1(fg), '--m-dim': css1(dim), '--m-ac': css1(fg),
      '--m-on': css1(con(c, K0) >= 5.5 ? c : shift(c, K0, 7, 1, .85)), '--m-lt': css1(shift(c, [245, 245, 247], 2.7, -1)) };
  }
  const setMain = hex => Object.entries(tones(hex)).forEach(([k, v]) => document.documentElement.style.setProperty(k, v));
  window.KN = { css, em, render, plain, hf, anim, steps, mainOf, tones, setMain };
})();
