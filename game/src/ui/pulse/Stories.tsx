import { fanRecord } from '../../core/pulseStories';
import { archivedPersonal, pulseView } from '../../core/feed';
import { R } from '../../game';
import type {GameState} from '../../core/model';
import { Snapshot } from './PostMedia';
import { portraitUrl } from '../Face';
import {personalPath} from './PersonalPulse';
import { articleShown } from '../../core/road';

const art=import.meta.glob<string>('../../../../04-scenario/pulse-art/*.svg',{eager:true,import:'default',query:'?url'});
/** 새로 그린 팬 프사(DEC-402). 없는 계정은 예전 그림이나 이름 첫 글자를 씀 */
const icons=import.meta.glob<string>('../../../../04-scenario/pulse-art/*-icon.webp',{eager:true,import:'default',query:'?url'});
export function fanArt(id:string,part:'icon'|'cover') {
  const n=fanRecord(id)?.number;
  if(!n)return;
  const drawn=part==='icon'?icons['../../../../04-scenario/pulse-art/'+String(n).padStart(2,'0')+'-icon.webp']:undefined;
  if(drawn)return drawn;
  if(n>20)return;
  return art['../../../../04-scenario/pulse-art/'+String(n).padStart(2,'0')+'-'+part+'.svg'];
}
/** 익명 글의 얼굴 자리: 게임의 팬 계정 그림 가운데 글마다 같은 것. */
export function anonArt(key:string) {
  const icons=Object.keys(art).filter(k=>k.endsWith('-icon.svg')).sort();
  let h=0;for(const c of key)h=(h*31+c.charCodeAt(0))%9973;
  return art[icons[h%icons.length]!];
}
export function scraps(s:GameState) {
  const posts=pulseView(s,R,200);
  return (s.feed?.scraps??[]).flatMap(id=>{
    const post=posts.find(p=>p.id===id)??archivedPersonal(s,R,id);
    return post&&!post.scheduled?[post]:[];
  });
}
const stills:Record<string,string>={'m:T01':'S45','m:T02':'T04','m:T03':'D01','m:T20':'J31'};
export function OfficialPhoto({ids,label,material}:{ids:string[];label:string;material:string}){
  // 합동 영상 공개본(F0): 실제 영상 화면은 없어 네 명 사진을 쓰고, 어느 거리인지만 귀퉁이에 적음
  if(material.startsWith('film:'))return <span class="ot-film"><OfficialPhoto ids={ids} label={label} material="group"/><small>▷ {label.split('· ').at(-1)}</small></span>;
  if(material==='group'&&ids.length===4&&['T01','T02','T03','T20'].every(id=>ids.includes(id))) {
    return <img class="pu-snapshot ot-photo" src={portraitUrl(personalPath('S22',0))} alt={label}/>;
  }
  if(material.startsWith('article:'))return <img class="pu-snapshot ot-photo" src={portraitUrl(articleShown(material.slice(8)))} alt={label}/>;
  const photo=stills[material];
  if(photo&&ids.length===1&&material==='m:'+ids[0]&&!label.includes(' — ')){
    return <img class="pu-snapshot ot-photo" src={portraitUrl(personalPath(photo,0))} alt={label}/>;
  }
  if(material.startsWith('clip:'))return <span class="ot-clip"><Snapshot ids={ids.filter(id=>id!=='T01'||material==='clip:solo')} label={label}/><small>▷ {label}</small></span>;
  return <Snapshot ids={ids} label={label}/>;
}
