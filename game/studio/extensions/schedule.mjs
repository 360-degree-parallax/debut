export function register({config,number}){
  const rules=config('schedule')
  if(!rules)return
  for(const [id,card] of Object.entries(rules)){
    if(!card.skill)continue
    const group='세 칸 일정 · '+card.name
    number('schedule',[id,'limit'],group,'주간 횟수 (0은 제한 없음)',0,7,{integer:true})
    for(const [kind,label] of [['success','성공'],['fail','실패'],['always','고정']]){
      for(const key of Object.keys(card[kind])){
        const money=key==='co.balance',limit=money?2000000:100
        number('schedule',[id,kind,key],group,label+' · '+key,-limit,limit,{integer:money})
      }
    }
  }
}
