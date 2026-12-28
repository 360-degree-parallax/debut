const grades = ['S','A','B','C','D'];
// 같은 거리로 두 등급이 걸리거나 3점을 넘으면 원래 수치를 유지한다.
export function closest(row,min) {
  if (!row) return null;
  const options = grades.map((grade,i) => ({grade, value:row[i+1]?.[0]}))
    .filter(x => x.value !== undefined).map(x => ({...x,diff:Math.abs(x.value-min)}))
    .sort((a,b) => a.diff-b.diff);
  return options[0]?.diff <= 3 && options[0].diff !== options[1]?.diff ? options[0] : null;
}
