// 대화 줄 수와 저장된 커서는 유지한다. 반전은 해당 줄을 읽을 때만 표시한다.
export function callCue(script:string, index:number, last:boolean):string {
  switch(script){
    case 'tut:call:d2:redial': return '스피커폰';
    case 'tut:call:d2:ask': return '발신 · 표승재';
    case 'tut:call:d2:favor': return '수신 · 표승재';
    case 'call_urgent': return '연습실 화장실 · 호흡 곤란';
    case 'call_fan_worry': return '숙소 앞 · 낯선 사람';
    case 'call_night_talk': return '숙소 앞';
    case 'call_homesick': return '집 이야기';
    case 'lk:phone04:talk': return last?'댓글에 새 답글':'보내 준 댓글';
    case 'lk:phone12:talk': return last?'오디션 대본 · 배역 소개':'오늘 오디션';
    case 'lk:phone20:talk': return '이전 휴대폰 · 차단 목록';
    case 'lk:rice:pot': return index===0?'':'아침 식사 · 인원 확인';
    case 'lk:d:d1': return '편의점 · 촬영 시간 확인';
    case 'lk:ep04:b4': return index>=3?'칭찬 메시지 · 캡처':'';
    case 'lk:drawing:b3': return last?'LINK · 보낸 메시지':index>=2?'그림 아래 답글':'';
    case 'lk:ep06:b3a': return last?'옆에서 기다리는 형들':index>=2?'내일 일정':'';
    default: return '';
  }
}
