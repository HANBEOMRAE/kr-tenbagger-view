/* 종목 검색 · 대시보드와 search.html 이 함께 씀. 검색한 종목의 지금 상태를 보여 줌 (거래 기능 없음).
   쓰는 쪽 HTML 에 class="ssw" 상자와 ss-q, ss-sug, ss-recent, ss-scope, ss-res 요소가 있어야 함. */
(function(){
const st=document.createElement('style');st.textContent=`
.ssw .sbox{position:relative}
.ssw .ss-q{width:100%;font:inherit;font-size:15px;padding:9px 12px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--text)}
.ssw .ss-q:focus{outline:2px solid var(--s1);border-color:transparent}
.ssw .ss-sug{position:absolute;left:0;right:0;top:100%;margin-top:4px;background:var(--surface);border:1px solid var(--line);border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.12);z-index:30;max-height:420px;overflow:auto;display:none}
.ssw .ss-sug div{padding:7px 12px;cursor:pointer;display:flex;gap:8px;align-items:baseline}
.ssw .ss-sug div.on,.ssw .ss-sug div:hover{background:var(--chip-nt-bg)}
.ssw .ss-sug .cd{color:var(--text2);font-size:12px} .ssw .ss-sug .ct{margin-left:auto;color:var(--text2);font-size:11px;text-align:right}
.ssw .recent{margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ssw .recent button,.ssw .ss-close{border:1px solid var(--line);background:var(--surface);color:var(--text);border-radius:12px;padding:2px 10px;cursor:pointer;font:inherit;font-size:12px}
.ssw .top{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:baseline}
.ssw .price{font-size:22px;font-weight:700}
.ssw .tag{font-size:11px;border:1px solid var(--line);border-radius:8px;padding:0 6px;color:var(--text2);margin-left:4px;white-space:nowrap}
.ssw table{border-collapse:collapse;width:100%;font-size:12px}
.ssw th,.ssw td{padding:4px 6px;border-bottom:1px solid var(--grid);text-align:right;white-space:nowrap}
.ssw th{color:var(--text2);font-weight:600}
.ssw td.l,.ssw th.l{text-align:left;white-space:normal} .ssw .pos{color:var(--in)} .ssw .neg{color:var(--out)}
.ssw .sstbl{overflow:auto}
.ssw .st{margin-top:10px;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.ssw .sth{background:var(--bg);padding:6px 10px;font-weight:700}
.ssw .sr{display:grid;grid-template-columns:130px 1fr;gap:8px;padding:6px 10px;border-top:1px solid var(--grid);line-height:1.6}
.ssw .sr>span:first-child{color:var(--text2)}
.ssw ul.news{margin:4px 0;padding-left:18px;line-height:1.7}
.ssw .card{background:var(--surface);border:1px solid var(--line);border-radius:8px;padding:12px 14px;margin:10px 0}
.ssw .card h2{font-size:16px;margin:0 0 6px} .ssw .card h3{font-size:13px;margin:14px 0 4px}
@media (max-width:700px){.ssw .sr{grid-template-columns:1fr;gap:0} .ssw .price{font-size:19px} .ssw .card{padding:10px 9px}}
`;document.head.appendChild(st);
const F=window.FLOW||{}; let O={};
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const n=(v,d=1,sgn=false)=>v==null||isNaN(v)?'–':(sgn&&v>0?'+':'')+Number(v).toLocaleString('ko-KR',{maximumFractionDigits:d,minimumFractionDigits:d});
const cls=v=>v==null||isNaN(v)?'':(v>0?'pos':v<0?'neg':'');
const chip=v=>!v?'<span class="chip nt">자료 부족</span>':`<span class="chip ${v==='유입'?'in':v==='유출'?'out':'nt'}">${esc(v)}</span>`;
const tv=c=>`https://www.tradingview.com/chart/?symbol=KRX:${c}&interval=D`, nv=c=>`https://m.stock.naver.com/domestic/stock/${c}/total`;
const catName=id=>(F.category_names&&F.category_names[id])||(F.meta&&F.meta[id]&&F.meta[id].name)||id;

/* 초성 */
const CHO='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const cho=s=>[...s].map(ch=>{const c=ch.charCodeAt(0)-0xAC00;return c>=0&&c<11172?CHO[Math.floor(c/588)]:ch;}).join('');
const norm=s=>String(s||'').toLowerCase().replace(/\s+/g,'');

/* 색인 만들기: 시세(모든 종목) + 칸 구성 + 그룹 */
const Q=(F.quotes&&F.quotes.stocks)||{}, QD=(F.quotes&&F.quotes._dates)||[];
const IDX={};
const ent=(code,name,market)=>{const e=IDX[code]||(IDX[code]={code,name:name||code,market:market||'',rows:[],cats:[],groups:[]});if(name&&e.name===code)e.name=name;if(market&&!e.market)e.market=market;return e;};
Object.entries(Q).forEach(([c,v])=>{if(/^\d{6}$/.test(c)) ent(c,v.n,v.m);});
Object.entries(F.members||{}).forEach(([cid,rows])=>rows.forEach(r=>{const e=ent(r.code,r.name,r.market);e.rows.push({cid,...r});if(!e.cats.includes(cid))e.cats.push(cid);}));
((F.group_view||{}).groups||[]).forEach(g=>g.families.forEach(f=>f.rows.forEach(r=>{const e=ent(r.code,r.name,r.market);e.groups.push({group:g.name,gid:g.id,family:f.name,sector:r.sector,note:r.note,holding:r.holding,index:r.index,mcap:r.mcap_eok});})));
const QL=F.quality||{};
const unassigned=Object.fromEntries((QL.unassigned||[]).map(x=>[x.code,x]));
const excluded=Object.fromEntries((Array.isArray(QL.excluded)?QL.excluded:[]).filter(x=>x&&x.code).map(x=>[x.code,x]));
Object.values(excluded).forEach(x=>{if(!IDX[x.code]) ent(x.code,x.name,'').excludedOnly=true;});
const LIST=Object.values(IDX).map(e=>({...e,_n:norm(e.name),_c:cho(norm(e.name))}));

function find(qs){
  const q=norm(qs); if(!q) return [];
  const isCho=/^[ㄱ-ㅎ]+$/.test(q);
  const out=[];
  LIST.forEach(e=>{
    let s=-1;
    if(e.code===q) s=100; else if(e._n===q) s=95;
    else if(e.code.startsWith(q)) s=80; else if(e._n.startsWith(q)) s=75;
    else if(e._n.includes(q)) s=60; else if(e.code.includes(q)) s=50;
    else if(isCho&&e._c.startsWith(q)) s=45; else if(isCho&&e._c.includes(q)) s=40;
    if(s>=0) out.push([s+(e.cats.length?3:0)-e.name.length*0.01,e]);
  });
  return out.sort((a,b)=>b[0]-a[0]).slice(0,30).map(x=>x[1]);
}

/* 입력과 제안 목록 */
let qi, sug;
let cand=[], sel=0;
const RKEY='kflow_search_recent_v1';
const recentGet=()=>{try{return JSON.parse(localStorage.getItem(RKEY)||'[]');}catch(e){return [];}};
function recentAdd(c){const r=[c,...recentGet().filter(x=>x!==c)].slice(0,10);try{localStorage.setItem(RKEY,JSON.stringify(r));}catch(e){}drawRecent();}
function drawRecent(){const r=recentGet().filter(c=>IDX[c]);$('recent').innerHTML=r.length?'<span class="mini">최근 본 종목</span>'+r.map(c=>`<button data-c="${c}">${esc(IDX[c].name)}</button>`).join(''):'';
  $('recent').querySelectorAll('button').forEach(b=>b.onclick=()=>go(b.dataset.c));}

function go(code){if(O.useHash) location.hash=code; else show(code);}

/* 가격 기록에서 계산 */
function calc(h){
  if(!h) return {};
  const v=h.map(x=>x==null?null:+x), last=v.length-1, c=v[last];
  const back=k=>{const i=last-k;return i>=0&&v[i]?v[i]:null;};
  const r=k=>{const b=back(k);return c&&b?(c/b-1)*100:null;};
  const w=v.slice(-250).filter(x=>x);
  const hi=w.length?Math.max(...w):null, lo=w.length?Math.min(...w):null;
  const ma=p=>{const s=v.slice(-p).filter(x=>x);return s.length>=p*0.8?s.reduce((a,b)=>a+b,0)/s.length:null;};
  return {c,ma20:ma(20),ma60:ma(60),ma120:ma(120),r5:r(5),r20:r(20),r60:r(60),r120:r(120),hi,lo,pos:hi&&lo&&hi>lo?(c-lo)/(hi-lo)*100:null,offHi:hi?(c/hi-1)*100:null};
}
function spark(h,W=520,H=110){
  const v=(h||[]).map((x,i)=>[i,x]).filter(p=>p[1]);
  if(v.length<2) return '<span class="mini">가격 추이 없음</span>';
  const ys=v.map(p=>p[1]),mn=Math.min(...ys),mx=Math.max(...ys),rg=(mx-mn)||1,N=h.length-1;
  const pts=v.map(([i,y])=>`${(i/N*W).toFixed(1)},${(H-4-(y-mn)/rg*(H-8)).toFixed(1)}`).join(' ');
  const col=ys[ys.length-1]>=ys[0]?'var(--in)':'var(--out)';
  const d0=QD[QD.length-h.length]||QD[0]||'', d1=QD[QD.length-1]||'';
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" style="width:100%;height:${H}px"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>
    <div class="mini" style="display:flex;justify-content:space-between"><span>${esc(d0)}</span><span>최저 ${n(mn,0)} · 최고 ${n(mx,0)}</span><span>${esc(d1)}</span></div>`;
}

function trendText(k){
  if(!k.c||!k.ma20||!k.ma60) return null;
  const a20=k.c>=k.ma20, a60=k.c>=k.ma60, up=k.ma20>=k.ma60;
  const g=(m)=>n((k.c/m-1)*100,1,true)+'%';
  let s;
  if(a20&&a60&&up) s='올라가는 흐름 (20일·60일 평균선 위, 20일선이 60일선 위)';
  else if(!a20&&!a60&&!up) s='내려가는 흐름 (20일·60일 평균선 아래, 20일선이 60일선 아래)';
  else if(a20&&!up) s='반등 중 (20일 평균선은 넘었지만 큰 흐름은 아직 아래)';
  else if(!a20&&up) s='쉬어 가는 중 (큰 흐름은 위지만 20일 평균선 아래로 내려옴)';
  else s='방향을 고르는 중';
  return `${s} · 20일선 대비 ${g(k.ma20)} · 60일선 대비 ${g(k.ma60)}${k.ma120?' · 120일선 대비 '+g(k.ma120):''}`;
}
function fundText(fd){
  if(!fd||!fd.quarters||!fd.revenue) return null;
  const L=fd.quarters.length-1, rv=fd.revenue, op=fd.op_income||[];
  const yoy=(a,i)=>a[i]!=null&&a[i-4]!=null&&a[i-4]!==0?(a[i]/Math.abs(a[i-4])-1)*100:null;
  const parts=[`${esc(fd.quarters[L])} 매출 ${n(rv[L],0)}억`];
  const ry=L>=4?yoy(rv,L):null; if(ry!=null) parts.push(`1년 전보다 <span class="${cls(ry)}">${n(ry,0,true)}%</span>`);
  if(op[L]!=null){parts.push(`영업이익 ${n(op[L],0)}억`+(L>=4&&op[L-4]!=null?` (1년 전 ${n(op[L-4],0)}억)`:''));}
  if(fd.consensus&&fd.consensus.op_income!=null) parts.push(`${esc(fd.consensus.quarter||'다음 분기')} 예상 영업이익 ${n(fd.consensus.op_income,0)}억`);
  return parts.join(' · ');
}
function statusBox(code,e,main,k){
  const rows=[];
  const LV=window.KFLIVE, ls=LV&&LV.stocks&&LV.stocks[code];
  if(ls){const lc=main&&LV.categories[main.cid];
    rows.push(['장중 잠정',`<b>${n(ls.price,0)}원</b> <span class="${cls(ls.chg_pct)}">${n(ls.chg_pct,2,true)}%</span> · 거래량 평소 대비 ${n(ls.pace,2)}배${lc?` · ${esc(catName(main.cid))} 칸 잠정 ${chip(lc.side)}`:''} <span class="mini">(${esc(LV.market_date)} ${new Date(LV.as_of*1000).toLocaleTimeString('ko-KR',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Seoul'})}까지, 확정 아님)</span>`]);}
  const t=trendText(k); if(t) rows.push(['가격 흐름',esc(t)+(ls?' <span class="mini">(어제 확정 종가 기준)</span>':'')]);
  if(k.pos!=null) rows.push(['1년 중 위치',`52주 최저~최고 사이 <b>${n(k.pos,0)}%</b> 지점 · 최고가보다 <span class="${cls(k.offHi)}">${n(k.offHi,1,true)}%</span>`]);
  rows.push(['수익률',[['5일',k.r5],['20일',k.r20],['60일',k.r60],['120일',k.r120]].map(([l,v])=>`${l} <span class="${cls(v)}">${n(v,1,true)}%</span>`).join(' · ')]);
  if(main){
    const m=(F.matrix&&F.matrix[main.cid])||[], last=m[m.length-1]||{};
    rows.push(['업종 돈 흐름',`${esc(catName(main.cid))} 칸 ${chip(last.v)} <span class="mini">(거래대금·상승종목 수·상대강도·수급으로 판정)</span>`]);
    rows.push(['지수 대비',`최근 20일 <span class="${cls(main.rs_20)}">${n(main.rs_20,1,true)}%p</span> · 60일 <span class="${cls(main.rs_60)}">${n(main.rs_60,1,true)}%p</span>`]);
    rows.push(['외국인·기관 (20일)',`외국인 <span class="${cls(main.foreign_20_eok)}">${n(main.foreign_20_eok,0,true)}억</span> · 기관 <span class="${cls(main.organ_20_eok)}">${n(main.organ_20_eok,0,true)}억</span> · 하루 거래대금 ${n(main.avg_dv_20_eok,0)}억`]);
    if(main.tag) rows.push(['차트 상태',`<b>${esc(main.tag)}</b> <span class="mini">${esc(main.tag_reason||'')}</span>`]);
  }
  const ft=fundText((F.fund||{})[code]); if(ft) rows.push(['실적',ft]);
  const ns=((F.news||{}).stocks||{})[code];
  if(ns&&ns.items&&ns.items[0]) rows.push(['최근 소식',`<a href="${esc(ns.items[0].url)}" target="_blank" rel="noopener">${esc(ns.items[0].title)}</a> <span class="mini">${esc(ns.items[0].date||'')}</span>`]);
  if(!main) rows.push(['참고','<span class="mini">아직 섹터 칸이 없는 종목이라 업종 돈 흐름·외국인·기관 수급은 계산하지 않았습니다.</span>']);
  return `<div class="st"><div class="sth">지금 상태 한눈에 <span class="mini">${esc((Q[code]||{}).dt||'')} 종가 기준</span></div>${rows.map(([a,b])=>`<div class="sr"><span>${a}</span><span>${b}</span></div>`).join('')}</div>`;
}
function show(code){
  const res=$('res');
  sug.style.display='none';
  if(!code){res.innerHTML='';return;}
  const e=IDX[code];
  if(!e){res.innerHTML=`<div class="card"><h2>${esc(code)}</h2><div class="note">이 종목은 지금 자료 범위(코스피200 · 코스닥150 · 섹터 지도 · 대기업 그룹 계열사) 밖이라 흐름 자료가 없습니다.</div>${/^\d{6}$/.test(code)?`<div style="margin-top:6px"><a href="${nv(code)}" target="_blank">네이버에서 보기</a> · <a href="${tv(code)}" target="_blank">차트</a></div>`:''}</div>`;return;}
  qi.value=e.name; recentAdd(code);
  const q=Q[code]||{}, k=calc(q.h);
  const main=e.rows.find(r=>r.primary_category===r.cid)||e.rows[0];
  const ex=excluded[code];
  const idx=new Set();
  e.rows.forEach(r=>{if(r.in_k200) idx.add('코스피200');if(r.in_kq150) idx.add(r.kq150_approx?'코스닥150(근사)':'코스닥150');});
  e.groups.forEach(g=>{if(g.index) idx.add(g.index);});
  let h=`<div class="card"><div class="top"><h2 style="margin:0">${esc(e.name)} <span class="mini">${code} · ${esc(e.market)}</span></h2>
    ${[...idx].map(x=>`<span class="tag">${esc(x)}</span>`).join('')}
    ${main&&main.tag?`<span class="tag" style="border-color:var(--s1);color:var(--s1)">${esc(main.tag)}</span>`:''}
    </div>`;
  if(q.c!=null) h+=`<div class="top" style="margin-top:6px"><span class="price">${n(q.c,0)}원</span><span class="${cls(q.d1)}">${n(q.d1,2,true)}%</span><span class="mini">${esc(q.dt||'')} 종가</span></div>`;
  else if(ex) h+=`<div class="note" style="margin-top:6px">자료에서 제외된 종목입니다: ${esc(ex.why||'')}</div>`;
  h+=statusBox(code,e,main,k);
  h+=`<div style="margin-top:8px">${spark(q.h)}</div>
    <div style="margin-top:6px"><a href="${tv(code)}" target="_blank">트레이딩뷰 차트</a> · <a href="${nv(code)}" target="_blank">네이버 증권</a></div></div>`;

  /* 섹터 칸 */
  h+=`<div class="card"><h3 style="margin-top:0">섹터 칸</h3>`;
  if(e.cats.length){
    h+=`<div class="sstbl"><table><tr><th class="l">칸</th><th class="l">오늘 판정</th><th class="l">이 종목 역할</th><th class="l">사슬 단계 · 관계</th><th class="l">구분</th></tr>`;
    e.rows.forEach(r=>{
      const m=(F.matrix&&F.matrix[r.cid])||[], last=m[m.length-1]||{};
      const kind=r.primary_category===r.cid?'주 칸':(r.lens_secondary?'보조(계산 포함)':'보조');
      h+=`<tr><td class="l"><a href="dashboard.html#${r.cid}" data-cat="${r.cid}">${esc(catName(r.cid))}</a></td><td class="l">${chip(last.v)}${last.vr&&last.vr!==last.v?` <span class="mini">오늘 단일 ${esc(last.vr)}</span>`:''}</td>
        <td class="l">${esc(r.role||'')}</td><td class="l">${esc([r.chain_stage,r.relation].filter(Boolean).join(' · '))}</td><td class="l mini">${esc(kind)}${r.source?' · '+esc(r.source):''}</td></tr>`;
    });
    h+=`</table></div>`;
  } else if(ex){
    h+=`<div class="note">자료에서 제외됨: ${esc(ex.why||'')}</div>`;
  } else {
    const u=unassigned[code];
    h+=`<div class="note">아직 어느 섹터 칸에도 배정되지 않은 종목입니다${u&&u.industry?` (네이버 업종: ${esc(u.industry)})`:''}. 가격 자료만 보여 드려요.</div>`;
  }
  h+=`</div>`;

  /* 그룹 */
  if(e.groups.length){
    h+=`<div class="card"><h3 style="margin-top:0">대기업 그룹</h3>`+e.groups.map(g=>`<div><a href="groups.html#${g.gid}" target="_blank">${esc(g.group)}</a> · ${esc(g.family)} · ${esc(g.sector||'')}${g.holding?' <span class="tag">지주</span>':''} <span class="mini">${esc(g.note||'')}</span></div>`).join('')+`</div>`;
  }

  /* 재무 */
  const fd=(F.fund||{})[code];
  if(fd&&fd.quarters){
    const row=(lab,a)=>`<tr><td class="l">${lab}</td>${fd.quarters.map((_,i)=>`<td class="${cls(a&&a[i])}">${n(a&&a[i],0)}</td>`).join('')}<td>${lab==='매출'?n(fd.consensus&&fd.consensus.revenue,0):lab==='영업이익'?n(fd.consensus&&fd.consensus.op_income,0):n(fd.consensus&&fd.consensus.net_income,0)}</td></tr>`;
    h+=`<div class="card"><h3 style="margin-top:0">분기 실적 <span class="mini">(${esc(fd.unit||'억원')} · ${esc(fd.source||'')})</span></h3><div class="sstbl"><table>
      <tr><th class="l"></th>${fd.quarters.map(x=>`<th>${esc(x)}</th>`).join('')}<th>${esc((fd.consensus&&fd.consensus.quarter)||'')} 예상</th></tr>
      ${row('매출',fd.revenue)}${row('영업이익',fd.op_income)}${row('순이익',fd.net_income)}</table></div></div>`;
  }

  /* 뉴스 */
  const ns=((F.news||{}).stocks||{})[code];
  const catNews=e.cats.length?(((F.news||{}).categories||{})[e.cats[0]]||{}).items:null;
  if((ns&&ns.items&&ns.items.length)||(catNews&&catNews.length)){
    h+=`<div class="card"><h3 style="margin-top:0">헤드라인 <span class="mini">(${esc((F.news||{}).source||'')}, ${esc((F.news||{}).fetched||'')} 받음)</span></h3>`;
    if(ns&&ns.items&&ns.items.length) h+=`<ul class="news">${ns.items.slice(0,6).map(x=>`<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> <span class="mini">${esc(x.source||'')} · ${esc(x.date||'')}</span></li>`).join('')}</ul>`;
    else h+=`<div class="mini">이 종목 헤드라인은 받지 않았어요. ${esc(catName(e.cats[0]))} 칸 헤드라인입니다.</div><ul class="news">${catNews.slice(0,4).map(x=>`<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a> <span class="mini">${esc(x.source||'')} · ${esc(x.date||'')}</span></li>`).join('')}</ul>`;
    h+=`</div>`;
  }
  if(!O.useHash) h=`<div style="text-align:right"><button class="ss-close">닫기 ✕</button></div>`+h;
  res.innerHTML=h;
  const cb=res.querySelector('.ss-close'); if(cb) cb.onclick=()=>{res.innerHTML='';qi.value='';};
  if(O.onCat) res.querySelectorAll('[data-cat]').forEach(a=>a.onclick=ev=>{ev.preventDefault();O.onCat(a.dataset.cat);});
  if(O.onShow) O.onShow(code);
}


function $(k){return document.getElementById('ss-'+k);}
function mount(opts){
  O=opts||{}; qi=$('q'); sug=$('sug');
function drawSug(){
    if(!cand.length){sug.style.display=qi.value.trim()?'block':'none';sug.innerHTML=qi.value.trim()?'<div class="mini" style="cursor:default">맞는 종목이 없습니다. 자료 범위 밖 종목일 수 있어요.</div>':'';return;}
    sug.innerHTML=cand.map((e,i)=>`<div data-i="${i}" class="${i===sel?'on':''}"><b>${esc(e.name)}</b><span class="cd">${e.code} · ${esc(e.market||'')}</span><span class="ct">${e.cats.length?e.cats.map(catName).map(esc).join(', '):(e.groups.length?esc(e.groups[0].group)+' 그룹':(excluded[e.code]?'제외됨':'칸 미배정'))}</span></div>`).join('');
    sug.style.display='block';
    const on=sug.querySelector('.on'); if(on) on.scrollIntoView({block:'nearest'});
  }
  qi.addEventListener('input',()=>{cand=find(qi.value);sel=0;drawSug();});
  qi.addEventListener('keydown',ev=>{
    if(ev.key==='ArrowDown'){sel=Math.min(sel+1,cand.length-1);drawSug();ev.preventDefault();}
    else if(ev.key==='ArrowUp'){sel=Math.max(sel-1,0);drawSug();ev.preventDefault();}
    else if(ev.key==='Enter'){if(cand[sel]) go(cand[sel].code);}
    else if(ev.key==='Escape'){sug.style.display='none';}
  });
  qi.addEventListener('focus',()=>{if(qi.value.trim()){cand=find(qi.value);drawSug();}});
  sug.addEventListener('mousedown',ev=>{const d=ev.target.closest('[data-i]');if(d){ev.preventDefault();go(cand[+d.dataset.i].code);}});
  document.addEventListener('click',ev=>{if(!ev.target.closest('.sbox')) sug.style.display='none';});
  
  
  if(!F.quotes){$('res').innerHTML='<div class="card">자료가 없습니다. 한국_자금흐름_실행.bat 을 실행하세요.</div>';return;}
  const nCat=LIST.filter(e=>e.cats.length).length;
  if($('scope')) $('scope').textContent=`찾을 수 있는 종목 ${LIST.length}개 (섹터 칸에 있는 종목 ${nCat}개, 나머지는 가격 정보만). 코스피200 · 코스닥150 · 섹터 지도 · 대기업 그룹 계열사 범위입니다.`;
  drawRecent();
  if(O.useHash){
    window.addEventListener('hashchange',()=>show(decodeURIComponent(location.hash.slice(1))));
    const h0=decodeURIComponent((location.hash||'').slice(1)); if(h0) show(h0);
  }
  if(O.autofocus) qi.focus();
}

window.StockSearch={mount,show:c=>show(c)};
})();
