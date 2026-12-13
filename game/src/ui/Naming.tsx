// 데뷔 단톡 그룹명 투표(DEC-091): 대표 · 멤버가 낸 후보 셋 + 멤버 표(말풍선) → 매니저가 고르거나 직접 씀.
// 엔진(core/naming.ts)의 투표 상태만 읽는다. 답해야 닫힘. 숨김 값 없음(표 수는 사람 수).
import { useState } from 'preact/hooks';
import { roomName } from '../core/chat';
import type { GameState } from '../core/model';
import { cleanName, groupVoteOpen, voteCounts } from '../core/naming';
import { act, R } from '../game';
import './people.css';
import { groupNameHint } from '../core/hint';
import { Fx } from './Fx';
import { MeetingScene } from './MeetingScene';

type Run = (f: (s: GameState) => unknown) => void;

export function GroupVoteScene({ s, run }: { s: GameState; run: Run }) {
  const [own, setOwn] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const v = groupVoteOpen(s);
  if (!v) return null;
  const counts = voteCounts(v);
  const t = v.thread ? s.chat?.threads.find((x) => x.id === v.thread) : undefined;
  const who = (id: string) => (id === 'ceo' ? roomName(s, 'ceo') : s.members.find((m) => m.id === id)?.name ?? '');
  const talker = [...(t?.lines ?? [])].reverse().find((l) => l.from !== 'manager')?.from ?? null; // 마지막으로 말한 사람(매니저 빼고)이 위에 선다
  const submit = () => {
    const c = cleanName(own, R);
    if (!c.ok) { setErr(c.error); return; }
    run((x) => { const e = act.nameGroup(x, c.name); if (e) setErr(e); });
  };
  return (
    <MeetingScene kind="group-vote" label="그룹 이름 투표" speaker={talker} name={talker ? who(talker) : undefined} cardClass="nm-card">
      <>
        <h2>단톡 · 그룹 이름 정하기</h2>
        {t && (
          <div class="nm-log">
            {t.lines.map((l, i) => (
              <p key={i} class={l.from === 'manager' ? 'me' : ''}><b>{who(l.from)}</b>{l.text}</p>
            ))}
          </div>
        )}
        <div class="nm-cands" role="group" aria-label="후보">
          {v.cands.map((c, i) => (
            <button key={c.name} class="nm-cand" onClick={() => run((x) => act.nameGroup(x, i))}>
              <b>{c.name}</b>
              <span class="muted small">{who(c.by)} 후보 · 표 {counts[i]}</span>
              <Fx text={groupNameHint(s, i, R)} />
            </button>
          ))}
        </div>
        <label class="pro-field nm-own">
          <span>직접 쓰기</span>
          <span class="nm-row">
            <input value={own} maxLength={R.naming.maxLen + 4} placeholder="그룹 이름" onInput={(e) => { setOwn((e.target as HTMLInputElement).value); setErr(null); }} />
            <button class="primary" disabled={!own.trim()} onClick={submit}>이 이름으로</button>
          </span>
        </label>
        {err && <p class="err small" role="alert">{err}</p>}
        <p class="muted small">팬덤 이름은 나중에 팬들 사이에서 생긴다.</p>
      </>
    </MeetingScene>
  );
}
