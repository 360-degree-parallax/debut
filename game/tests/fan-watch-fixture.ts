import {R} from '../src/game';
import {draft} from '../src/core/studio';
import {debuted} from '../src/dev/saves';
export {debuted};

type S=ReturnType<typeof debuted>;
/** 그날 넷이 함께 찍었다는 영수증(studio.recordStudio가 남기는 모양) */
export function shoot(s:S,day=s.day,id=`shoot:${day}`,note='네 명 합동 촬영 완료'){
  s.studio=draft(s,R);
  s.studio.receipts.push({parallel:{},minutes:120,id,day,title:'단체 연습',approach:'routine',grade:'success',task:'practice_group',members:[],note});
  return id;
}
