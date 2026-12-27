import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
const goals:Record<string,[string,string,string]>={
 T01:['후렴을 혼자 불러 보고 싶어요.','라이브 독창','화음 편곡'],
 T02:['제가 만든 동작을 무대에 올려 보고 싶어요.','안무 제작','댄스 브레이크'],
 T03:['카메라 앞에서 제가 직접 장면을 짜 보고 싶어요.','영상 연출','화보 기획'],
 T20:['제 얘기를 가사로 써도 될까요?','작사','랩 합동 무대']
}
export const feature:Feature={title:'개인 목표',view(s,b,m,R){
 const g=goals[m.id],k='story'+m.id,phase=val(b,k),rel=s.rel.mgr[m.id]
 if(!g||!rel)return {detail:'다음 면담을 기다립니다.',actions:[]}
 const acts:Action[]=[]
 let detail=m.name+' · '+g[0]
 if(!phase)acts.push({id:'hear',label:'목표를 들어 본다',personal:true,run(){
 b.numbers[k]=1;b.numbers['next'+k]=s.day+3;note(s,b,detail)
 }})
 else if(phase===1){
 detail+='\n사흘 뒤부터 계획을 함께 정할 수 있습니다.'
 if(s.day>=val(b,'next'+k))for(const n of [1,2])acts.push({id:'path'+n,label:g[n]+' 제안',personal:true,run(){
 if(n===2&&(rel.rapport<30||m.state.stamina<45)){note(s,b,m.name+' · 아직 그 방향은 부담스러워요. 다음에 다시 얘기해요.');return}
 b.numbers[k]=2;b.text[k]=g[n]!;b.numbers['next'+k]=s.day+7
 note(s,b,m.name+' · '+g[n]+' 준비 시작')
 }})
 }else if(phase===2){
 detail=m.name+' · '+b.text[k]+' 준비 중. D'+(val(b,'next'+k)+1)+'부터 결과 확인'
 if(s.day>=val(b,'next'+k))acts.push({id:'finish',label:'준비한 결과를 본다',personal:true,run(){
 b.numbers[k]=3
 const solo=b.text[k]===g[1]
 b.text['outcome'+m.id]=b.text[k]+(solo?' 첫 개인 작품 완성':' 팀 프로젝트 공개')
 change(s,R,'story'+m.id,[{kind:'skill',member:m.id,skill:solo?'stage':'comm',by:1}])
 note(s,b,m.name+' · '+b.text['outcome'+m.id])
 }})
 }else detail=m.name+' · '+b.text['outcome'+m.id]
 return {detail,actions:acts}
}}
