import { levelOf } from '../core/member-level';
// 명단 프로필 카드(DEC-092). 엔진(core/bonds.ts)의 profileView만 읽는다.
// 숨김 값(관계 숫자 · 기질 · 화법 · 포텐)과 아직 모르는 좋아함 · 싫어함은 보여 주지 않음.
import { useEffect, useLayoutEffect } from 'preact/hooks';
import { enterIntroMusic, memberSituation } from './bgm';
import { knownOf, profileView } from '../core/bonds';
import type { GameState } from '../core/model';
import { MemberFace } from './Face';
import './people.css';

/** 수첩 멤버 카드 아래 한 줄: 알아낸 좋아함 · 싫어함(없으면 안 보임). */
export function KnownLine({ s, id }: { s: GameState; id: string }) {
  const k = knownOf(s, id);
  if (!k.likes.length && !k.dislikes.length) return null;
  return (
    <div class="small pf-known">
      {k.likes.length > 0 && <span>좋아함 {k.likes.join(' · ')}</span>}
      {k.dislikes.length > 0 && <span>싫어함 {k.dislikes.join(' · ')}</span>}
    </div>
  );
}

/** 컨셉 칩 2개(방송 이미지 · 회사 포지션). 수첩 카드 · 수첩 상세 · 프로필 카드가 같이 씀. */
export function ConceptChips({ words }: { words: readonly string[] }) {
  if (!words.length) return null;
  return <span class="concept-chips" aria-label="컨셉">{words.map((w) => <span key={w} class="concept-chip">{w}</span>)}</span>;
}

/** 프로필 사실 칸(DEC-092). 모달 카드와 수첩 멤버 상세가 같이 씀. */
export function ProfileBody({ s, id, talk, ro }: { s: GameState; id: string; talk?: () => void; /** 읽기만(장면 속 수첩): 면담 버튼 없음 */ ro?: boolean }) {
  const v = profileView(s, id);
  if (!v) return null;
  const member=s.members.find(m=>m.id===id);
  const rows: [string, string | null][] = [
    ['레벨', member ? levelOf(member)===100 ? 'Lv.100' : `Lv.${levelOf(member)} · 경험치 ${Math.floor(member.progress?.xp ?? 0)} / 100` : null],
    ['나이', v.age !== null ? `${v.age}살` : null],
    ['생일', v.birthday],
    ['고향', v.hometown],
    ['할 줄 아는 말', v.languages.join(' · ') || null],
    ['키', v.height !== null ? `${v.height}cm` : null],
    ['취미', v.hobbies.join(' · ') || null],
    ['특기', v.specialty],
    ['처음 만난 길', v.origin],
    ['팀 역할', v.roles.join(' · ') || null],
  ];
  return (
    <>
      <dl class="pf-facts">
        {rows.filter(([, x]) => x).map(([k, x]) => <div key={k}><dt>{k}</dt><dd>{x}</dd></div>)}
        <div><dt>좋아함</dt><dd>{v.likes.length ? v.likes.join(' · ') : <span class="muted">아직 모름</span>}</dd></div>
        <div><dt>싫어함</dt><dd>{v.dislikes.length ? v.dislikes.join(' · ') : <span class="muted">아직 모름</span>}</dd></div>
      </dl>
      {!ro && talk && <div class="pf-acts">
        <button onClick={talk}>면담</button>
      </div>}
    </>
  );
}

export function ProfileCard({ s, id, onClose }: { s: GameState; id: string; onClose: () => void }) {
  useLayoutEffect(() => { const c = memberSituation(id); return c ? enterIntroMusic(c) : undefined; }, [id]); // 그 멤버의 테마 곡(없으면 그대로), 닫으면 앞 곡으로
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [onClose]);
  const v = profileView(s, id);
  if (!v) return null;
  return (
    <div class="modal pf-modal" role="dialog" aria-modal="true" aria-label={`${v.name} 프로필`}>
      <div class="modal-card pf-card">
        <div class="pf-head">
          <MemberFace id={id} size={56} />
          <div><b class="pf-name">{v.name}</b><span class="muted small">프로필</span><ConceptChips words={v.concept} /></div>
          <button class="ghost pf-x" onClick={onClose} aria-label="닫기">닫기</button>
        </div>
        <ProfileBody s={s} id={id} />
      </div>
    </div>
  );
}
