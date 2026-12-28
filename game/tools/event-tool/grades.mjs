// 한 판의 한 주당 마지막 관측만 사용한다. 떠난 멤버는 분모에서 제외.
export const members = ['T01', 'T02', 'T03', 'T20'];
export const metrics = ['rapport','chemi','guard','mental','stamina','motivation','vocal','dance','rap','stage','variety','allure','comm'];
export const grades = ['S','A','B','C','D'];

export function thresholds(values) {
  const n = values.length;
  if (values.some(x => !Number.isFinite(x))) throw Error('지표 값 누락');
  const row = [n, null, null, null, null, null];
  for (let min = 0; min <= 100; min++) {
    const hits = values.filter(x => x >= min).length;
    const pct = hits * 100 / n;
    if (!hits || pct < 1) break;
    const i = 1 + [5,20,50,80].filter(b => pct > b).length;
    if (i === 5 || !row[i]) row[i] = [min, hits];
  }
  return row;
}

export function summarize(runs) {
  if (runs.length !== 96 || runs.some(r => r.length !== 24 || r.includes(undefined))) throw Error('96판 × 24주를 확인해 주세요.');
  const table = {};
  members.forEach((id,i) => metrics.forEach((stat,j) => {
    table[id+'.'+stat] = Array.from({length:24}, (_,w) =>
      thresholds(runs.flatMap(r => r[w][i] ? [r[w][i][j]] : [])));
  }));
  return table;
}

// 게임에서 originalMin을 호출하는 조건만 편집한다. 설명 문구를 해석해 조건을 만들지 않는다.
export function nativeStats(id) {
  if (id === 'DAILY/close') return ['chemi'];
  if (/^DAILY\/(last|secret)$/.test(id)) return ['rapport'];
  if (/^DAILY\/(T02|T03|T20)-4[1-5]$/.test(id)) return ['rapport','chemi'];
  if (/^(CASUAL\/p(5[789]|60)|SERIES\/L(06|12|13|24|2-(0[1-9]|[1-3]\d|4[0-8])))$/.test(id)) return ['rapport'];
  if (/^URGENT\/guard:(T01|T02|T03|T20)$/.test(id)) return ['guard'];
  return [];
}

export const limitKey = id => id+'#'+(/^(DAILY|CASUAL)\//.test(id) ? id.split('/')[1] : 'main');

export function validLimits(key, limits) {
  const id=key.split('#')[0];
  if (key!==limitKey(id) || !limits || !Object.keys(limits).length) return false;
  const allowed = nativeStats(id);
  return Object.entries(limits).every(([stat,v]) => {
    if (!allowed.includes(stat) || !v || !Number.isInteger(v.min) || v.min<0 || v.min>100) return false;
    if (Object.keys(v).some(k => !['min','grade','weeks'].includes(k))) return false;
    if ('grade' in v) return grades.includes(v.grade) && !('weeks' in v);
    if (!('weeks' in v)) return true;
    return !!v.weeks && typeof v.weeks === 'object' && !Array.isArray(v.weeks) &&
      Object.keys(v.weeks).length > 0 && Object.entries(v.weeks).every(([w,g]) =>
        /^([1-9]|1\d|2[0-4])$/.test(w) && grades.includes(g));
  });
}
