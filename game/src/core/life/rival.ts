import {type Feature, type State, type Book, change, note, val, week, once, selected, type Action} from './shared'
export const feature:Feature={title:'팬과 경쟁 팀',view(s,b,m,R){
 const post=s.feed?.posts.find(p=>p.author===m.id&&p.at<=(s.day*1440+s.minute)&&!p.personalId)
 const rank=s.activity?.ranks.at(-1)
 const rival=rank?.top.find(n=>n!==s.group.name)
 const actions:Action[]=[]
 let detail=post?m.name+' · D'+(Math.floor(post.at/1440)+1)+' 원본\n'+post.text:'공개된 멤버 글이 없습니다.'
 if(post&&!b.numbers['covered'+post.id])actions.push({id:'cover',personal:true,label:'원본과 함께 소개',run(){
 b.numbers['covered'+post.id]=1;b.text.lastPost=post.id
 change(s,R,'post'+post.id,[{kind:'group',key:'fandom',by:2}])
 note(s,b,m.name+' · D'+(Math.floor(post.at/1440)+1)+' 게시물 소개 · '+post.text.slice(0,36))
 }})
 if(rank&&rival){
 detail+='\n최근 '+rank.rank+'위 · '+rival+' 대응'
 if(b.numbers.rival!==rank.day)for(const collab of [true,false])actions.push({id:collab?'collab':'own',label:collab?'합동 챌린지':'우리 팀 라이브',personal:true,run(){
 b.numbers.rival=rank.day
 change(s,R,'rank'+rank.day,[{kind:'group',key:collab?'popularity':'fandom',by:collab?1:4},{kind:'state',member:m.id,stat:'stamina',by:collab?-4:-8}])
 note(s,b,collab?rival+'와 챌린지를 진행했다.':'단독 라이브로 팬들과 만났다.')
 }})
 }
 return {detail,actions}
}}
