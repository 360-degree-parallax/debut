/** 이벤트의 글을 늘 같은 차례로: 대목마다 줄 · 답(글, 고른 뒤 줄) · 뒤에 오는 줄. 화면(app/data.mjs)도 이 차례로 센다 */
export const linesOf = (e) => e.beats.flatMap((b) => [...b.lines.map((l) => l[1]), ...(b.ask ?? []).flatMap((o) => [o.label, ...(o.lines ?? []).map((l) => l[1])]), ...(b.after ?? []).map((l) => l[1])]);
