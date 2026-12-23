// 데뷔 역할 회의 · 컴백 콘셉트 회의(DEC-095 · 218). 엔진(core/team.ts · core/concept.ts)의 화면용 값만 읽는다.
// 화면은 meet/(노래 줄 · 콘셉트 · 예산 · 공개 일정). 숨김 값(맞음 점수 · 대표 성향 · 결재 확률)은 쓰지 않음. 답해야 닫힘.
import { useState } from 'preact/hooks';
import { conceptMeetingView, roleMeetingView } from '../core/concept';
import { songView } from '../core/song';
import type { GameState } from '../core/model';
import { act, R } from '../game';
import { FW } from '../core/firstweek';
import { Lineup } from './meet/Lineup';
import './people.css';
import './team.css';

export { ConceptMeeting } from './meet/Concept';

type Run = (f: (s: GameState) => unknown) => void;

/** 데뷔 역할 회의: 리더 · 센터 · 파트(메인 / 리드 / 서브). 데뷔곡이 있으면 첫 소절 · 엔딩 · 화음까지 한 번에. */
export function RoleMeeting({ s, run }: { s: GameState; run: Run }) {
  const v = roleMeetingView(s);
  const sv = songView(s, R);
  const song = sv?.stage === 'roles' ? sv : null;
  const [err, setErr] = useState<string | null>(null);
  return (
    <Lineup s={s} mode="role" kind="role" label="역할 회의" say={`${FW.roles.ceo}　${v.open}`} ok="이대로 정하기" err={err}
      attrs={{ 'data-step': 'role' }}
      song={song ? { needsExtra: song.needsExtra, recommend: null, title: song.picked?.title ?? '' } : undefined}
      submit={(r) => run((x) => {
        const e = act.team.roles(x, { leader: r.leader, center: r.center, parts: r.parts });
        setErr(e);
        if (!e && song && songView(x, R)?.stage === 'parts') setErr(act.song.parts(x, r.song));
      })} />
  );
}

