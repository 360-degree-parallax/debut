import { background } from './backgrounds';
import { useState } from 'preact/hooks';
import { incidentDef, optionOpen } from '../core/incidents';
import type {GameState,Incident} from '../core/model';
import {intro,rewind,firstTake,lockTake,playback,bagTake,messages,endings,name,doorState} from '../core/door-story';
import { R } from '../game';
import { LinkStory } from './LinkStory';
import { VnStage } from './VnStage';
import { PRACTICE_BG } from './new-art';

const actors:Record<string,string>={'도':'T03','승':'T01','나':'manager'};
function script(text:string){
 return text.split('\n').map(line=>{
  const who=line[1]===' '?actors[line[0]!]:undefined;
  return {who:who??'',text:who?line.slice(2):line,name:who==='T01'?'표승재':who==='T03'?'남도하':''};
 });
}
const closing:Record<string,string>={
 lock:'나 응. 이제 보인다.\n남도하가 재생 막대를 조금 앞으로 당겼다. 이번에는 나한테도 어디를 봐야 하는지 안 알려 줬다.',
 again:'나 솔직히 말하면 잘 모르겠어. 한 번 더 찍을까?\n도 네.\n대답이 어찌나 빨랐는지 내가 물어보기도 전에 한 줄 알았다. 남도하가 표승재한테 뛰어갔다.',
 bag:bagTake,trim:'승 저 부르는 소리요. 거기만 빼 주시면 돼요.\n표승재가 내 이어폰을 한쪽 빌려 갔다. 무음인 구간을 세 번이나 돌려 들었다.',
 edit:'표승재가 소리를 지운 자리에 남도하, 세 글자를 쳐 넣었다.\n승 이건 올려도 돼요. 도하야, 너도 봐 봐.\n도 네. 이렇게 주세요.',
 private:'표승재가 내 휴대폰을 돌려줬다.\n승 저거 지우지는 마세요.',
 mirror:'거울 맨 끝에 표승재가 뛰어오는 게 보였다. 내가 연습실 문만 들여다보는 동안 남도하는 거울을 보고 있었다.',
};

export function DoorScene({s,inc,choose,close}:{s:GameState;inc:Incident;choose:(i:Incident,id:string)=>void;close:()=>void}){
 const [page,setPage]=useState(0),[watched,watch]=useState(false),[branch,open]=useState('');
 const done=inc.status!=='open',picked=inc.chosen??'';
 if(inc.id==='door_shoot'||inc.id==='door_mirror'){
   const mirror=inc.id==='door_mirror';
   const scene=done?closing[picked]!:mirror?'표승재가 연습실에 세워 놓은 삼각대가 문 쪽으로 조금 기울어 있었다.\n승 여기요. 저 나오는 데.\n문밖에는 아무도 없었다. 표승재가 화면 구석의 거울을 두드렸다.':branch==='lock'?lockTake:branch==='play'?playback:firstTake;
   const options=mirror?[['mirror','거울에 비친 쪽을 쓰자.'],['private','우리끼리만 보자.']]:
    branch==='lock'?[['lock','응. 이제 보인다.'],['again','잘 모르겠어. 한 번 더 찍을까?']]:
    branch==='play'?[['trim','부르는 부분은 빼자.'],['edit','둘이 편집해 줄래?'],['private','우리끼리만 보자.']]:
    [[':lock','잠그고 다시 찍어 보자.'],['bag','승재야, 이번에는 문 열고 들어가 봐.'],[':play','방금 찍은 거 같이 볼래?']];
   return <VnStage key={branch+picked} state={s} label={name} chapter="연습실 문 앞" modal="wide" bg={background('BG06A')}
    attrs={{'data-inc-place':'','data-inc-done':inc.status}} cast={[{id:'T01',kind:'member'},{id:'T03',kind:'member'}]} lines={script(scene)}
    onFinish={done?close:undefined} choices={done?undefined:<ol class="choices fw-acts">{options.map(([id,label])=><li key={id}>
    <button class="choice k-go fw-go opt" onClick={()=>id!.startsWith(':')?open(id!.slice(1)):choose(inc,id!)}><span class="c-body"><span class="c-label">{label}</span></span></button>
   </li>)}</ol>}/>;
 }
 const offer=!!inc.story?.door,doha=inc.id==='door_message';
 const keptMirror=inc.id==='door_private'&&s.incidents.some(i=>i.id==='door_mirror');
 const route=offer?(watched?rewind:intro):doha?[messages[0]!,doorState(s)?.cut==='mirror'?messages[1]!.replace('난 네가 얘기해 줘서 알았는데','난 거울을 나중에 봤어'):messages[1]!]:
   ['승 매니저님 혹시 그날 찍은 거 아직 있어요?'];
 const failed=offer&&picked==='plan'&&!inc.story?.prepared;
 const text=done?(failed?'승 그럼 어디까지 준비해서 다시 드리면 돼요?':keptMirror?'승 삼각대 기울어진 거요 그거 저도 보내 주세요\n나 거울에 너 나오는 거?\n승 네 화면 자르기 전 걸로요':endings[picked]??''):route[page]!;
 const options=incidentDef(inc.id)!.options;
 const labels:Record<string,string>={plan:'내가 찍어 줄까? · 기획 1',pass_up:'삼각대 있잖아.',later:'일단 둘이 해 봐.'};
 const button=(label:string,fn:()=>void,disabled=false)=><button key={label} class="chat-opt lk-chip opt" disabled={disabled} onClick={fn}>{label}</button>;
 return <LinkStory key={String(watched)+page+picked} s={s} label={'DAY '+(s.day+1)} id={doha?'T03':'T01'} name={doha?'남도하':'표승재'} title={name}
  lines={script(text).map(l=>({...l,who:l.who.startsWith('T')?'member':l.who}))}
  note={done&&picked==='look'?'48시간 동안 PULSE에서 관련 글을 찾으면 남도하에게 공유할 수 있어요.':undefined}>
  {done?button('계속하기',close):page+1<route.length?button('다음',()=>setPage(page+1)):<>
    {offer&&!watched&&button('도하가 뭐 해 달라는데?',()=>{watch(true);setPage(0)})}
    {options.map(o=>button(labels[o.id]??o.label,()=>choose(inc,o.id),!optionOpen(s,o,R)))}
  </>}
 </LinkStory>;
}
