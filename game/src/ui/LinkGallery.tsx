import {useRef,useState} from 'preact/hooks';
import {portraitUrl} from './Face';
import './link-gallery.css';

// Art viewer only. Looking at a drawing does not create a contact or advance their story.
export const castArt = [
  ["p01", "임선주", "벚꽃 아래 브이", "room"],
  ["p01-later", "임선주", "수업 인증샷", "room"],
  ["p02", "일신기획 인쇄", "인쇄소 외관", "print"],
  ["p03", "진태건 어머니", "바닷가 투샷", "alley"],
  ["p03-later", "진태건 어머니", "객석 응원봉 셀카", "alley"],
  ["p04", "한유란", "연습실 전신 거울샷", "room"],
  ["p04-later", "한유란", "야외 운동 셀카", "room"],
  ["p05", "백인호", "저녁 식탁에서 웃는 사진", "radio"],
  ["p06", "문해주", "엘리베이터 전신샷", "cinema"],
  ["p06-later", "문해주", "극장 팝콘 셀카", "cinema"],
  ["p07", "윤보람", "차창 옆 셀카", "radio"],
  ["p07-later", "윤보람", "건반 앞 작업 사진", "radio"],
  ["p08", "류다정", "은행나무길 산책 스냅", "stage"],
  ["p09", "권재욱", "야구장 투샷", "stage"],
  ["p09-later", "권재욱", "리허설 마이크", "stage"],
  ["p10", "조수현", "횡단보도 커피 셀카", "stage"],
  ["p11", "고은재", "해안 산책로 뒷모습", "alley"],
  ["p12", "최명우", "네 컷 사진", "cinema"],
  ["p12-later", "최명우", "눈 오는 날 극장 앞 투샷", "cinema"],
  ["p13", "차소영", "해변 뒷모습", "alley"],
  ["p13-later", "차소영", "바닷가 투샷", "alley"],
  ["p14", "정하민", "스케이트보드 스냅", "room"],
  ["p14-later", "정하민", "거울 셀카", "room"],
  ["p15", "배정희", "단풍 산행", "room"],
  ["p15-later", "배정희", "수업 인증샷", "room"],
  ["p16", "일신기획 인쇄", "한솔의 작업 사진", "print"],
  ["p17", "김유리", "극장 고양이", "cinema"],
  ["p17-later", "김유리", "고양이와 객석에서", "cinema"],
  ["p18", "노필재", "반려견 셀카", "alley"],
  ["p18-later", "노필재", "가족과 객석에서", "alley"],
  ["p19", "이운", "노란 목도리와 거울 투샷", "stage"],
  ["p20", "오희섭", "비 오는 창가에서 커피", "radio"],
] as const;
const image=(key:string)=>portraitUrl('art/link-cast/'+key+'.webp');

export function LinkGallery(){
  const [index,set]=useState(0);
  const viewer=useRef<HTMLDialogElement>(null);
  const [key,name,alt,header]=castArt[index]!;
  return <li class="lk-art">
    <details>
      <summary>LINK 원화 모음 · 프로필 {castArt.length}장</summary>
      <p>아직 만나지 않은 인물과 이후의 프로필도 포함돼요.</p>
      <div class="lk-art-grid">
        {castArt.map(([id,who,label],i)=><button key={id} aria-label={who+' · '+label} onClick={()=>{set(i);viewer.current?.showModal()}}>
          <img loading="lazy" src={image(id)} alt={label}/><span>{who}</span>
        </button>)}
      </div>
    </details>
    <dialog ref={viewer} aria-label="LINK 프로필 원화" onClick={e=>{if(e.target===viewer.current)viewer.current?.close()}}>
      <div class="lk-art-card">
        <img class="lk-art-header" src={image('h-'+header)} alt=""/>
        <img class="lk-art-portrait" src={image(key)} alt={alt}/>
        <b>{name}</b><p aria-live="polite">{alt}</p>
        <div><button disabled={!index} onClick={()=>set(index-1)}>이전</button>
          <span>{index+1} / {castArt.length}</span>
          <button disabled={index===castArt.length-1} onClick={()=>set(index+1)}>다음</button></div>
        <button onClick={()=>viewer.current?.close()}>닫기</button>
      </div>
    </dialog>
  </li>;
}

/** 사진첩 탭(임시: D 단계에서 새 사진첩으로 교체). */
export function LinkGalleryTab({s}:{s:{day:number}}){
  return <ul class="chat-rooms lk-list" data-lk-list="gallery">{s.day>=7 && <LinkGallery/>}</ul>;
}
