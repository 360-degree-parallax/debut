export function register({config,number}){
  if(!config('free-time'))return
  const add=(key,label,max=100,integer=true)=>number('free-time',[key],'개별 편성과 자율 시간',label,0,max,{integer})
  add('stamina','자동 휴식 기준 (체력)')
  add('mental','자동 산책 기준 (멘탈)')
  add('trainingCost','개인 연습 소모 (체력)',30)
  add('growth','개인 연습량 (칸)',2,false)
  add('rest','휴식 회복 (체력)',30)
  add('walk','산책 회복 (멘탈)',30)
  add('study','매니저 학습 (경험)',2,false)
  add('meeting','개별 면담 회복 (멘탈)',20)
  add('rapport','개별 면담 신뢰 증가',5)
  const actions=' · 0 보컬 / 1 춤 / 2 랩 / 3 무대 / 4 소통 / 5 휴식 / 6 산책'
  for(const [key,name] of Object.entries({quiet:'사건 후 안정',practice:'사건 후 재도전',talk:'사건 후 대화',grit:'근성',swing:'기복',social:'말수'}))add(key,name+actions,6)
  add('manager','평소 매니저 · 0 지도 / 1 언론 / 2 관찰 / 3 동선',3)
}
