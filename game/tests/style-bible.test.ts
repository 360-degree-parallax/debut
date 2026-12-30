import { describe, expect, it } from 'vitest';
import agents from '../../AGENTS.md?raw';
import flows from '../../AGENT-WORKFLOWS.md?raw';
import bible from '../../00-bible/03-scenario.md?raw';

// DEC-483: 문체의 기준 작가와 예시는 사용자가 확정했다. 지우거나 줄이면 여기서 걸린다.
const WRITERS = '박상영 + 장류진 + 백덕수';

describe('바이블의 문체 기준', () => {
  const part = (from: string, to: string) => { const a = bible.indexOf(from), b = bible.indexOf(to, a); expect(a, from).toBeGreaterThan(-1); expect(b, to).toBeGreaterThan(a); return bible.slice(a, b); };

  it('작가 조합을 바이블과 시작 문서와 집필 절차에 적어 둔다', () => {
    expect(bible).toContain(`## 문체의 기준 작가 — ${WRITERS}`);
    for (const text of [agents, flows]) for (const key of [WRITERS, '03-scenario.md#style-writers', '03-scenario.md#no-verdict']) expect(text).toContain(key);
  });
  it('문장 종류 열 가지에 예시가 열 개씩 있다', () => {
    const kinds = part('### 문장 종류별 예시', '## 새 원고를 쓰기 전에').split(/^#### /m).slice(1);
    expect(kinds).toHaveLength(10);
    for (const k of kinds) expect(k.split('\n').slice(1).filter((l: string) => /^\d+\. /.test(l)), k.split('\n')[0]).toHaveLength(10);
  });
  it('시스템별 문체에 예시가 열 개씩 있고 PULSE는 준익 본문을 먼저 읽게 한다', () => {
    const kinds = part('### 시스템별 예시', '## 무료 구간의 LINK와 PULSE').split(/^#### /m).slice(1);
    const names = kinds.map((k: string) => k.split('\n')[0] ?? '');
    expect(kinds).toHaveLength(10);
    for (const [name, count] of [['PULSE', 5], ['BUZZ', 1], ['LINK', 2], ['POST', 1], ['전화', 1]] as const) expect(names.filter((n: string) => n.startsWith(name)), name).toHaveLength(count);
    for (const k of kinds) expect(k.split('\n').filter((l: string) => /^\d+\. /.test(l)), k.split('\n')[0]).toHaveLength(10);
    for (const text of [agents, flows]) for (const key of ['03-scenario.md#channel-style', '03-scenario.md#pulse-junik']) expect(text).toContain(key);
  });
  it('금지 문장 세 종류에 고친 예시가 열 쌍씩 있다', () => {
    const bans = part('### 쓰지 않는 문장 예시', '<a id="style-writers">').split(/^#### /m).slice(1);
    expect(bans.map((b) => b.split('\n')[0])).toEqual(['단정', '역산', '지난 일 요약']);
    for (const b of bans) expect(b.split('\n').filter((l) => /^\| (?!쓰지 않는다)[^-]/.test(l)), b.split('\n')[0]).toHaveLength(10);
  });
});
