// 회사 통장 · 행동력 · 대화권 · 매니저 역량. 숫자 규칙은 그대로.
import type {GameState} from '../../core/model';
import {R} from '../../game';
import {paidMode} from '../edition-store';
import {linkOpen} from '../../core/chat';
import {cashToday} from '../work-summary';
import {CashFlow} from '../CashFlow';
import {VigorChip} from '../VigorGate';
import {ChatChip} from '../Home';
import {StudioMeter} from '../Studio';
import {StatusBand} from '../HomeBits';
import {available} from '../../core/studio';
import {T,signed,won,img,Back} from './common';

export function Money({s,back,tickets,manager,members}:{s:GameState;back:()=>void;tickets:()=>void;manager:()=>void;members:()=>void}){
  const cash=cashToday(s);
  return <div class="tr-page tr-money" data-tr="money">
    <i class="tr-backdrop" style={{background:`linear-gradient(#120c24d0,#120c24f4),${img('scene/portrait/practice-room.webp')}`}}/>
    <Back back={back} title={T.money.title}/>
    <div class="tr-cols">
      <div class="tr-panel tr-scroll">
        <p class="tr-balance"><small>{T.money.balance}</small><b>{won(s.company.balance)}</b></p>
        <p class="tr-line"><span>{T.money.start}</span><b>{won(cash.start)}</b></p>
        {cash.entries.map((e,i)=><p class="tr-line" key={i}><span>{e.label}</span><b class={e.by<0?'is-down':'is-up'}>{signed(e.by)}원</b></p>)}
        <p class="tr-line"><span>{T.money.change}</span><b class={cash.total<0?'is-down':'is-up'}>{signed(cash.total)}원</b></p>
        <p class="tr-muted">{T.money.fixed}</p>
        {available(s,R)&&<StudioMeter s={s}/>}
        <StatusBand s={s} line/>
      </div>
      <div class="tr-panel tr-scroll"><CashFlow s={s}/></div>
      <div class="tr-side">
        {!paidMode()&&<><div class="tr-tile"><small>{T.money.vigor}</small><VigorChip/></div>
          <button type="button" class="tr-tile sb-ct" data-tr-tickets aria-label="대화권 상점 열기" onClick={tickets}><small>{linkOpen(s,R)?T.money.tickets:T.money.locked}</small><ChatChip/></button></>}
        <button type="button" class="tr-btn" data-tr-manager onClick={manager}>{T.money.manager} ›</button>
        <button type="button" class="tr-btn" data-tr-members onClick={members}>{T.member.team} ›</button>
      </div>
    </div>
  </div>;
}
