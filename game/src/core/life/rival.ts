import {type Feature,change,note,tally} from './shared'
import {addMove,novaLines,novaNight,rankNight,type Move} from './nova'
import {fixedRival} from '../rival'
const label:Record<Move,string>={collab:'합동 챌린지',own:'우리 팀 라이브',focus:'준비에 집중'}
const sign=(n:number)=>(n>0?'+':'')+n
export const feature:Feature={title:'팬과 경쟁 팀',night(s,b,R){
 const a=s.activity,r=a?.ranks.at(-1)
 if(a&&r?.day===s.day&&r.nova)rankNight(s,b,r.rank,r.nova,r.day-6,R)
 novaNight(s,b,R)
},view(s,b,m,R){
 const post=s.feed?.posts.find(p=>p.author===m.id&&p.at<=(s.day*1440+s.minute)&&!p.personalId)
 const a=s.activity,rank=a?.ranks.at(-1),rival=fixedRival(s,R)
 const actions:ReturnType<Feature['view']>['actions']=[]
 let detail=post?m.name+' · D'+(Math.floor(post.at/1440)+1)+' 원본\n'+post.text:'공개된 멤버 글이 없습니다.'
 if(post&&!b.numbers['covered'+post.id])actions.push({id:'cover',personal:true,label:'원본과 함께 소개',run(){
 b.numbers['covered'+post.id]=1;b.text.lastPost=post.id
 change(s,R,'post'+post.id,[{kind:'group',key:'fandom',by:2}])
 note(s,b,m.name+' · D'+(Math.floor(post.at/1440)+1)+' 게시물 소개 · '+post.text.slice(0,36))
 }})
 const lines=novaLines(s,R)
 if(lines.length)detail=[...lines,'',detail].join('\n')
 const live=a?.phase==='live'&&a.comeback!=null&&s.day>=a.comeback
 if(a&&rival&&s.day>=rival.debut&&(live||rank)){
 // 활동 중에는 순위가 나오는 주마다 한 번, 쉬는 동안에는 마지막 순위에 한 번.
 const from=live?a.comeback!+Math.floor((s.day-a.comeback!)/7)*7:0
 const used=!!rank&&b.numbers.rival===rank.day&&rank.day>=from-1||live&&!!b.nova?.moves.some(x=>x.day>=from)
 if(!used)for(const kind of ['collab','own','focus'] as const){
 if(kind==='focus'&&!live)continue // 이번 주 순위가 있을 때만 뜻이 있다
 const c=R.worldRival.cost[kind],up=Math.round((R.worldRival.push[kind]-1)*100)
 const cost=[...(live?['이번 주 순위 점수 +'+up+'%']:[]),...(c.popularity?['인기 '+sign(c.popularity)]:[]),...(c.fandom?['팬덤 '+sign(c.fandom)]:[]),m.name+' 체력 '+c.stamina,...(kind==='collab'?[rival.name+' 인지도도 오름']:[])]
 detail+='\n'+label[kind]+' · '+cost.join(' · ')
 actions.push({id:kind,label:label[kind],personal:true,run(){
 if(rank)b.numbers.rival=rank.day
 tally(b,'rivalMoves')
 addMove(s,b,kind,R)
 change(s,R,'rank'+(rank?.day??'first'),[...(c.popularity?[{kind:'group' as const,key:'popularity' as const,by:c.popularity}]:[]),...(c.fandom?[{kind:'group' as const,key:'fandom' as const,by:c.fandom}]:[]),{kind:'state',member:m.id,stat:'stamina',by:c.stamina}])
 note(s,b,kind==='collab'?rival.name+'와 챌린지를 진행했다.':kind==='own'?'단독 라이브로 팬들과 만났다.':'홍보를 쉬고 다음 무대를 준비했다.')
 }})
 }
 }
 return {detail,actions}
}}
