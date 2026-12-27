import {R} from '../src/game';
import {replyChat,threadOptions} from '../src/core/chat';
import type {GameState} from '../src/core/model';
import {storyWait} from '../src/core/story-wait';

/** 평일 밤에 답해야 하루를 마치는 이야기 LINK에 모두 첫 답으로 답한다 */
export function answerStories(s:GameState):void{
  for(let t=storyWait(s),n=0;t&&n<20;t=storyWait(s),n++)if(!replyChat(s,t.id,threadOptions(s,t)[0]!.id,R))throw Error('답하지 못함 '+t.id);
}
