import type {ComponentChildren} from 'preact';

/**
 * 「그날의 장면」 자리(DEC-197 하루 화면). 하루 화면에서 그날 있었던 일을 보이는 곳은 여기 하나.
 * 방송 날 화면(DEC-204, stage-day)은 나중에 이 자리에 들어옴: DayScreen이 DayScene 대신 그 화면을 고름.
 */
export function DayScene({head,text,gains,extra}:{head:string;text:string;gains:ComponentChildren;
  extra?:{title:string;cta:string;open:()=>void}}){
  return <div class="df-story">
    <strong class="df-dow">{head}</strong>
    <p>{text}</p>
    <p class="df-gains">{gains}</p>
    {extra&&<button class="df-extra" onClick={extra.open}>{extra.title}<span>{extra.cta}　›</span></button>}
  </div>;
}
