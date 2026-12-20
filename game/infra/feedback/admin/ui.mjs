export const INDEX = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>DEBUT · 제보 관리자</title><link rel="stylesheet" href="/styles.css">
<script type="module" src="/app.js"></script></head><body>
<header class="top"><div><span class="eyebrow">DEBUT / 운영</span><h1>제보 관리자</h1></div>
<p class="private"><span aria-hidden="true">●</span> 운영자 전용</p></header>
<main id="app" aria-busy="true"><p role="status">비공개 제보함을 여는 중…</p></main>
<noscript>제보함을 열려면 이 페이지에서 JavaScript를 켜 주세요.</noscript>
</body></html>`;

export const CSS = `
.report-shot{display:block;margin:12px 0;cursor:zoom-in}
.report-shot img{display:block;width:100%;border-radius:8px;margin-top:6px}
:root{font-family:system-ui,-apple-system,'Noto Sans KR',sans-serif;color:#241e32;background:#f6f3fc;line-height:1.5;--muted:#665b76;--violet:#6138a0;--shade:#ede4fa;--line:#e5dcef;--white:#fff;--dark:#2c203e}
[hidden]{display:none!important}*{box-sizing:border-box}body{margin:0}button,select,input{font:inherit;color:inherit}button,select{cursor:pointer}
button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #8b57cf;outline-offset:2px}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#2c203e;color:white;padding:16px max(18px,calc((100vw - 1392px)/2));border-bottom:3px solid #9c71d0}
.eyebrow{letter-spacing:.13em;font-size:.73rem;font-weight:800;color:#dbc5f7}h1,h2,h3,p{margin:0}h1{font-size:1.42rem}h2{font-size:1rem}h3{font-size:.95rem}.private{border:1px solid #736289;padding:4px 9px;border-radius:12px;white-space:nowrap;font-size:.78rem}.private span{color:#b397d7;margin-right:3px}
main{max-width:1430px;margin:auto;padding:15px 18px}.bar{display:flex;gap:8px;flex-wrap:wrap;align-items:end;margin-bottom:12px}.bar>label{display:flex;flex-direction:column;gap:3px;color:var(--muted);font-size:.82rem}.bar .search{flex:1;min-width:180px}
button,select,input{background:var(--white);border:1px solid #d6c9e8;border-radius:9px;min-height:44px;padding:7px 10px}input{width:100%}
button:disabled{opacity:.5;cursor:default}.tabs,.workflow,.pills{display:flex;gap:6px;flex-wrap:wrap}.tabs{margin-bottom:8px}.tabs button{flex:1;text-align:left;font-weight:750}.workflow{margin-bottom:12px}.workflow button{font-size:.85rem}.tabs button[aria-pressed=true],.workflow button[aria-pressed=true]{background:var(--violet);color:white;border-color:var(--violet)}.count{font-size:.83em;margin-left:6px}
.workspace{display:grid;grid-template-columns:minmax(146px,.75fr) minmax(250px,1.4fr) minmax(285px,1.6fr);gap:12px;align-items:start}.pane{min-width:0;background:white;border:1px solid var(--line);border-radius:13px;box-shadow:0 2px 4px #241e3207}
.pane-head{padding:11px 12px;border-bottom:1px solid var(--line)}.sub{font-size:.8rem;color:var(--muted);margin-top:3px}.body{padding:9px 12px}.map .body{max-height:65dvh;overflow:auto}.map details{border-bottom:1px solid #f0eaf6}.map details summary{margin-left:6px;min-height:44px;line-height:44px;cursor:pointer;font-weight:700}.tree{margin:0;padding-left:12px;list-style:none}.map button,.list button.item{background:transparent;border:0;text-align:left;width:100%;border-radius:8px}.map button[aria-pressed=true],.list button[aria-pressed=true]{background:var(--shade);color:#482276}.tree button{display:flex;justify-content:space-between;gap:4px;padding-left:6px;font-size:.81rem}.tree button span:last-child{color:#624f79}
.pill{font-size:.75rem;border-radius:8px;background:#f0e9fa;color:#4a3074;padding:2px 7px;overflow-wrap:anywhere}.pill.done{background:#e6f5eb;color:#246140}.list{max-height:65dvh;overflow:auto}.list ol{list-style:none;margin:0;padding:0}.list li{border-bottom:1px solid #f0eaf6;padding:2px 0}.list h3{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.list .pills{margin-top:4px}.pager{display:flex;justify-content:space-between;align-items:center;gap:4px;margin-top:10px;font-size:.81rem}.pager button{padding:4px 8px}
.crumb{font-size:.8rem;overflow-wrap:anywhere;color:#593489}.description{white-space:pre-wrap;overflow-wrap:anywhere;background:#f8f4fc;padding:10px;border:1px solid var(--line);border-radius:8px;margin:8px 0}
dl{display:grid;grid-template-columns:auto 1fr;gap:3px 9px;font-size:.81rem;margin:9px 0}dt{font-weight:650;white-space:nowrap}dd{margin:0;overflow-wrap:anywhere;color:var(--muted)}
.editor label{display:block;font-size:.8rem;font-weight:650;margin:8px 0}.editor select,.editor input{display:block;width:100%;margin-top:2px}.primary{background:var(--violet);border-color:var(--violet);color:white;font-weight:750}.alert{background:#fff1ee;color:#7d3627;border-radius:8px;padding:8px;margin:6px 0}.message{font-size:.84rem;overflow-wrap:anywhere}.detail-actions{display:flex;flex-wrap:wrap;gap:7px;margin-top:10px}
dialog{width:min(420px,calc(100% - 24px));border:1px solid var(--line);border-radius:14px;padding:15px;color:var(--dark)}dialog::backdrop{background:#211838aa}dialog form{display:flex;flex-direction:column;gap:10px}dialog .actions{display:flex;justify-content:flex-end;gap:8px}
@media(max-width:840px){.workspace{grid-template-columns:minmax(135px,.66fr) minmax(220px,1.3fr)}.detail{grid-column:1/-1}.map .body,.list{max-height:54dvh}}
@media(max-width:600px){main{padding:9px}.top{padding:9px 12px}.top h1{font-size:1.15rem}.workspace{gap:8px}.bar .search{flex:1 1 100%}.pane-head,.body{padding:7px}.workspace:has(.detail[data-open=true]){grid-template-columns:1fr}.workspace:has(.detail[data-open=true])>.map,.workspace:has(.detail[data-open=true])>.queue{display:none}.detail .back{display:inline-block}.workspace:not(:has(.detail[data-open=true])) .detail{display:none}.map .body,.list{max-height:49dvh}}
@media(min-width:601px){.detail .back{display:none}}
@media(max-width:390px){.workspace{grid-template-columns:minmax(110px,.64fr) minmax(155px,1fr)}.tree{padding-left:7px}.tree button{font-size:.75rem}.private{font-size:.68rem}}
`;

export const JS = String.raw`
const host=document.getElementById('app');
const $=(id)=>document.getElementById(id);
const H=(tag, props={}, ...kids)=>{
  const e=document.createElement(tag);
  for(const [key,value] of Object.entries(props)){
    if(value==null)continue;
    if(key==='class')e.className=value;
    else if(key.startsWith('on'))e.addEventListener(key.slice(2),value);
    else if(key==='disabled')e.disabled=value;
    else e.setAttribute(key,String(value));
  }
  for(const kid of kids.flat())if(kid!=null)e.append(kid instanceof Node?kid:document.createTextNode(String(kid)));
  return e;
};
const F=(label, control, cls)=>H('label',{class:cls},label,control);
const Btn=(label, onclick, props={})=>H('button',{type:'button',onclick,...props},label);
const Pick=(id, options, current, onchange)=>{
  const s=H('select',{id,onchange});
  for(const o of options)s.append(H('option',{value:o.id},o.label));
  s.value=current;return s;
};
const api=async(path, opts)=>{
  const r=await fetch('/api'+path,{credentials:'same-origin',...opts});
  let data;try{data=await r.json()}catch{}
  if(!r.ok)throw Object.assign(new Error(data?.error??'network_error'),{status:r.status});
  return data;
};
const msg={
  access_denied:'운영자 로그인이 필요해요.',not_configured:'제보함 연결이 아직 준비되지 않았어요.',
  storage_unavailable:'보관함을 열 수 없어요. 잠시 후 다시 시도해 주세요.',
  stale_version:'다른 곳에서 처리 상태가 바뀌었어요. 최신 내용을 불러온 뒤 다시 확인해 주세요.',
  invalid_duplicate:'원본 ID를 확인해 주세요. 자기 자신이나 다른 중복 건을 원본으로 지정할 수 없어요.',
  not_found:'이미 없는 제보예요.',network_error:'연결이 끊겼어요. 입력값을 유지했어요.',
};
const st={group:'unresolved',status:'',category:'',detail:'',node:'',q:'',offset:0,selected:null,open:new Set(['home','weekly-planner','weekend','link','pulse','post','store']),readSeq:0,detailSeq:0};
const df=new Intl.DateTimeFormat('ko-KR',{dateStyle:'medium',timeStyle:'short'});
const num=n=>Intl.NumberFormat('ko-KR').format(n??0);
const dt=n=>typeof n==='number'?df.format(new Date(n)):'—';
const label=(list,id)=>list.find(c=>c.id===id)?.label??id??'—';
const cats=id=>st.meta.categories.find(c=>c.id===id)?.details??[];
const statuses=()=>st.meta.statusGroups.flatMap(g=>g.statuses.map(s=>({...s,group:g.id})));
const sel=(v,f)=>F(v,f);
const media=(x,y)=>x&&y?x+' × '+y+' CSS px':'기록 없음';
const countGroup=g=>g.statuses.reduce((n,v)=>n+(st.data.statusCounts[v.id]??0),0);
const selected=()=>st.selected&&st.detailRow?.id===st.selected?st.detailRow:null;

function change(data){
  Object.assign(st,{offset:0,selected:null,detailRow:null},data);
  st.detailSeq++;load();
}
function launch(){
  host.replaceChildren();
  const tabs=H('nav',{class:'tabs','aria-label':'해결 여부'});
  const workflow=H('nav',{class:'workflow','aria-label':'세부 처리 상태'});
  tabs.id='tabs';workflow.id='workflow';
  const bar=H('form',{class:'bar',onsubmit:e=>{e.preventDefault();change({q:$('q').value.trim()})}});
  bar.append(
    F('제보 분류',Pick('filter-category',[{id:'',label:'모든 분류'},...st.meta.categories],st.category,e=>{
      st.detail='';change({category:e.target.value});
    })),
    F('세부 분류',Pick('filter-detail',[{id:'',label:'모든 세부 분류'},...cats(st.category)],st.detail,e=>change({detail:e.target.value}))),
    F('내용·기종·제보 ID 검색',H('input',{type:'search',id:'q',maxlength:120,placeholder:'예: 버튼, iPhone 또는 접수 ID'}),'search'),
    H('button',{type:'submit'},'검색'));
  bar.id='filters';
  const pane=(cls,title,id,sub)=>H('section',{class:'pane '+cls,'aria-labelledby':id},
    H('header',{class:'pane-head'},H('h2',{id},title),H('p',{class:'sub'},sub)),H('div',{class:'body',id:id+'-body'}));
  const list=pane('queue','제보 목록','queue','최근 접수 순서');
  list.querySelector('.body').classList.add('list');
  const map=pane('map','페이지맵','map','게임 화면의 기본 동선 · 눌러서 해당 범위만 보기');
  const detail=pane('detail','제보 상세','detail','내용과 자동 기록된 화면 정보를 확인해요.');
  host.append(tabs,workflow,bar,H('p',{id:'statusbar',class:'message',role:'status'}),H('div',{class:'workspace'},map,list,detail));
}
function renderControls(){
  const group=st.meta.statusGroups.find(g=>g.id===st.group);
  $('tabs').replaceChildren(...st.meta.statusGroups.map(g=>Btn(g.label,()=>change({group:g.id,status:''}),{'aria-pressed':g.id===st.group})
    ));
  [...$('tabs').children].forEach((b,i)=>b.append(H('span',{class:'count'},' '+num(countGroup(st.meta.statusGroups[i])))));
  const labels=[{id:'',label:'전체 상태'},...group.statuses];
  $('workflow').replaceChildren(...labels.map(s=>Btn(s.label+(s.id?' '+num(st.data.statusCounts[s.id]):''),()=>change({status:s.id}),{'aria-pressed':s.id===st.status})));
  $('filter-category').value=st.category;
  $('filter-detail').replaceChildren(...[{id:'',label:'모든 세부 분류'},...cats(st.category)].map(x=>H('option',{value:x.id},x.label)));
  $('filter-detail').value=st.detail;$('filter-detail').disabled=!st.category;
  if(document.activeElement!==$('q'))$('q').value=st.q;
}
function renderMap(){
  const nodes=st.meta.pages, map=$('map-body');
  map.replaceChildren(Btn('모든 화면',()=>change({node:''}),{'aria-pressed':!st.node}));
  function draw(node){
    const kids=nodes.filter(n=>n.parent===node.id);
    const b=Btn('',()=>change({node:node.id}),{'aria-pressed':st.node===node.id,title:node.route});
    b.append(H('span',{},node.label),H('span',{},num(st.data.pageCounts[node.id])));
    if(!kids.length)return H('li',{},b);
    const d=H('details',{open:st.open.has(node.id)?'':null,ontoggle:e=>{
      if(e.target.open)st.open.add(node.id);else st.open.delete(node.id);
    }},H('summary',{},node.label+' · '+num(st.data.pageCounts[node.id])),H('ul',{class:'tree'},H('li',{},b),...kids.map(draw)));
    return H('li',{},d);
  }
  map.append(H('ul',{class:'tree'},...nodes.filter(n=>!n.parent).map(draw)));
}
function renderList(){
  const body=$('queue-body');body.replaceChildren();
  if(!st.data.items.length){
    body.append(H('p',{class:'sub'},'조건에 맞는 제보가 없어요.'),Btn('필터 초기화',()=>change({status:'',category:'',detail:'',node:'',q:''})));
    return;
  }
  const list=H('ol',{});
  for(const r of st.data.items){
    const b=Btn('',()=>openRow(r.id),{class:'item','aria-pressed':st.selected===r.id});
    b.append(H('h3',{},r.body.replace(/\s+/g,' ').slice(0,135)),
      H('p',{class:'crumb'},r.route.trail.join(' → ')),
      H('div',{class:'pills'},H('span',{class:'pill '+(st.group==='resolved'?'done':'')},label(statuses(),r.status)),
        H('span',{class:'pill'},label(st.meta.categories,r.operator_category??r.category)),
        H('span',{class:'sub'},dt(r.created_at))));
    list.append(H('li',{},b));
  }
  body.append(list,H('footer',{class:'pager'},
    Btn('이전',()=>{st.offset=Math.max(0,st.offset-st.data.limit);load()},{disabled:!st.offset}),
    H('span',{},num(st.offset+1)+'–'+num(Math.min(st.offset+st.data.items.length,st.data.total))+' / '+num(st.data.total)),
    Btn('다음',()=>{st.offset+=st.data.limit;load()},{disabled:st.offset+st.data.limit>=st.data.total})));
}
function renderDetail(){
  const body=$('detail-body'), pane=body.closest('.detail');
  pane.dataset.open=st.selected?'true':'false';body.replaceChildren();
  if(!st.selected){body.append(H('p',{class:'sub'},'왼쪽 목록에서 제보를 하나 선택해 주세요.'));return;}
  body.append(Btn('‹ 목록으로',()=>{st.selected=null;st.detailRow=null;st.detailSeq++;renderList();renderDetail()},{class:'back'}));
  if(!selected()){body.append(H('p',{role:'status',class:'message'},'제보를 읽는 중…'));return;}
  const x=selected(), near=st.meta.pages.find(p=>p.id===x.route.id);
  body.append(H('p',{class:'crumb'},x.route.trail.join(' → ')));
  if(near)body.append(Btn('이 경로로 목록 좁히기',()=>change({node:near.id})));
  if(x.route.unknownScene)body.append(H('p',{class:'sub'},'하위 화면은 페이지맵에 아직 연결되지 않았어요.'));
  body.append(H('div',{class:'description'},x.body),H('dl',{},
    ...[
      ['접수 ID',x.id],['접수',dt(x.created_at)],['제보자가 고른 분류',label(st.meta.categories,x.category)],
      ['기종',x.model ? x.model+(x.model_source==='manual'?' · 직접 입력':' · 브라우저') : '브라우저가 제공하지 않음'],
      ['기기 화면',media(x.screen_width,x.screen_height)],['브라우저 창',media(x.viewport_width,x.viewport_height)],
      ['게임 화면',media(x.game_width,x.game_height)],['방향·DPR',[(x.orientation??'기록 없음'),x.dpr??'—'].join(' / ')],
      ['게임 빌드',x.build??'기록 없음'],['해결 기록',dt(x.resolved_at)],
    ].flatMap(([a,b])=>[H('dt',{},a),H('dd',{},b)])));
  if(x.has_capture){
    const url='/api/reports/'+encodeURIComponent(x.id)+'/image';
    const link=H('a',{class:'report-shot',href:url,target:'_blank',rel:'noopener noreferrer'},'첨부 화면 크게 보기 ↗');
    link.append(H('img',{src:url,alt:'제보 당시 게임 화면',onerror:()=>{link.textContent='이미지 다시 열기 ↗'}}));
    body.append(link);
  }
  const form=H('form',{class:'editor',onsubmit:e=>{e.preventDefault();confirmSave(x)}});
  const status=Pick('edit-status',statuses(),x.status,()=>showDuplicate());
  const category=Pick('edit-category',[{id:'',label:'제보자 분류 그대로'},...st.meta.categories],x.operator_category??'',()=>loadDetails(''));
  const detail=Pick('edit-detail',[],'',()=>{});
  const dupe=F('원본 제보 ID',H('input',{id:'edit-duplicate',maxlength:36,value:x.duplicate_of??''}));
  function loadDetails(v){
    detail.replaceChildren(...[{id:'',label:'세부 분류 없음'},...cats(category.value)].map(c=>H('option',{value:c.id},c.label)));
    detail.value=v;detail.disabled=!category.value;
  }
  function showDuplicate(){dupe.hidden=status.value!=='duplicate';dupe.querySelector('input').required=!dupe.hidden}
  form.append(sel('처리 상태',status),sel('운영 분류',category),sel('세부 분류',detail),dupe,
    H('div',{class:'detail-actions'},H('button',{type:'submit',class:'primary'},'변경 저장'),
      Btn('최신 내용 불러오기',()=>openRow(x.id))),H('p',{id:'edit-note',role:'status',class:'message'}));
  body.append(form);loadDetails(x.operator_detail??'');showDuplicate();
  if(st.saved===x.id){$('edit-note').textContent='처리 상태를 저장했어요.';st.saved=null}
}
function confirmSave(x){
  const status=$('edit-status').value, category=$('edit-category').value||null, detail=$('edit-detail').value||null;
  const duplicateOf=status==='duplicate'?$('edit-duplicate').value.trim():null;
  if(status===x.status&&category===x.operator_category&&detail===x.operator_detail&&duplicateOf===x.duplicate_of){
    $('edit-note').textContent='바뀐 항목이 없어요.';return;
  }
  const d=H('dialog',{'aria-label':'변경 확인'});
  const form=H('form',{method:'dialog'},H('h2',{},'처리 상태 저장'),
    H('p',{},label(statuses(),x.status)+' → '+label(statuses(),status)),
    H('p',{class:'sub'},'분류: '+label(st.meta.categories,category??x.category)+(detail?' / '+label(cats(category),detail):'')),
    H('div',{class:'actions'},H('button',{value:'cancel'},'취소'),H('button',{value:'save',class:'primary'},'저장')));
  form.lastElementChild.firstElementChild.setAttribute('autofocus','');
  d.append(form);document.body.append(d);d.addEventListener('close',async()=>{
    const yes=d.returnValue==='save';d.remove();if(!yes)return;
    const note=$('edit-note');note.textContent='저장 중…';
    const buttons=[...note.closest('form').querySelectorAll('button')];buttons.forEach(b=>b.disabled=true);
    try{
      const {item}=await api('/reports/'+encodeURIComponent(x.id),{method:'PATCH',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({status,category,detail,duplicateOf,version:x.workflow_version})});
      if(st.selected===x.id){st.detailRow=item;st.saved=x.id;renderDetail();}
      await load(true);
    }catch(e){if(note.isConnected){note.textContent=msg[e.message]??msg.network_error;buttons.forEach(b=>b.disabled=false)}}
  },{once:true});d.showModal();
}
async function openRow(id){
  const seq=++st.detailSeq;st.selected=id;st.detailRow=null;renderList();renderDetail();
  try{const {item}=await api('/reports/'+encodeURIComponent(id));if(seq===st.detailSeq){st.detailRow=item;renderDetail();}}
  catch(e){if(seq===st.detailSeq)$('detail-body').append(H('p',{class:'alert',role:'alert'},msg[e.message]??msg.network_error));}
}
async function load(keepDetail=false){
  const seq=++st.readSeq;
  $('statusbar').textContent='불러오는 중…';host.setAttribute('aria-busy','true');
  const params=new URLSearchParams(Object.fromEntries(['group','status','category','detail','node','q','offset']
    .map(k=>[k,st[k]]).filter(([,v])=>v!=='')));
  try{
    const data=await api('/reports?'+params);if(seq!==st.readSeq)return;
    st.data=data;$('statusbar').textContent='제보 '+num(data.total)+'건';
    renderControls();renderMap();renderList();if(!keepDetail)renderDetail();
  }catch(e){if(seq===st.readSeq)$('statusbar').textContent=msg[e.message]??msg.network_error;}
  finally{if(seq===st.readSeq)host.setAttribute('aria-busy','false')}
}
async function boot(){
  try{st.meta=await api('/index');launch();await load();}
  catch(e){host.replaceChildren(H('p',{class:'alert',role:'alert'},msg[e.message]??msg.network_error));host.setAttribute('aria-busy','false');}
}
boot();
`;
