import type { ComponentChildren } from 'preact';
import type { GameState } from '../core/model';
import { BOOK_UI, pageDef, pageLines, relInt, shownPages } from '../core/book';
import { scheduleRows } from '../core/book-schedule';
import { REL_LABEL } from '../core/labels';
import { profileOf } from '../core/profile';
import { memberColor, type VnLine } from './vn-logic';

export interface BookLeaf { key: string; title: string; sub: string; color: string; content: ComponentChildren }

/** 장면 속 수첩: 지금까지 본 줄 → 업무 장 · 멤버 장 · 지금 보이는 장(active). 글은 data/notebook-pages.json, 색은 멤버 컬러. */
export function notebookPages(s: GameState | undefined, lines: VnLine[], front: string, title: string) {
  const keys = lines.map((l) => l.page);
  const ids = [...new Set([front, ...lines.map((l) => l.focus || l.who).reverse()])];
  const people: BookLeaf[] = ids.flatMap((id) => {
    const m = s?.members.find((x) => x.id === id);
    if (!m) return [];
    const p = profileOf(id);
    const rel = s?.rel.mgr[id];
    return [{
      key: id, title: BOOK_UI.member.title, sub: BOOK_UI.member.sub, color: memberColor(id)?.bg ?? BOOK_UI.defaultColor,
      content: <><div class="sl-person"><b>{m.name}</b> {p?.birthday?.replace('-', '.')}　{p?.hobbies.join(', ')}</div>
        {rel && <div class="sl-stats">{(['chemi', 'rapport', 'guard'] as const).map((key) =>
          <span key={key}>{REL_LABEL[key]} <strong>{relInt(rel[key])}</strong></span>)}</div>}</>,
    }];
  });
  const tasks: BookLeaf[] = [];
  for (const def of shownPages(keys)) {
    const content = def.builtin === 'schedule'
      ? <>{scheduleRows(s).map((r) => <div key={r.slot}><time>{r.label}</time>{r.name}</div>)}</>
      : def.builtin === 'sceneLines'
        ? <>{lines.filter((l) => l.page && (l.page === def.key || def.also?.includes(l.page))).map((l, i) => <div key={i}>{l.text}</div>)}</>
        : <>{pageLines(def, keys).map((l, i) => <div key={i}>{l.box && <i class={`sl-check ${l.box === 'empty' ? 'empty' : ''}`}>{l.box === 'done' ? '✓' : ''}</i>}{l.text}</div>)}</>;
    const leaf: BookLeaf = {
      key: def.key, sub: def.sub, color: def.member ? memberColor(def.member)?.bg ?? def.color ?? BOOK_UI.defaultColor : def.color ?? BOOK_UI.defaultColor, content,
      title: (def.member && s?.members.find((m) => m.id === def.member)?.name) || def.title || '',
    };
    if (def.tab === 'member') people.unshift(leaf); else tasks.push(leaf);
  }
  const page = pageDef(lines[lines.length - 1]?.page);
  const key = page?.key ?? front;
  const active = [...tasks, ...people].find((x) => x.key === key) ?? people.find((x) => !pageDef(x.key)) ?? {
    key: 'scene', title: BOOK_UI.scene.title, sub: BOOK_UI.scene.sub, color: BOOK_UI.defaultColor,
    content: <><div>{title || BOOK_UI.scene.fallback}</div><div>{BOOK_UI.scene.read}</div></>,
  };
  return { tasks, people, active };
}
