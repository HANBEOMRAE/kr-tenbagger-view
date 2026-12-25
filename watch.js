/* 관심종목(장바구니) 저장소 · 대시보드·그룹 창·관심종목 창이 함께 씀.
   저장 위치: 이 PC 브라우저의 localStorage (서버로 보내지 않음). 브라우저 기록을 지우면 사라지니 관심종목 창의 '백업 저장'을 쓰세요. */
(function(){
const KEY='kflow_watch_v1';
const W={
  load(){try{const d=JSON.parse(localStorage.getItem(KEY)||'{}');return {items:d.items||[],closed:d.closed||[]};}catch(e){return {items:[],closed:[]};}},
  save(d){localStorage.setItem(KEY,JSON.stringify({version:1,saved:new Date().toISOString(),items:d.items,closed:d.closed}));window.dispatchEvent(new Event('watchchange'));},
  quote(code){const Q=(window.FLOW||{}).quotes;return Q&&Q.stocks?Q.stocks[code]:null;},
  /* 장중 시세 (관심종목 창이 시세 중계기에서 받아 window.KLIVE 에 넣음). 없으면 null */
  /* 장중이거나, 저장된 확정 종가보다 새 날짜의 시세일 때만 씀 (주말·장 마감 뒤에는 확정 종가 그대로) */
  live(code){const L=window.KLIVE;const x=L&&L.quotes&&L.quotes[code];if(!x||!(x.price>0))return null;
    const QD=((window.FLOW||{}).quotes||{})._dates||[], last=QD[QD.length-1]||'';
    return x.status==='OPEN'||String(x.traded_at||'').slice(0,10)>last?x:null;},
  localDate(d){d=d||new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;},
  has(code){return W.load().items.some(x=>x.code===code);},
  add(o){const d=W.load();d.items.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),code:o.code,name:o.name,
    price:+o.price,qty:o.qty?+o.qty:null,date:o.date,memo:o.memo||'',from:o.from||'',added_at:new Date().toISOString()});W.save(d);},
  update(id,patch){const d=W.load();const it=d.items.find(x=>x.id===id);if(it)Object.assign(it,patch);W.save(d);},
  remove(id){const d=W.load();d.items=d.items.filter(x=>x.id!==id);W.save(d);},
  close(id,price,date){const d=W.load();const it=d.items.find(x=>x.id===id);if(!it)return;d.items=d.items.filter(x=>x.id!==id);
    d.closed.unshift({...it,exit_price:+price,exit_date:date});W.save(d);},
  removeClosed(id){const d=W.load();d.closed=d.closed.filter(x=>x.id!==id);W.save(d);},
  /* 담기 창 */
  dialog(code,name,from){
    const q=W.quote(code), lv=W.live(code), F=window.FLOW||{}, last=q?q.dt:(F.dates?F.dates[F.dates.length-1]:'');
    const px=lv?lv.price:(q?q.c:''), pxNote=lv?`장중 시세 ${String(lv.traded_at||'').slice(11,16)} 기준 ${lv.price.toLocaleString()}원`:`기준일 ${last} 종가 ${q?q.c.toLocaleString():'–'}원`;
    let m=document.getElementById('wdlg');
    if(!m){m=document.createElement('div');m.id='wdlg';document.body.appendChild(m);
      const st=document.createElement('style');st.textContent=`#wdlg{position:fixed;inset:0;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;z-index:50}
      #wdlg .bx{background:var(--surface,#fff);color:var(--text,#191919);border-radius:8px;padding:16px;width:340px;box-shadow:0 6px 30px rgba(0,0,0,.25);font-size:13px}
      #wdlg label{display:block;margin:8px 0 2px;color:var(--text2,#666);font-size:12px}#wdlg input{width:100%;padding:6px;border:1px solid var(--line,#ddd);border-radius:5px;font:inherit;background:var(--surface,#fff);color:inherit}
      #wdlg .bt{display:flex;gap:6px;justify-content:flex-end;margin-top:12px}#wdlg button{border:1px solid var(--line,#ddd);border-radius:5px;padding:5px 12px;cursor:pointer;font:inherit;background:var(--surface,#fff);color:inherit}
      #wdlg button.go{background:var(--text,#191919);color:var(--surface,#fff)}`;document.head.appendChild(st);}
    m.style.display='flex';
    m.innerHTML=`<div class="bx"><b>관심종목에 담기</b><div style="margin-top:4px">${name||(q&&q.n)||''} (${code})</div>
      <div style="font-size:11px;color:var(--text2,#666)">${pxNote}${W.has(code)?' · 이미 담겨 있음 (한 번 더 담으면 따로 기록)':''}</div>
      <label>담는 가격 (원)</label><input id="wp" type="number" value="${px}">
      <label>수량 (선택, 가상 테스트용)</label><input id="wq" type="number" placeholder="비우면 수익률만">
      <label>담는 날</label><input id="wd" type="date" value="${W.localDate()}">
      <label>메모 (선택)</label><input id="wm" placeholder="예: 바닥 형성 후보, 목표 2배">
      <div class="bt"><button id="wc">취소</button><button class="go" id="wo">담기</button></div></div>`;
    m.querySelector('#wc').onclick=()=>m.style.display='none';
    m.onclick=e=>{if(e.target===m)m.style.display='none';};
    m.querySelector('#wo').onclick=()=>{const p=+m.querySelector('#wp').value;if(!(p>0)){alert('가격을 넣어 주세요');return;}
      W.add({code,name:name||(q&&q.n)||code,price:p,qty:m.querySelector('#wq').value,date:m.querySelector('#wd').value,memo:m.querySelector('#wm').value,from});
      m.style.display='none';W.toast(`${name||code} 담음 · 관심종목 창에서 확인`);};
    m.querySelector('#wp').focus();
  },
  toast(t){let e=document.getElementById('wtoast');if(!e){e=document.createElement('div');e.id='wtoast';
    e.style.cssText='position:fixed;right:16px;bottom:16px;background:#191919;color:#fff;padding:8px 12px;border-radius:6px;z-index:60;font-size:12px';document.body.appendChild(e);}
    e.textContent=t;e.style.display='block';clearTimeout(W._t);W._t=setTimeout(()=>e.style.display='none',2500);},
  btn(code,name,from){return `<button class="wadd" data-c="${code}" data-n="${String(name||'').replace(/"/g,'&quot;')}" data-f="${from||''}" title="관심종목에 담기" style="border:1px solid var(--line,#ddd);background:var(--surface,#fff);color:var(--text,#191919);border-radius:5px;padding:0 6px;cursor:pointer;font-size:11px">${W.has(code)?'★ 담김':'☆ 담기'}</button>`;}
};
document.addEventListener('click',e=>{const b=e.target.closest('.wadd');if(!b)return;e.preventDefault();e.stopPropagation();W.dialog(b.dataset.c,b.dataset.n,b.dataset.f);},true);
window.addEventListener('watchchange',()=>document.querySelectorAll('.wadd').forEach(b=>b.textContent=W.has(b.dataset.c)?'★ 담김':'☆ 담기'));
window.Watch=W;
})();
