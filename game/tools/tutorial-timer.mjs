// 측정 중 상태는 이 창에만 둔다. 화면과 저장은 읽기만 한다.
export function timer(start, hidden=false){
  const rows=Array.from({length:8},(_,i)=>({day:i+1,activeMs:0,hiddenMs:0,runMs:0,reviewMs:0,taps:0,optionTaps:0}));
  let last=start,day=1,mode='other',finished=false;
  function sample(now,{nextDay=day,background=hidden,screen=mode,tap=false,option=false,ready=false}={}){
    if(finished)return;
    if(!Number.isInteger(nextDay)||nextDay<day||nextDay>day+1||nextDay>8)throw Error('날짜가 이어지지 않아 측정을 중단했습니다.');
    const row=rows[day-1];
    const delta=Math.max(0,Math.round(now)-Math.round(last));
    last=now;
    if(hidden)row.hiddenMs+=delta;
    else {
      row.activeMs+=delta;
      if(mode==='review')row.reviewMs+=delta;
      if(mode==='run')row.runMs+=delta;
      if(tap)row.taps++;
      if(tap&&option)row.optionTaps++;
    }
    day=nextDay; mode=screen; hidden=background;
    finished=day===8&&ready&&!hidden;
  }
  return {sample,report(){
    const activeMs=rows.reduce((n,r)=>n+r.activeMs,0);
    return {finished,activeMs,deltaFrom12minMs:finished?activeMs-720000:null,rows:rows.map(r=>({...r}))};
  }};
}

export function mount(frame,status,download){
  try{
    if(['debut-save','debut-save-backup-1','debut-save-backup-2'].some(k=>localStorage.getItem(k)!==null)){
      status.textContent='기존 저장이 있습니다. 새 시크릿 창이나 별도 포트에서 열어 주세요.';
      return;
    }
  }catch{status.textContent='저장소를 사용할 수 없습니다.';return}
  frame.onload=()=>{
    const doc=frame.contentDocument;
    const visible=selector=>!!doc.querySelector(selector)?.getClientRects().length;
    const clock=timer(performance.now(),document.hidden);
    const controller=new AbortController();
    const options={signal:controller.signal};
    function stop(){
      clearInterval(interval);
      controller.abort();
      frame.remove();
      status.hidden=false;
    }
    function read(update={}){
      try{
        clock.sample(performance.now(),{background:document.hidden,
          screen:visible('.practice-recap')?'review':visible('.run')&&!visible('.st-call')?'run':'other',
          ready:visible('.wm-change')&&!visible('dialog[open]'),...update});
      }catch(error){stop();status.textContent=error.message;return}
      if(!clock.report().finished)return;
      stop();
      const result=clock.report();
      status.textContent='첫 주 완료 · '+(result.activeMs/1000).toFixed(1)+'초\n\n'+
        result.rows.map(r=>'DAY '+r.day+'   '+(r.activeMs/1000).toFixed(1)+'초   '+r.taps+'탭').join('\n');
      download.hidden=false;
      download.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));
    }
    const interval=setInterval(read,100);
    window.addEventListener('storage',e=>{
      if(e.key==='debut-save'&&e.storageArea===localStorage&&e.url===doc.URL){
        let day;
        try{day=JSON.parse(e.newValue)?.day}catch{}
        read({nextDay:day+1});
      }
    },options);
    document.addEventListener('visibilitychange',()=>read(),options);
    doc.addEventListener('click',e=>read({tap:true,option:!!e.target.closest(
      '.fw-acts[aria-label="고르기"] .choice,.chat-opt,.a2-confirm,.we-choice,.wm-apply,.wm-routes button,.lunch-row'
    )}),{...options,capture:true});
    status.hidden=true;
    frame.hidden=false;
  };
  frame.src='../';
}
