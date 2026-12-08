// 왼쪽 위 이름을 1.5초 누르면 관리자 모드(room/admin.html)로 이동
(function(){
  const HOLD=1500, URL="room/admin.html";
  const css=document.createElement("style");
  css.textContent=`.hold-t{position:relative;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:manipulation}
.hold-sp{display:inline-block;width:14px;height:14px;margin-left:8px;vertical-align:-2px;border-radius:50%;border:2px solid var(--line,#e4e2dc);border-top-color:var(--accent,#1b2a4a);opacity:0;transition:opacity .15s}
.hold-t.on .hold-sp{opacity:1;animation:holdspin .6s linear infinite}
@keyframes holdspin{to{transform:rotate(360deg)}}
.admin-btn{display:inline-block;margin-left:10px;padding:3px 10px;border:1px solid var(--line,#e4e2dc);border-radius:999px;color:var(--sub,#5f6368);font-size:12.5px;text-decoration:none}
.admin-btn:hover{border-color:var(--accent,#1b2a4a);color:var(--accent,#1b2a4a)}`;
  document.head.appendChild(css);
  const nav=document.querySelector(".topnav"); if(!nav) return;
  const t=nav.firstElementChild; t.classList.add("hold-t");
  const sp=document.createElement("i"); sp.className="hold-sp"; t.appendChild(sp);
  let timer=null, fired=false;
  const start=e=>{ if(e.button>0) return; fired=false; t.classList.add("on");
    timer=setTimeout(()=>{fired=true; location.href=URL;},HOLD); };
  const stop=()=>{ clearTimeout(timer); timer=null; if(!fired) t.classList.remove("on"); };
  t.addEventListener("pointerdown",start);
  ["pointerup","pointerleave","pointercancel"].forEach(ev=>t.addEventListener(ev,stop));
  t.addEventListener("click",e=>{ if(fired) e.preventDefault(); });
  t.addEventListener("contextmenu",e=>e.preventDefault());
  t.addEventListener("dragstart",e=>e.preventDefault());
})();
