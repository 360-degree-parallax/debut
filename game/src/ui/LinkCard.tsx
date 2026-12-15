import { linkHeader } from './StoryArt';
import { useBack } from './navigation';
// LINK 프로필 카드(전체 화면 시트): 프사 배경 · 큰 얼굴 · 이름 · 상태 메시지 · 「나를 ○○로 저장해 둠」 · 관계 세 값(DEC-138 공개) · 지난 상태 메시지 · 1:1 대화 / 프로필 보기.
// 숨김 값은 안 씀. 관계는 호감도 · 신뢰도 · 경계심 이름과 숫자(수첩 멤버 카드와 같은 memberRel). 글은 data/chat.json profiles.ui · relStages(자리글 → Codex).
import { useEffect } from 'preact/hooks';
import { CHAT, photoSample, profileOf, roomName, stageDef, stageOfMember } from '../core/chat';
import { savedName } from '../core/link-status';
import type { GameState } from '../core/model';
import { R, act } from '../game';
import { MemberFace, portraitUrl } from './Face';
import { linkSelfie, linkKeepsake } from './link-portraits';
import { ChatFace } from './Illust';
import { memberRel } from './notebook-view';
import { Pfp, pfpPath, StageIcon } from './Pfp';
import { memberColor } from './vn-logic';
import './link.css';

type Run = (f: (s: GameState) => unknown) => void;
const UI = CHAT.profiles.ui as Record<string, string | Record<string, string>>;
const ui = (k: string) => UI[k] as string;
const dayText = (d: number) => `DAY ${d + 1}`;

export function LinkCard({ s, id, run, onClose, onTalk, onProfile }: { s: GameState; id: string; run: Run; onClose: () => void; onTalk: () => void; onProfile: () => void }) {
  const p = profileOf(s, id);
  useBack('chat',onClose,3);
  useEffect(() => { if (p && !p.seen) run((x) => act.chat.seen(x, id)); }, [id, p?.seen]);
  useEffect(() => { run((x) => act.chat.view(x, id)); }, [id, p?.status]); // 카드를 열어 봄(상태 보고 묻기 조건)
  if (!s.members.some((m) => m.id === id)) return null;
  const name = roomName(s, id);
  const c = memberColor(id);
  const photo = p?.photo ?? '';
  const header = linkHeader(id,photo,p?.history?.[0]?.arc);
  const detail = header && linkKeepsake(id);
  const src = header ?? pfpPath(photo);
  const sample = !src && photo ? photoSample(photo) : null; // 진짜 그림 전: 지금 프사의 예시 장면을 흐리고 어둡게 깔음(U5)
  const stage = stageOfMember(s, id, R);
  const def = stageDef(stage);
  const rel = memberRel(s, id);
  const hist = p?.history ?? [];
  const empty = ui('cardEmptyStatus');
  const style = c ? { '--mc': c.bg, '--mi': c.ink } as Record<string, string> : undefined;
  return (
    <div class="lkc" role="dialog" aria-modal="true" aria-label={`${name} 프로필`} style={style} data-lk-card={id}>
      <div class="lkc-sheet">
        <div class="lkc-hero">
          {src ? <img class="lkc-bg" src={portraitUrl(src)} alt="" decoding="async" />
            : sample ? <img class="lkc-bg lkc-bgblur" src={portraitUrl(sample.src)} style={{ objectPosition: sample.pos }} alt="" decoding="async" />
              : <div class="lkc-bg lkc-bgpat" aria-hidden="true" />}
          {detail && <div class="lkc-print" aria-hidden="true"><img src={portraitUrl(detail)} alt=""/></div>}
          <button class="lkc-x" onClick={onClose} aria-label={ui('cardClose')}>✕</button>
          <div class="lkc-face">{linkSelfie(id) ? <Pfp link who={id} size={98}/> : <ChatFace id={id} mood="neutral" fallback={<MemberFace id={id} size={112} />} />}</div>
        </div>
        <div class="lkc-body">
          <h2 class="lkc-name">{name}</h2>
          <p class={`lkc-status ${p?.status ? '' : 'empty'}`}>{p?.status || empty}</p>
          <p class="lkc-saved"><StageIcon stage={stage} />{ui('cardSaved').replace('{이름}', savedName(s, id, def.saved, R))}</p>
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
          <h3 class="lkc-h">{ui('cardHistory')}</h3>
          {hist.length === 0 ? <p class="muted small">{ui('cardEmptyHistory')}</p> : (
            <ol class="lkc-hist lkc-tl">
              {hist.map((h, i) => (
                <li key={i}><i class="lkc-dot" aria-hidden="true" /><span class="num lkc-hd">{dayText(h.day)}</span><span class={`lkc-ht ${h.status ? '' : 'empty'}`}>{h.status || empty}</span>{h.arc && <small class="lkc-arc">{ui('cardArc')}</small>}</li>
              ))}
            </ol>
          )}
        </div>
        <div class="lkc-acts">
          <button class="primary" data-lk-act="talk" onClick={onTalk}>{ui('cardTalk')}</button>
          <button data-lk-act="profile" onClick={onProfile}>{ui('cardProfile')}</button>
        </div>
      </div>
    </div>
  );
}
