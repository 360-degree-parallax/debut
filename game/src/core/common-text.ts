// 관계 글을 고르는 곳. 매니저에게 하는 말은 인물마다, 팀원끼리의 장면은 성격 조합과 관계로 고른다(전용 장면 data/duo.json이 없는 짝).
// 상태를 읽기만 하고 난수를 쓰지 않는다. 사용자가 승인하지 않은 글(「초안」)은 게임에 나오지 않는다.
import types from '../../data/member-types.json';
import homeText from '../../data/home-lines.json';
import pairText from '../../data/pair-common.json';
import { josa } from '../text/josa';
import { callMember, direction } from '../text/link-voice';

export interface Person { id: string; name: string; age: number | null }
type PairLine = { who: string; text?: string; casual?: string; polite?: string };
interface PairText { id: string; types: string[]; rel: string; status?: string; title: string; place?: string; lines: PairLine[] }
export interface CommonScene { id: string; title: string; place?: string; pair: [string, string]; lines: { who: string; text: string }[] }

const ORDER = types.types.map((t) => t.id);
export const typeOf = (id: string): string | undefined => (types.members as Record<string, string>)[id];
const ready = (x: { status?: string }) => x.status !== '초안';
const nth = <T>(list: T[], n: number): T | undefined => list[((n % list.length) + list.length) % list.length];

/** 그 인물이 관계 단계마다 홈에서 매니저에게 하는 말(인물마다 따로 적는다). 빈칸이면 undefined */
export const homeLine = (id: string, stage: number, list = homeText as unknown as Record<string, string[]>): string | undefined => list[id]?.[stage]?.trim() || undefined;

/** 두 사람을 글의 A · B 자리에: 성격 차례대로, 같은 성격이면 형이 A */
function seats(x: Person, y: Person): [Person, Person] {
  const a = ORDER.indexOf(typeOf(x.id) ?? ''), b = ORDER.indexOf(typeOf(y.id) ?? '');
  if (a !== b) return a < b ? [x, y] : [y, x];
  return direction(x.age, y.age) === 'older' ? [y, x] : [x, y];
}
/** 이름 · 부르는 말 · 조사를 채운다. {A}은(는)은 받침에 맞는 하나만 남는다 */
function fill(text: string, a: Person, b: Person): string {
  const call = (from: Person, to: Person) => callMember(to.name, direction(from.age, to.age), 'call', false);
  const word: Record<string, string> = { A: a.name, B: b.name, A부름: call(b, a), B부름: call(a, b) };
  return text.replace(/\{(A부름|B부름|A|B)\}(?:([은이을과])\(([는가를와])\)|(으로)\((로)\)|으?\(으\)로)?/g, (all, key: string, x?: string, y?: string, eu?: string) => {
    const w = word[key]!;
    if (x) return w + josa(w, `${x}/${y}`);
    return eu || all.endsWith('(으)로') ? w + josa(w, '으로/로') : w;
  });
}
/** 두 사람의 지금 관계에 맞는 공통 장면. 형에게는 해요체, 동생과 동갑에게는 반말 */
export function pairScene(x: Person, y: Person, rel: string, turn: number, list = pairText as PairText[]): CommonScene | undefined {
  const [a, b] = seats(x, y), ta = typeOf(a.id), tb = typeOf(b.id);
  const scene = nth(list.filter((p) => p.types[0] === ta && p.types[1] === tb && p.rel === rel && ready(p)), turn);
  if (!scene) return;
  const lines = scene.lines.map((l) => {
    const [me, to] = l.who === 'A' ? [a, b] : [b, a], own = l.who === 'A' || l.who === 'B';
    const text = own ? (direction(me.age, to.age) === 'older' ? l.polite : l.casual) : l.text;
    return { who: own ? me.id : l.who, text: fill(text ?? '', a, b) };
  });
  return { id: scene.id, title: fill(scene.title, a, b), place: scene.place, pair: [a.id, b.id], lines };
}
