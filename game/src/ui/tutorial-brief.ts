import type {VnLine} from './vn-logic';

// 선택 전 본문만 묶는다. 저장된 위치는 원래 대본의 탭 번호로 유지한다.
export function tutorialPages(source:VnLine[],compact:boolean){
  const lines:VnLine[]=[],starts:number[]=[];
  const plain=(l:VnLine)=>!l.cam&&!l.emote&&!l.storyCut&&!l.ceoCut&&!l.standingCue&&!l.rel&&!l.page&&!l.speakerphone&&l.kind!=='result';
  source.forEach((line,index)=>{
    const prev=lines.at(-1);
    if(compact&&prev&&plain(prev)&&plain(line)&&prev.who===line.who&&prev.name===line.name&&
      prev.kind===line.kind&&prev.focus===line.focus&&prev.mood===line.mood&&
      !prev.text.includes('\n')&&prev.text.length+line.text.length<=52){
      lines[lines.length-1]={...prev,text:prev.text+'\n'+line.text};
    }else{
      starts.push(index);
      lines.push(line);
    }
  });
  return {lines,
    save:(page:number)=>starts[page]??page+source.length-lines.length,
    resume:(page?:number)=>page===undefined?undefined:page>=source.length?page-source.length+lines.length:
      Math.max(0,starts.filter(n=>n<=page).length-1)};
}
