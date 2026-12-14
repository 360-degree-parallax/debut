// 오디오 파일 목록 정리(순수): 파일 경로 → 곡 이름별 ogg · mp3, 재생해 볼 형식 순서. bgm.ts · jingle.ts · ambience.ts가 같이 씀.

/** 곡 이름(파일 이름에서 확장자 뺀 것) → 그 곡의 파일들(ogg 먼저). */
export function indexTracks(files: readonly string[]): Map<string, { ogg?: string; mp3?: string }> {
  const m = new Map<string, { ogg?: string; mp3?: string }>();
  for (const f of files) {
    const mm = /([^/]+)\.(ogg|mp3)$/i.exec(f);
    if (!mm) continue;
    const e = m.get(mm[1]!) ?? {};
    e[mm[2]!.toLowerCase() as 'ogg' | 'mp3'] = f;
    m.set(mm[1]!, e);
  }
  return m;
}
/** 재생해 볼 파일 순서: 브라우저가 ogg를 재생할 수 있으면 ogg → mp3, 아니면 mp3만. */
export function formatOrder(t: { ogg?: string; mp3?: string }, canOgg: boolean): { fmt: 'ogg' | 'mp3'; file: string }[] {
  const out: { fmt: 'ogg' | 'mp3'; file: string }[] = [];
  if (canOgg && t.ogg) out.push({ fmt: 'ogg', file: t.ogg });
  if (t.mp3) out.push({ fmt: 'mp3', file: t.mp3 });
  return out;
}
