import { linkHeader } from './StoryArt';
import { useBack } from './navigation';
// LINK 프로필 카드(전체 화면 시트): 프사 배경 · 큰 얼굴 · 이름 · 상태 메시지 · 「나를 ○○로 저장해 둠」 · 관계 세 값(DEC-138 공개) · 지난 상태 메시지 · 1:1 대화 / 프로필 보기.
// 숨김 값은 안 씀. 관계는 호감도 · 신뢰도 · 경계심 이름과 숫자(수첩 멤버 카드와 같은 memberRel). 글은 data/chat.json profiles.ui · relStages(자리글 → Codex).
import { useEffect, useState } from 'preact/hooks';
import { CHAT, photoSample, profileOf, roomName, stageDef, stageOfMember } from '../core/chat';
import { savedName } from '../core/link-status';
import type { GameState } from '../core/model';
import { R, act } from '../game';
import { portraitUrl } from './Face';
import { linkSelfie, linkFocus } from './link-portraits';
import { profileView, knownOf } from '../core/bonds';
import { rooms } from './link-rooms';
import { memberRel } from './notebook-view';
import { linkContact } from './link-contacts';
import { pfpPath, StageIcon } from './Pfp';

import { memberColor } from './vn-logic';
import './link.css';

type Run = (f: (s: GameState) => unknown) => void;
const UI = CHAT.profiles.ui as Record<string, string | Record<string, string>>;
const ui = (k: string) => UI[k] as string;
const dayText = (d: number) => `DAY ${d + 1}`;

/** 전면 이미지 위에 검정 그라데이션을 깔고 그 위에 관계와 행동을 놓음. 시트(전체 화면)와 가로 상세 영역이 같은 본문을 씀. */
export function LinkCard({ s, id, run, onClose, onTalk, onProfile, pane }: { s: GameState; id: string; run: Run; onClose: () => void; onTalk: () => void; onProfile: () => void; pane?: boolean }) {
  const p = profileOf(s, id);
  const [past, setPast] = useState(0);
  useBack('chat', pane ? undefined : onClose, 3);
  useEffect(() => { if (p && !p.seen) run((x) => act.chat.seen(x, id)); }, [id, p?.seen]);
  useEffect(() => { run((x) => act.chat.view(x, id)); }, [id, p?.status]); // 카드를 열어 봄(상태 보고 묻기 조건)
  useEffect(() => { setPast(0); }, [id]);
  if (!s.members.some((m) => m.id === id)) return null;
  const name = roomName(s, id);
  const c = memberColor(id);
  const photo = p?.photo ?? '';
  const header = linkHeader(id, photo, p?.history?.[0]?.arc);
  const self = linkSelfie(id);
  const src = header ?? pfpPath(photo) ?? self;
  const sample = !src && photo ? photoSample(photo) : null; // 진짜 그림 전: 지금 프사의 예시 장면을 흐리고 어둡게 깔음(U5)
  const stage = stageOfMember(s, id, R);
  const def = stageDef(stage);
  const rel = memberRel(s, id);
  const hist = (p?.history ?? []).filter((h,i)=>i!==0||h.status!==p?.status);
  const empty = ui('cardEmptyStatus');
  const pv = profileView(s, id);
  const k = knownOf(s, id);
  const style = c ? { '--mc': c.bg, '--mi': c.ink } as Record<string, string> : undefined;
  const rows: [string, string | null][] = [
    ['생일', pv?.birthday ?? null], ['출신', pv?.hometown ?? null], ['취미', pv?.hobbies.join(' · ') || null],
    ['좋아함', k.likes.join(' · ') || null],
  ];
  return (
    <div class={`lkc${pane ? ' lkc-pane' : ''}`} role={pane ? 'region' : 'dialog'} aria-modal={pane ? undefined : 'true'} aria-label={`${name} 프로필`} style={style} data-lk-card={id}>
      <div class="lkc-sheet">
        {src ? <img class="lkc-bg" src={portraitUrl(src)} style={{ objectPosition: header ? undefined : linkFocus(id) }} alt="" decoding="async" />
          : sample ? <img class="lkc-bg lkc-bgblur" src={portraitUrl(sample.src)} style={{ objectPosition: sample.pos }} alt="" decoding="async" />
            : <div class="lkc-bg lkc-bgpat" aria-hidden="true" />}
        <div class="lkc-shade" aria-hidden="true" />
        {!pane && <button class="lkc-x" onClick={onClose} aria-label={ui('cardClose')}>✕</button>}
        <div class="lkc-over">
          <div class="lkc-scroll">
            <h2 class="lkc-name"><span>{name}</span><span class="lkc-stage"><StageIcon stage={stage} />{def.name}</span></h2>
            <p class={`lkc-status ${p?.status ? '' : 'empty'}`}>{p?.status || empty}</p>
            {rel && (
              <ul class="lkc-bars" aria-label={rel.head}>
                {rel.bars.map((b) => (
                  <li key={b.key} data-rel={b.key}>
                    <span class="lkc-bl">{b.label}</span>
                    <span class="lkc-bt" role="img" aria-label={`${b.label} ${b.value} / 100`}><span class="lkc-bf" style={{ width: `${b.pct}%` }} /></span>
                    <b class="num lkc-bv">{b.value}</b>
                  </li>
                ))}
              </ul>
            )}
              <div class="lkc-more">
                <p class="lkc-saved"><StageIcon stage={stage} />{ui('cardSaved').replace('{이름}', savedName(s, id, def.saved, R))}</p>
                <dl class="lkc-facts">{rows.filter(([, v]) => v).map(([k2, v]) => <div key={k2}><dt>{k2}</dt><dd>{v}</dd></div>)}</dl>
                <h3 class="lkc-h">{ui('cardHistory')} {hist.length>1&&<><button aria-label="앞 기록" onClick={()=>setPast((past+hist.length-1)%hist.length)}>‹</button>{past%hist.length+1}/{hist.length}<button aria-label="다음 기록" onClick={()=>setPast((past+1)%hist.length)}>›</button></>}</h3>
                {hist.length === 0 ? <p class="small">{ui('cardEmptyHistory')}</p> : (
                  <ol class="lkc-hist lkc-tl">
                    {hist.filter((_,i)=>i===past%hist.length).map((h, i) => (
                      <li key={i}><i class="lkc-dot" aria-hidden="true" /><span class="num lkc-hd">{dayText(h.day)}</span><span class={`lkc-ht ${h.status ? '' : 'empty'}`}>{h.status || empty}</span>{h.arc && <small class="lkc-arc">{ui('cardArc')}</small>}</li>
                    ))}
                  </ol>
                )}
              </div>
          </div>
          <div class="lkc-acts">
            <button data-lk-act="profile" onClick={onProfile}>{ui('profileNote')}</button>
            <button class="primary" data-lk-act="talk" onClick={onTalk}>{ui('cardTalk')}</button>
          </div>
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
