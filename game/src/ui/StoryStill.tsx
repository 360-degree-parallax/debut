import first from '../../data/day1-practice.json';
import second from '../../data/day2-practice.json';
import { portraitUrl } from './Face';
import { storyPath } from './StoryArt';
import { sceneArt } from './scene-art';
import { isRetired } from './scene-stand';
import { isScene, SCENE_H, SCENE_RATIO, SCENE_W } from './scene-focus';

export function Still({src,wide=false}:{src?:string;wide?:boolean}){
  if(!src||isRetired(src))return null;
  const shown=sceneArt(src),scene=isScene(shown);
  return <img loading="lazy" src={portraitUrl(shown)} alt="" width={scene?SCENE_W:384} height={scene?SCENE_H:384}
    style={{display:'block',width:'100%',maxWidth:wide?'none':'320px',height:'auto',aspectRatio:scene?SCENE_RATIO:wide?'2 / 1':'1',objectFit:'cover',objectPosition:'50% 42%',imageRendering:'pixelated',margin:'10px auto',borderRadius:'8px'}}
    onError={e=>{e.currentTarget.style.display='none';}}/>;
}

// Anchor illustrations to the exact cue in the approved practice script.
const cues=[
  [first.opening[0]!.lines[5],'w1-02'],
  [first.opening[0]!.lines[11],'w1-16'],
  [first.opening[2]!.lines[0],'prop-phone'],
  [first.opening[3]!.lines[9],'prop-player'],
  [first.morning[0]!.lines[3],'prop-shoes'],
  [second.start[1]!.lines[9],'w1-09'],
] as const;
export function PracticeStill({day,text}:{day:number;text:string}){
  const cue=cues.find(([line,id])=>day===(id==='w1-09'?1:0) && line===text);
  if(!cue)return null;
  if(cue[1]==='w1-09')return <div style={{width:'min(100%, 96dvh, 520px)',margin:'0 auto'}}><Still wide src={storyPath(cue[1])}/></div>;
  return <Still src={storyPath(cue[1])}/>;
}
