import {arrived,availableReplies} from './chat';
import type {ChatThread} from './chat-model';
import type {GameState} from './model';

/**
 * 답해야 하루를 마칠 수 있는 이야기 LINK(link-events.ts의 개인톡 · 단톡). 먼저 온 것부터 하나.
 * 고를 답이 없거나 장면이 이미 지나간 대화면 막지 않는다. 주말은 하루를 마치는 길이 달라 막지 않고, 남으면 월요일 밤에 답한다
 */
export function storyWait(s:GameState):ChatThread|undefined{
  if(s.day%7>=5)return;
  return (s.chat?.threads??[]).filter(t=>t.kind!=='call'&&t.tpl.startsWith('lk:')&&t.status==='wait'&&s.link?.ev[t.tpl.split(':')[1]!]?.wait===t.id&&arrived(s,t)&&availableReplies(s,t).length>0)
    .sort((a,b)=>a.at-b.at)[0];
}
