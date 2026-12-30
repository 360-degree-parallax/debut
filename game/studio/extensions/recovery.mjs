export function register({config,number}){
  const rules=config('recovery')
  if(!rules)return
  const add=(path,label,max,min=0)=>number('recovery',path,'사건 후속 대응',label,min,max)
  add(['days'],'개인 기억 유지 (일)',28,1)
  add(['mental'],'이 값 미만이면 안정 우선 (멘탈)',100)
  add(['pressure'],'미해결 부담 (%p)',20)
  add(['ready'],'준비한 멤버 가산 (%p)',20)
  add(['benefit'],'팀 방침 가산 (%p)',20)
  add(['cost'],'팀 방침 감점 (%p)',20)
  const titles={broadcast:'방송',stage:'무대',practice:'연습',conflict:'갈등'}
  const answers={cover:'보호',review:'검토',line:'선 긋기',comfort:'위로',cause:'원인 확인',retry:'재도전',mediate:'중재',each:'각자 연습'}
  for(const [kind,title] of Object.entries(titles)){
    for(const id of Object.keys(rules.policy[kind])){
      add(['policy',kind,id],title+' · '+answers[id]+' → 0 자율 / 1 보호 / 2 반복 / 3 조율',3)
    }
  }
}
