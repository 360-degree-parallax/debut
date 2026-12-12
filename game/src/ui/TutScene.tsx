import { useLayoutEffect } from 'preact/hooks';
import { enterIntroMusic, introCue } from './bgm';
import { SignalIcon } from './SignalIcon';
// 첫 7일 대본 장면(Codex DAY 1~7) 화면. 비주얼 노벨 화면(VnStage)에 대본 줄 · 고르기 · 끝 버튼을 그린다.
// 어느 장면 · 어떤 줄은 core/tutscene.ts가 상태에서 고름. 여기는 그리고 고른 답 · 봤음만 저장 — 난수 · 효과 없음, 숨김 값은 받지도 않음.
import type { ComponentChildren } from 'preact';
import { hasArt } from '../art';
import { vnPlace } from './vn-art';
import { fwResolve, type FwGo, type FwTarget } from '../core/firstweek';
import type { GameState } from '../core/model';
import { tutFlags, tutPick, type TutView } from '../core/tutscene';
import { act, R } from '../game';
import { npcBodyHas } from './Npc';
import { VnStage, type VnCast } from './VnStage';
import { vnClock } from './vn-logic';
import './firstweek.css';

type Run = (f: (s: GameState) => unknown) => void;
const BG: Record<string, string> = { 'tut/office': 'scene/ceo-office.png', 'tut/practice': 'scene/practice-room.png' };
/** 밤 장면은 같은 장소의 밤 그림이 있으면 그쪽(vn-art.json `<키>-night`). */
/** 배경을 먼저 혼자 보여 줄 장면(간판 · 현관). 누가 말하기 전엔 인물을 미리 세우지 않음 — Codex 배경 PR #11 권고. */
const BG_FIRST = new Set(['d1.pro-a', 'd7.exit']);
const artFor = (v: { art: string; slot: string }): string => (v.slot === 'night' && vnPlace(`${v.art}-night`) ? `${v.art}-night` : v.art);

/** 이 장면에 서는 사람: 줄에 나오는 멤버(T··) · 그림이 있는 NPC. 매니저 · 전화 상대 · 다 같이는 그림 없음. */
export function tutCast(v: TutView, s: GameState): VnCast[] {
  const ids = [...new Set([...v.lines, ...v.after, ...(v.choice?.options.flatMap((o) => o.lines) ?? [])].map((l) => l.who).filter(Boolean))];
  return ids.flatMap((id): VnCast[] => (s.members.some((m) => m.id === id) ? [{ id, kind: 'member' }] : npcBodyHas(id) ? [{ id, kind: 'npc' }] : []));
}

export interface TutSceneProps {
  s: GameState; v: TutView; run: Run;
  go?: (t: FwTarget) => void;
  /** 끝 버튼 대신(또는 앞에) 보일 칸: 이름 입력 · 카드 등. end 버튼은 hideEnd가 아니면 그대로 */
  extra?: ComponentChildren;
  hideEnd?: boolean;
  endLabel?: string;
  /** 끝 버튼을 누르면(봤음 저장 뒤) 하는 일 */
  onEnd?: () => void;
  /** 봤음 저장을 안 함(소개 · 프롤로그가 직접 다룸) */
  keep?: boolean;
  controls?: boolean;
  modal?: boolean;
  skip?: () => void;
  children?: ComponentChildren;
  /** 소개 화면의 덧붙이는 클래스 · 단계(검사 선택자용) */
  cls?: string;
  step?: string;
}

export function TutScene({ s, v, run, go, extra, hideEnd, endLabel, onEnd, keep, controls, modal, skip, children, cls, step }: TutSceneProps) {
  const cue = introCue(v.id);
  useLayoutEffect(() => cue && enterIntroMusic(cue), [cue]);
  const picked = v.choice?.picked ? v.choice.options.find((o) => o.id === v.choice!.picked) ?? null : null;
  const waiting = !!v.choice && !picked;
  const lines = [...v.lines, ...(picked ? picked.lines : []), ...(waiting ? [] : v.after)].map((l) => ({ who: l.who, speakerphone: l.speakerphone, name: l.name, text: l.text, mood: l.mood }));
  const label = v.end?.label ?? endLabel ?? '다음';
  const finish = () => {
    const t = v.end?.go ? fwResolve(s, R, v.end.go as FwGo) : null;
    run((x) => { if (!keep) act.tut.done(x, v.id); });
    onEnd?.();
    if (t && go) go(t);
  };
  const art = artFor(v);
  const bgPath = BG[v.art];
  return (
    <VnStage
      key={v.id}
      label={lines.map((l) => l.text).join(' ')}
      class={`fw tut ${modal ? 'fw-modal' : ''} ${cls ?? ''}`}
      attrs={{ 'data-scene': v.id, ...(step ? { 'data-step': step } : {}) }}
      bg={bgPath && hasArt(bgPath) ? bgPath : null}
      art={art}
      chapter={v.chapter}
      clock={vnClock(s)}
      cast={BG_FIRST.has(v.id) ? [] : tutCast(v, s)}
      lines={lines}
      controls={controls}
      onSkip={skip}
      skipClass="fw-skip"
      choices={waiting ? (
        <ol class="choices fw-acts" aria-label="고르기">
          {v.choice!.options.map((o) => (
            <li key={o.id}>
              <button class="choice k-go fw-go" onClick={() => run((x) => act.tut.choose(x, v.id, o.id))}>
                <span class="c-body">
                  {v.id === 'd3.files' && o.id === '1' && <span class="c-sub"><SignalIcon name="media-video" />승재 개인 영상</span>}
                  {v.id === 'd6.pick' && o.id === 'history' && tutFlags(s)['d4.consent'] === '1' &&
                    <span class="c-sub"><SignalIcon name="share-scope" />행사 담당자 검토용</span>}
                  <span class="c-label">{o.label}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      ) : (
        <>
          {extra}
          {!hideEnd && (
            <ol class="choices fw-acts">
              <li>
                <button class="choice k-go fw-go" onClick={finish}>
                  <span class="c-body"><span class="c-label">{label}</span></span>
                </button>
              </li>
            </ol>
          )}
        </>
      )}
    >{children}</VnStage>
  );
}

/** 오늘 화면 · 보고서 앞: 이 시간대에 보일 대본 장면이 있으면 그린다(없으면 null). */
export function TutPlay({ s, run, go, slot, modal }: { s: GameState; run: Run; go: (t: FwTarget) => void; slot: 'morning' | 'night' | 'report'; modal?: boolean }) {
  const v = tutPick(s, R, slot);
  if (!v) return null;
  return <TutScene s={s} v={v} run={run} go={go} modal={modal} />;
}
