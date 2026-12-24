import { memberImg } from './member-art';
import { faceArt } from './LinkSide';
import { useBack } from './navigation';
// LINK 프로필 카드(전체 화면, DEC-242)와 업무 연락처 카드.
// 숨김 값은 안 씀. 관계는 호감도 · 신뢰도 · 경계심 이름과 숫자(수첩 멤버 카드와 같은 memberRel). 글은 data/chat.json profiles.ui · relStages(자리글 → Codex).
import { useEffect } from 'preact/hooks';
import { CHAT, profileOf, roomName, stageOfMember } from '../core/chat';
import { savedNameAt } from '../core/link-status';
import { given } from '../core/talk';
import { render } from '../text/josa';
import type { GameState } from '../core/model';
import { R, act } from '../game';
import { portraitUrl } from './Face';
import { rooms } from './link-rooms';
import { memberRel } from './notebook-view';
import { linkContact } from './link-contacts';
import { pfpPath } from './Pfp';

import { memberColor } from './vn-logic';
import './link.css';
import './link-pt.css';

type Run = (f: (s: GameState) => unknown) => void;
const UI = CHAT.profiles.ui as Record<string, string | Record<string, string>>;
const ui = (k: string) => UI[k] as string;
const ROOM_BG = 'scene/portrait/ceo-office.webp';
const MANAGER_ART = 'art/manager-id.png'; // 매니저 그림은 한 장(지금 판은 성별 f만 고름)
/** 단계 카드 배경(DEC-295): 그 멤버의 프로필 배경 가운데 사람이 없는 그림만. 차례 = 다섯 단계. */
const CARD_BGS: Record<string, string[]> = {
  T01: ['link-pfp/plain-sky', 'link-pfp/plain-mic', 'story/header-T01', 'link-pfp/plain-window', 'link-pfp/ma-seungjae-sneakers'],
  T02: ['link-pfp/plain-sneakers', 'story/header-T02', 'link-pfp/ma-taegun-door-memo', 'link-pfp/ma-taegun-eggroll', 'link-pfp/ma-taegun-empty-desk'],
  T03: ['link-pfp/plain-mirror', 'link-pfp/ma-doha-alley', 'link-pfp/ma-doha-lane', 'story/header-T03', 'link-pfp/plain-sky'],
  T20: ['link-pfp/plain-window', 'link-pfp/down-rain', 'story/header-T20', 'link-pfp/ma-junhee-door-wedge', 'link-pfp/ma-junhee-outside-wait'],
};
/** 지금 프사가 사람 없는 그림이면 지금 단계 카드에 씀 */
const NO_PERSON = /^(plain-|mem-|tired-|down-|fired-)/;

/** 「그 사람 폰 속의 나」(DEC-242): 왼쪽 멤버 · 가운데 멤버 폰에 저장된 내 이름 · 오른쪽 이름이 바뀌어 온 다섯 단계와 관계 세 값.
 *  생일 · 출신 · 취미 · 좋아함 · 지난 상태 메시지는 수첩 멤버 화면에서 본다. */
export function LinkCard({ s, id, run, onClose, onTalk, onProfile }: { s: GameState; id: string; run: Run; onClose: () => void; onTalk: () => void; onProfile: () => void }) {
  const p = profileOf(s, id);
  useBack('chat', onClose, 3);
  useEffect(() => { if (p && !p.seen) run((x) => act.chat.seen(x, id)); }, [id, p?.seen]);
  useEffect(() => { run((x) => act.chat.view(x, id)); }, [id, p?.status]); // 카드를 열어 봄(상태 보고 묻기 조건)
  if (!s.members.some((m) => m.id === id)) return null;
  const name = roomName(s, id);
  const c = memberColor(id);
  const photo = p?.photo ?? '';
  const now = NO_PERSON.test(photo) ? pfpPath(photo) : null;
  const stage = stageOfMember(s, id, R);
  const rel = memberRel(s, id);
  const steps = CHAT.profiles.relStages.list.map((def, i) => ({ def, saved: savedNameAt(s, id, i, def.saved, R) }));
  const mine = steps[stage]!;
  const style = c ? { '--mc': c.bg, '--mi': c.ink } as Record<string, string> : undefined;
  const bgs = CARD_BGS[id] ?? [];
  return (
    <div class="lkc lkp" role="dialog" aria-modal="true" aria-label={`${name} 프로필`} style={style} data-lk-card={id}>
      <img class="lkp-room" src={portraitUrl(ROOM_BG)} alt="" decoding="async" />
      <div class="lkp-glow" aria-hidden="true" />
      <img class="lkp-art" {...memberImg(portraitUrl(faceArt(id)), 'half', { aspect: 0.93, screen: 'link' })} alt="" decoding="async" />
      <div class="lkp-shade" aria-hidden="true" />
      <p class="lkp-title">{render(ui('cardTitle'), { 이름: given(name) })}</p>
      <button class="lkc-x" onClick={onClose}>{ui('cardClose')}</button>
      <ol class="lkp-steps" aria-label={ui('cardStages')}>
        {steps.map((x, i) => {
          const at = i === stage ? 'now' : i < stage ? 'past' : 'next';
          const bg = at === 'now' && now ? now : bgs[i] && `art/${bgs[i]}.webp`;
          // 위치: 다섯 장이 겹쳐 놓이고 지금 장만 큼. 지난 장은 뒤에서 왼쪽 글, 아직인 장은 오른쪽 글(이름이 안 잘리게)
          const tilt = Math.max(-9, Math.min(9, (i - stage) * 4));
          return (
            <li key={x.def.id} class={at} aria-current={at === 'now' ? 'step' : undefined}
              style={{ '--i': i, '--after': i > stage ? 1 : 0, '--r': `${at === 'now' ? 2 : tilt}deg`, zIndex: at === 'now' ? 10 : at === 'past' ? i + 1 : 9 - i } as Record<string, string | number>}>
              {bg && <img class="lkp-bg" src={portraitUrl(bg)} alt="" decoding="async" />}
              <img class="lkp-me" src={portraitUrl(MANAGER_ART)} alt="" decoding="async" />
              <b class="lkp-saved">{i <= stage ? x.saved : x.def.name}</b>
              {at === 'now' && <span class="lkp-stage">{x.def.name}</span>}
            </li>
          );
        })}
      </ol>
      {rel && (
        <ul class="lkc-bars" aria-label={rel.head}>
          {rel.bars.map((b) => (
            <li key={b.key} data-rel={b.key}>
              <span class="lkc-bl">{b.label}</span>
              <b class="num lkc-bv">{b.value}</b>
              <span class="lkc-bt" role="img" aria-label={`${b.label} ${b.value} / 100`}><span class="lkc-bf" style={{ width: `${Math.round(b.pct / 5) * 5}%` }} /></span>
            </li>
          ))}
        </ul>
      )}
      <div class="lkp-cap">
        <h2 class="lkc-name">{name}</h2>
        <p class={`lkc-status ${p?.status ? '' : 'empty'}`}>{p?.status ?? ''}{!p?.status && ui('cardEmptyStatus')}</p>
      </div>
      <div class="lkc-acts">
        <button data-lk-act="profile" onClick={onProfile}>{ui('profileNote')}</button>
        <button class="primary" data-lk-act="talk" onClick={onTalk}>{ui('cardGoTalk')}</button>
      </div>
    </div>
  );
}

/** 업무 연락처: 같은 전면 이미지 · 그라데이션. 관계 수치가 없는 계정은 게이지를 숨김. 발신자가 밝혀지지 않은 번호는 이 목록에 오지 않음. */
export function LinkWork({ s, id, onClose, onTalk, pane }: { s: GameState; id: string; onClose: () => void; onTalk: () => void; pane?: boolean }) {
  useBack('chat', pane ? undefined : onClose, 3);
  const r = rooms(s).find((x) => x.id === id);
  if (!r) return null;
  const face = linkContact(id);
  const day = r.last >= 0 ? `DAY ${Math.floor(r.last / 1440) + 1}` : '';
  return (
    <div class={`lkc lkc-work${pane ? ' lkc-pane' : ''}`} role={pane ? 'region' : 'dialog'} aria-modal={pane ? undefined : 'true'} aria-label={`${r.name} 프로필`} data-lk-card={id} data-lk-work>
      <div class="lkc-sheet">
        {face ? <img class="lkc-bg" src={portraitUrl(face)} alt="" decoding="async" /> : <div class="lkc-bg lkc-bgpat" aria-hidden="true" />}
        <div class="lkc-shade" aria-hidden="true" />
        {!pane && <button class="lkc-x" onClick={onClose} aria-label={ui('cardClose')}>✕</button>}
        <div class="lkc-over">
          <div class="lkc-scroll">
            <h2 class="lkc-name"><span>{r.name}</span></h2>
            {r.preview && <p class="lkc-status"><small class="lkc-lastk">{ui('workLast')}{day && ` · ${day}`}</small><br />{r.preview}</p>}
            {r.follow && <p class="lkc-saved"><small>{r.follow.stamp} · {r.follow.label} {r.follow.until}</small></p>}
          </div>
          <div class="lkc-acts one"><button class="primary" data-lk-act="talk" onClick={onTalk}>{ui('cardTalk')}</button></div>
        </div>
      </div>
    </div>
  );
}
