import {render, type ComponentChildren} from 'preact';
import {useEffect,useState} from 'preact/hooks';
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
import './src/ui/tokens.css';
import './src/ui/kit.css';
import {Button,IconButton,Sheet,CheckRow,Tabs,Card,Notice,Field,Toast} from './src/ui/kit';

function Example({title,tag,code,children}:{title:string;tag:string;code:string;children:ComponentChildren}){
  return <div class="entry">
    <div class="line"><h2>{title}</h2><span class="tag">{tag}</span></div>
    {children}
    <details><summary>사용 코드</summary><pre>{code}</pre></details>
  </div>;
}

function Catalog(){
  const [show,setShow]=useState(false), [skip,setSkip]=useState(false), [draft,setDraft]=useState(false);
  const [tab,setTab]=useState('ready'),[name,setName]=useState('');
  const [rows,order]=useState(['연습','멤버','팬']);
  const [toast,notify]=useState({message:''});
  const tell=(message:string)=>notify({message});
  useEffect(()=>{
    if(!toast.message)return;
    const timer=setTimeout(()=>tell(''),3000);
    return ()=>clearTimeout(timer);
  },[toast]);
  const open=()=>{setDraft(skip);setShow(true)};
  function move(i:number,d:number){
    const next=rows.slice();
    next.splice(i+d,0,...next.splice(i,1));
    order(next);
    tell(next[i+d]+' 항목을 '+(i+d+1)+'번째로 옮겼어요.');
  }
  return <>
    <div class="bar"><div class="logo">DEBUT!</div><span class="tag">UI KIT　/　01　·　PREACT</span></div>
    <h1>UI 컴포넌트</h1>
    <p>게임과 같은 부품을 직접 눌러보세요. 이곳에서 바꾼 값은 게임에 저장되지 않아요.</p>
    <div class="swatches">{['#FF895E','#C2A6FF','#9DE2CB','#FFD077','#91C0FF'].map((c,i)=>
      <div key={c} style={'--sw:'+c}>{['HOME','PULSE','BUZZ','SCOOP','POST'][i]}</div>)}</div>
    <div class="columns"><div>
      <Example title="오늘의 일정" tag="CARD / SHEET" code={'<Card>합동 연습</Card>\n<Sheet label="오늘의 일정" onDismiss={close}>…</Sheet>'}>
        <div class="sample"><img src="/studio/day.webp" alt="낮의 연습실"/>
          <Card><div class="line"><div><span class="tag">09:00 — 13:00</span><h2>합동 연습</h2></div>
            <Button variant="accent" onClick={open}>일정 확인</Button></div></Card>
        </div>
      </Example>
      <Example title="버튼과 피드백" tag="BUTTON / TOAST" code={'<Button variant="primary" onClick={save}>저장</Button>\n<Toast message={message} />'}>
        <div class="actions">{(['primary','secondary','quiet'] as const).map((v,i)=><Button key={v} variant={v} onClick={()=>tell(v+' 버튼을 눌렀어요.')}>{['주 행동','보조','글 버튼'][i]}</Button>)}<Button disabled>잠금</Button></div>
      </Example>
      <Example title="보고서 순서" tag="ICON BUTTON" code={'<IconButton label="연습 아래로" onClick={down}>↓</IconButton>'}>
        <div class="stack">{rows.map((r,i)=><div class="line" key={r}><strong>{i+1}　{r}</strong><div class="actions">
          <IconButton variant="secondary" disabled={!i} label={r+' 위로'} onClick={()=>move(i,-1)}>↑</IconButton>
          <IconButton variant="secondary" disabled={i===rows.length-1} label={r+' 아래로'} onClick={()=>move(i,1)}>↓</IconButton>
        </div></div>)}</div>
      </Example>
    </div><div>
      <Example title="시작 전 상태" tag="TABS / NOTICE" code={'<Tabs label="일정 상태" items={items} value={tab} onSelect={setTab}/>\n<Notice tone="warning">태건의 체력이 낮아요.</Notice>'}>
        <Tabs label="일정 상태" value={tab} onSelect={setTab} items={[
          {id:'ready',label:'정상',panel:<Notice>예정된 연습을 시작할 수 있어요.</Notice>},
          {id:'low',label:'주의',panel:<Notice tone="warning">태건의 체력이 낮아요.</Notice>},
          {id:'stop',label:'실행 불가',panel:<Notice tone="blocked">태건은 오늘 휴가예요. 오후 연습 멤버를 바꿔 주세요.</Notice>}
        ]}/>
      </Example>
      <Example title="확인 설정" tag="CHECK ROW" code={'<CheckRow checked={skip} onChange={setSkip}>다음부터 주의할 일이 없으면 바로 시작</CheckRow>'}>
        <CheckRow checked={skip} onChange={setSkip}>다음부터 주의할 일이 없으면 바로 시작</CheckRow>
        <CheckRow checked={false} onChange={()=>{}} disabled>잠긴 상태</CheckRow>
      </Example>
      <Example title="텍스트 입력" tag="FIELD" code={'<Field label="그룹 이름" value={name} onInput={e=>setName(e.currentTarget.value)} />'}>
        <Field label="그룹 이름" placeholder="이름 입력" value={name} onInput={e=>setName(e.currentTarget.value)}
          hint={'예시 입력　'+Array.from(name).length+' / 12'} error={Array.from(name).length>12?'예시에서는 12자까지 입력할 수 있어요.':undefined}/>
      </Example>
    </div></div>
    {show&&<Sheet label="오늘의 일정" onDismiss={()=>setShow(false)}>
      <div class="line"><h2>오늘의 일정</h2><IconButton label="닫기" onClick={()=>setShow(false)}>×</IconButton></div>
      <p>09:00 — 13:00　합동 연습</p>
      <CheckRow checked={draft} onChange={setDraft}>다음부터 주의할 일이 없으면 바로 시작</CheckRow>
      <div class="actions"><Button onClick={()=>setShow(false)}>취소</Button>
        <Button variant="accent" onClick={()=>{setSkip(draft);setShow(false);tell('예시 설정을 적용했어요.')}}>설정 적용</Button></div>
    </Sheet>}
    <Toast message={toast.message}/>
  </>;
}
render(<Catalog/>,document.getElementById('catalog')!);
