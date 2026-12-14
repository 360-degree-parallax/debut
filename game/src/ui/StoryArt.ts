// Static illustrations never select a different sender or infer an event from the caption.
export const storyPath=(key:string)=>'art/story/'+key+'.webp';
const members=['T01','T02','T03','T20'];
export const linkHeader=(id:string,photo:string,arc?:boolean)=>
  members.includes(id) && !arc && (!photo || photo.startsWith('plain-')) ? storyPath('header-'+id) : undefined;

const articles=['eval1_before','eval1_done','first_video','rival_debut','concept_reveal'];
export function scoopArt(id:string) {
  const key=/^feed:news:([a-z0-9_]+):d\d+$/.exec(id)?.[1];
  return key && articles.includes(key) ? storyPath(key) : undefined;
}

const general=new Map([
  ['mo_lyric','가사 노트와 연필'],['mem_bday','냉장고에 남은 케이크'],
  ['pr_combi_photo','편의점 봉투 두 개'],['lf_lunch','오늘 점심 도시락'],['lf_room_clean','청소를 마친 현관'],
]);
const hobbies=new Map([
  ['T01',['영상 편집','필름 카메라']],['T02',['새벽 러닝','요리']],
  ['T03',['사진 찍히기 연습','바다 수영']],['T20',['청소','일기']],
]);
export function storyAttachment(tpl:string|undefined,from:string,hobby?:string) {
  if(!tpl)return;
  const alt=general.get(tpl);
  if(alt)return {src:storyPath(tpl),alt};
  if(tpl==='lf_hobby_photo' && hobby){
    const index=hobbies.get(from)?.indexOf(hobby)??-1;
    if(index>=0)return {src:storyPath(from+'-'+index),alt:hobby};
  }
}

export const firstTeam=(ids:string[])=>ids.length===4 && members.every(id=>ids.includes(id));
export function depositArt(id:string,kind:'paid'|'settle'){
  return members.includes(id)?storyPath(kind+'-'+id):undefined;
}
export const dormLight=(minute:number)=>storyPath(minute<360||minute>=1200?'dorm-night':minute>=1020?'dorm-pm':'dorm-am');
