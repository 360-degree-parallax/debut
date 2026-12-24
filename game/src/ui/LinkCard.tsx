import { memberImg } from './member-art';
import { linkHeader } from './StoryArt';
import { useBack } from './navigation';
// LINK 프로필 카드(전체 화면, DEC-242)와 업무 연락처 카드.
// 숨김 값은 안 씀. 관계는 호감도 · 신뢰도 · 경계심 이름과 숫자(수첩 멤버 카드와 같은 memberRel). 글은 data/chat.json profiles.ui · relStages(자리글 → Codex).
import { useEffect } from 'preact/hooks';
import { CHAT, photoSample, profileOf, roomName, stageOfMember } from '../core/chat';
import { savedNameAt } from '../core/link-status';
import { given } from '../core/talk';
import { render } from '../text/josa';
import { bustArt } from './new-art';
import type { GameState } from '../core/model';
import { R, act } from '../game';
import { portraitUrl } from './Face';
import { linkSelfie, linkFocus } from './link-portraits';
import { rooms } from './link-rooms';
import { memberRel } from './notebook-view';
import { linkContact } from './link-contacts';
import { pfpPath } from './Pfp';

import { memberColor } from './vn-logic';
import './link.css';

type Run = (f: (s: GameState) => unknown) => void;
const UI = CHAT.profiles.ui as Record<string, string | Record<string, string>>;
const ui = (k: string) => UI[k] as string;
/** 첫 팀 상반신(비주얼노벨이 쓰는 큰 그림). 없는 사람은 new-art의 상반신. */
const CARD_ART: Record<string, string> = Object.fromEntries(Object.entries({ T01: 'sj', T02: 'tg', T03: 'dh', T20: 'jh' }).map(([id, k]) => [id, `roster/pixel/vn-v21/${k}-A0.webp`]));
const NIGHT_BG = 'scene/portrait/ilshin-office-night.webp';
const MANAGER_ART = 'art/manager-id.png'; // 매니저 그림은 한 장(지금 판은 성별 f만 고름)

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
  const header = linkHeader(id, photo, p?.history?.[0]?.arc);
  const src = header ?? pfpPath(photo) ?? linkSelfie(id);
  const sample = !src && photo ? photoSample(photo) : null; // 진짜 그림 전: 지금 프사의 예시 장면을 흐리고 어둡게 깔음(U5)
  const stage = stageOfMember(s, id, R);
  const rel = memberRel(s, id);
  const steps = CHAT.profiles.relStages.list.map((def, i) => ({ def, saved: savedNameAt(s, id, i, def.saved, R) }));
  const mine = steps[stage]!;
  const style = c ? { '--mc': c.bg, '--mi': c.ink } as Record<string, string> : undefined;
  const upper = CARD_ART[id];
  return (
    <div class="lkc lkp" role="dialog" aria-modal="true" aria-label={`${name} 프로필`} style={style} data-lk-card={id}>
      <img class="lkp-room" src={portraitUrl(NIGHT_BG)} alt="" decoding="async" />
      <div class="lkp-glow" aria-hidden="true" />
      <button class="lkc-x" onClick={onClose} aria-label={ui('cardClose')}>✕</button>
      <div class="lkp-who">
        <img class="lkp-art" {...memberImg(portraitUrl(upper ?? bustArt(id)), 'half')} alt="" decoding="async" />
        <div class="lkp-cap">
          <h2 class="lkc-name">{name}</h2>
          <p class={`lkc-status ${p?.status ? '' : 'empty'}`}>{p?.status ? `“${p.status}”` : ui('cardEmptyStatus')}</p>
        </div>
      </div>
      <div class="lkp-mid">
        <div class="lkp-phone">
          {src ? <img class="lkp-bg" src={portraitUrl(src)} style={{ objectPosition: header ? undefined : linkFocus(id) }} alt="" decoding="async" />
            : sample ? <img class="lkp-bg" src={portraitUrl(sample.src)} style={{ objectPosition: sample.pos }} alt="" decoding="async" />
              : <div class="lkp-bg lkc-bgpat" aria-hidden="true" />}
          <i class="lkp-notch" aria-hidden="true" />
          <span class="lkp-title">{render(ui('cardContact'), { 이름: given(name) })}</span>
          <img class="lkp-me" src={portraitUrl(MANAGER_ART)} alt="" decoding="async" />
          <b class="lkp-saved">{mine.saved}</b>
          <span class="lkp-stage">{mine.def.name}</span>
          <span class="lkp-keys" aria-hidden="true"><i /><i /><i /></span>
        </div>
      </div>
      <div class="lkp-side">
        <ol class="lkp-steps" aria-label={ui('cardStages')}>
          {steps.map((x, i) => (
            <li key={x.def.id} class={i === stage ? 'now' : i < stage ? 'past' : 'next'} aria-current={i === stage ? 'step' : undefined}>
              <i aria-hidden="true" /><span>{i <= stage ? x.saved : x.def.name}</span>
            </li>
          ))}
        </ol>
        {rel && (
          <ul class="lkc-bars" aria-label={rel.head}>
            {rel.bars.map((b) => (
              <li key={b.key} data-rel={b.key}>
                <span class="lkc-bl">{b.label}</span>
                <b class="num lkc-bv">{b.value}</b>
                <span class="lkc-bt" role="img" aria-label={`${b.label} ${b.value} / 100`}><span class="lkc-bf" style={{ width: `${b.pct}%` }} /></span>
              </li>
            ))}
          </ul>
        )}
        <div class="lkc-acts">
          <button data-lk-act="profile" onClick={onProfile}>{ui('profileNote')}</button>
          <button class="primary" data-lk-act="talk" onClick={onTalk}>{ui('cardGoTalk')}</button>
        </div>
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
