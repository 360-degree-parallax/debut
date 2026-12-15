import {useRef,useState} from 'preact/hooks';
import {portraitUrl} from '../Face';

export const personalPhotos:Record<string,string[]> = {
  S23:['저장 공간 부족 알림이 뜬 승재의 사진첩'],
  S25:['왼쪽에만 신문지를 채워 둔 흰 운동화 한 켤레'],
  S27:['표승재라고 적힌 봉투 위로 삐져나온 인화 사진'],
  S30:['멤버 네 명이 다른 색 펜으로 서명한 사진 뒷면'],
  S34:['검은 무대 의상 안쪽에서 꺼낸 주머니 안감'],
  S36:['담쟁이덩굴 사이로 저녁 햇살이 비치는 골목'],
  S39:['노란 햇빛이 든 흰 벽 앞에서 브이를 하는 승재'],
  S45:['작업실 흡음재 앞에서 얼굴만 크게 찍은 승재'],
  S46:['벚꽃 핀 날 남색 모자를 쓰고 턱을 괸 승재'],
  S47:['하늘을 배경으로 네 명이 둥글게 모여 찍은 인화 사진 앞면'],
  portrait:['노을이 지는 옥상에서 카메라를 정면으로 본 승재'],
  T02:['밥솥 두 대 앞에서 돼지고기 세 팩을 늘어놓은 태건'],
  T16:['손바닥에 옷핀을 한 움큼 올려놓은 태건','가방 안감을 여민 옷핀 두 개'],
  T28:['연습실 왼쪽 끝 에어컨 아래 바닥에 붙인 테이프'],
  T30:['앞꿈치가 닳은 운동화 밑창 두 개'],
  T32:['공연이 끝난 뒤 객석 맨 뒷줄에서 내려다본 무대'],
  T42:['밥과 반찬을 차려 놓고 고기를 한 점 집은 태건'],
  T44:['거울 앞에 가방과 물병이 놓인 연습실'],
  T45:['메모지를 뒤집어 놓고 찍은 도시락'],
  D01:['창가에 앉아 카메라를 올려다보는 도하','햇빛이 뺨에 걸린 도하의 옆얼굴','손바닥에 볼을 기대고 눈을 감은 채 웃는 도하','카메라를 기울여 가까이서 찍은 도하'],
  D36:['나무 책상 위에 놓인 칠이 벗겨진 노란 펜'],
  D38:['푸른 커튼을 닫고 턱을 괸 도하'],
  J55:['붉은 머리와 눈매만 남긴 준희의 대기실 사진'],
  S21:['카메라를 든 승재의 손등에 감긴 끈','노을 진 하늘에 비춰 본 손등에 옅게 남은 두 줄'],
  S24:['돌려받은 책 사이에 꽂힌 승재의 옛 교복 증명사진'],
  S26:['길이가 다른 흰 양말을 늘어놓고 바짓단을 걷어 보는 승재'],
  S38:['작업실에서 휴대폰 화면을 내려다보는 승재','같은 자리에서 렌즈를 바라보는 승재'],
  T13:['반숙 달걀 여섯 쪽을 손가락으로 가리키는 준희와 옆에서 웃는 태건'],
  T17:['얼어붙은 커피 한가운데 꼿꼿이 선 숟가락을 들여다보는 태건'],
  T21:['건조기 앞에서 양말 두 짝을 들어 보이는 태건과 빨래 바구니를 든 도하'],
  T33:['얼음물 옆에 놓인 두 접시. 준희가 집어 가는 쪽은 노른자가 덜 익었다.'],
  T36:['양말 뒤꿈치 겉면에 수놓은 흰 지그재그 무늬','같은 양말을 뒤집자 드러난 실밥과 솔기'],
  D26:['도하가 칠이 벗겨진 노란 펜으로 밑줄을 긋고 있다.'],
  D42:['녹음실 마이크 옆에 도하가 들어 보인 노란 펜. 뚜껑만 파란색이다.'],
  J21:['태건과 나란히 앉아 같은 가는 면을 먹는 준희'],
  J23:['세면대 위 민트색 타이머와 칫솔을 물고 안무를 맞춰 보는 준희'],
  S04:['태건이 찍은 강변 사진. 난간에 초점이 잡혀 웃는 승재가 흐릿하다.','같은 난간에 기대 선 태건을 승재가 찍었다.'],
  S15:['승재의 왼쪽 귀에 달린 작은 은색 귀걸이','준희에게 빌린 별 모양 귀걸이를 보여 주려고 오른쪽 머리를 걷은 승재'],
  S20:['별 풍선이 달린 포토존 의자에 앉아 웃는 승재'],
  T01:['이른 아침 텅 빈 공원에서 운동화 끈을 묶는 태건'],
  T05:['빗길에 흙탕물이 튄 흰 운동화'],
  T37:['햇볕에 내놓은 운동화 한쪽 앞코에 남은 누런 얼룩'],
  D05:['초록색 니트를 입고 가로수 아래에서 찍은 도하','화면이 기울고 도하가 눈을 감은 채 웃음을 터뜨린 순간'],
  D21:['카페에서 이어폰을 끼고 새 음반을 펼쳐 든 도하'],
  book:['체크 이불 위에 모서리를 접어 펼쳐 둔 책'],
  D20:['침대 옆 남색 책과 나란히 놓인 똑같은 파도 무늬 책갈피 두 개'],
  J03:['햄버거 세 개 앞에서 턱을 괸 준희와 사진 아래쪽에 펼쳐진 빈 손바닥'],
  J20:['팔꿈치까지 붙은 포장 테이프를 떼려는 준희'],
  J22:['야시장에서 찌개와 밥을 앞에 두고 젓가락을 든 준희'],
  S01:['검은 민소매를 입은 승재의 흑백 거울 셀카','어깨 너머로 거울을 돌아보는 승재'],
  S03:['앞머리가 눈썹을 덮은 채 베개에 얼굴을 기댄 승재'],
  S05:['불을 끈 작업실에서 흰 이어폰을 낀 승재'],
  T04:['운동을 마치고 수건을 목에 두른 채 벤치에 앉은 태건'],
  T24:['턱 아래에서 올려다본 태건','책 여섯 권 위에 세운 휴대폰에 눈높이를 맞춘 태건'],
  T27:['흰 셔츠를 입고 벽 앞에 반듯하게 선 태건'],
  D03:['분홍 토끼 귀와 하트 필터를 켜고 무표정으로 찍은 도하'],
  D04:['흰 티셔츠 차림의 도하가 젖은 머리로 목에 수건을 걸쳤다.'],
  D17:['창가에서 왼쪽으로 고개를 돌린 도하의 옆얼굴'],
  D28:['촬영장 카메라 두 대 중 오른쪽을 바라보는 도하'],
  J28:['재채기가 나오기 직전 눈을 꼭 감은 준희'],
  J29:['무릎이 크게 찍힌 타이머 사진 오른쪽에 준희의 작은 손하트'],
  J30:['입술 옆에 분홍색 립밤을 들어 보이는 준희'],
  J31:['두 손으로 만든 커다란 하트 사이로 웃는 준희'],
  S18:['왼쪽 끝 승재 쪽으로 빛이 번진 강변 단체사진'],
  S22:['파란 하늘 아래 카메라를 내려다보는 네 사람'],
  S51:['승재가 타이머를 맞추는 동안 태건 옆 한 자리를 비워 둔 세 사람'],
  S52:['태건 왼쪽이 비어 있는 시험 사진','화면 왼쪽에 흔들린 소매와 아래쪽에 검은 끈을 묶은 운동화가 걸렸다.'],
  D18:['김 서린 창에 손끝으로 그린 네 사람과 옆 유리에 비친 그림'],
  D19:['도하의 눈만 화면 아래에 걸리고 뒤로 세 사람이 얼굴을 내밀었다.'],
  J16:['준희 옆에서 만두 두 개를 덜어 간 도하'],
  J17:['냉장고 선반에 준희 이름을 붙인 간식 세 봉지'],
  J33:['두 손으로 휴대폰을 든 준희와 거울 오른쪽 위에 걸린 손'],
  X01:['가스레인지 위에서 끓는 미역국'],
  T14:['장을 풀어 놓는 승재와 태건 앞에 요구르트 두 묶음'],
  T15:['아침 햇살이 드는 식탁에 놓인 삶은 밤'],
  T46:['왼쪽에 태건, 오른쪽에 도하. 수저와 밥그릇 네 개를 차려 놓은 식탁'],
  T47:['아침에 차 안에서 찍은 빵과 우유'],
  T48:['파란 뚜껑 하나를 포함해 네 가지 색으로 구분한 국통'],
  T49:['예약 표시가 꺼진 밥솥과 김이 나는 밥 한 그릇'],
  T50:['왼쪽에 도하, 오른쪽에 태건. 자리를 바꿔 앉은 두 사람과 맞은편에서 뻗은 손들'],
  S14:['메뉴판 너머로 물티슈를 들고 웃는 태건'],
  S17:['승재가 찍은 노을 진 골목의 태건','같은 골목에서 태건이 찍어 준 승재'],
  S50:['준희가 포착한 승재의 웃음. 오른쪽 눈이 먼저 감겼다.'],
  S53:['보랏빛 객석을 배경으로 도하가 찍어 준 승재'],
  T25:['태건이 뻗은 팔을 아래에서 받쳐 주는 준희의 손'],
  T26:['야외 무대에서 모자 챙을 들어 올린 태건'],
  D15:['도하 얼굴 너머 파란 수국에 초점이 맞은 사진'],
  D16:['의자에 웅크리고 과자 봉지를 뜯으며 웃는 도하'],
  D22:['레코드숍 앞에서 니트 소매를 접는 도하'],
  D29:['창가 화분에 넓게 펼쳐진 초록 잎'],
  J26:['옷 가게 거울 앞에서 하늘색 비니를 써 보는 준희'],
  J27:['비니를 벗고 머리카락이 솟은 걸 발견한 준희'],
  J32:['줄무늬 셔츠를 입고 음반 가게 앞을 걷는 준희','쇼윈도에 얼굴이 비친 준희의 옆모습'],
  J48:['대기실 복도에서 옷깃을 만지며 웃는 준희'],
  D13:['창틀에 기댄 도하','고개를 숙이고 휴대폰을 보는 도하','창밖을 보며 웃는 옆모습','고개를 돌려 어깨 너머를 보는 순간','카메라를 바라보는 도하','입을 가리고 눈을 감은 채 웃는 도하'],
  J14:['세면대 앞에서 찍은 준희','앞머리를 손으로 짚어 보는 준희','고개를 기울이고 활짝 웃는 준희','거울에 옆얼굴도 함께 찍힌 셀카'],
  S13:['현관 거울 앞의 승재와 문을 잡은 손','옆으로 서서 슬리퍼를 든 승재'],
  S16:['작업실에서 렌즈를 바라보는 승재'],
  S19:['안경을 벗은 승재의 콧등에 남은 자국'],
  T23:['렌즈를 닦기 전 뿌옇게 찍힌 태건','렌즈를 닦은 뒤 양말 무늬까지 선명해진 사진'],
  T18:['크기순으로 늘어놓은 반찬통 뚜껑'],
  T20:['면 굵기가 다른 국수 두 그릇'],
};

// The original and Junhee’s later quote show the same pair in the same order.
personalPhotos.recordShop=personalPhotos.J32!;

// Reuse the timer test frame in the follow-up only. The original cannot reveal the result.
export function personalFrame(id:string,index:number){
  if(id==='S52'&&index===0)return 'S51-1';
  return (id==='recordShop'?'J32':id)+'-'+(index+1);
}

export function personalPath(id:string,index:number){
  return 'art/pulse/personal/'+personalFrame(id,index)+'.webp';
}

export function PersonalPulse({id,fallback}:{id:string;fallback:string}){
  const [index,set]=useState(0);
  const [failed,fail]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const start=useRef<[number,number]|undefined>(undefined);
  const frames=personalPhotos[id]!;
  const count=frames.length;
  const move=(delta:number)=>set(i=>Math.max(0,Math.min(count-1,i+delta)));
  const src=portraitUrl(personalPath(id,index));
  const image=()=>failed?<div class="pu-attachment">{fallback}</div>:
    <img src={src} alt={frames[index]} loading="lazy" draggable={false} onError={()=>fail(true)}/>;
  const controls=()=>count>1&&<div class="pu-steps">
    <button type="button" aria-label="이전 사진" disabled={!index} onClick={()=>move(-1)}>‹</button>
    <span aria-live="polite">{index+1} / {count}</span>
    <button type="button" aria-label="다음 사진" disabled={index===count-1} onClick={()=>move(1)}>›</button>
  </div>;
  return <div class="pu-personal" onKeyDown={e=>{
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();move(e.key==='ArrowLeft'?-1:1)}
  }} onTouchStart={e=>{
    const t=e.touches[0];start.current=t&&e.touches.length===1?[t.clientX,t.clientY]:undefined;
  }} onTouchEnd={e=>{
    const t=e.changedTouches[0],p=start.current;start.current=undefined;
    if(!t||!p)return;
    const dx=t.clientX-p[0];
    if(Math.abs(dx)>Math.max(36,Math.abs(t.clientY-p[1])*1.4))move(dx<0?1:-1);
  }}>
    <button class="pu-frame" type="button" disabled={failed} aria-label={frames[index]+' 크게 보기'} onClick={()=>dialog.current?.showModal()}>{image()}</button>
    {!failed&&controls()}
    <dialog ref={dialog} aria-label="사진 크게 보기" onClick={e=>{if(e.target===dialog.current)dialog.current?.close()}}>
      <button class="pu-closephoto" type="button" onClick={()=>dialog.current?.close()}>닫기</button>
      {image()}{controls()}
    </dialog>
  </div>;
}
