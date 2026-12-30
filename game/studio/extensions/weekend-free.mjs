export function register({config,number}){
  if(!config('weekend-free'))return
  const add=(key,label,max=20,integer=true,min=0)=>number('weekend-free',[key],'주말 탐방과 자율 사건',label,min,max,{integer})
  add('chance','평일 자율 사건 기본 확률 (%)',100)
  add('recall','자율 사건을 기억하는 기간 (일)',28,true,1)
  add('lasting','주말 선택을 반영하는 기간 (일)',14,true,1)
  const destinations={quiet:'안정 선호',practice:'재도전 선호',talk:'대화 선호',stage:'무대 실수',conflict:'멤버 갈등',broadcast:'방송 논란',training:'연습 실패'}
  for(const [id,name] of Object.entries(destinations))add(id,name+' · 0 음반점 / 1 독립 서점 / 2 영화관 / 3 빵집',3)
  add('repeat','같은 장소 재방문 배율 (배)',1,false)
  add('xp','탐방 매니저 경험',3,false)
  add('interest','자율 사건 효과',10)
  add('rapport','동행 신뢰 증가',5)
  add('mental','대화 멘탈 회복')
  add('drive','연습 계획 의욕 증가')
  add('energy','쉬기 체력 회복')
  add('bonus','선호한 장소 방문 시 멘탈 회복')
}
