// DEC-220 ④ 활동 결산: 네 주의 순위가 선으로. 나머지(지금 결산표의 모든 항목)는 「자세히」 한 장에.
import { useState } from 'preact/hooks';
import { ACT_DATA, type CycleRecord } from '../../core/activity';
import { SCENES } from '../../core/activity-scenes';
import type { GameState } from '../../core/model';
import { Money, Num as Count, Rank } from '../num';
import { Stage, Txt, Btn, Num, at, fs, u, signed, won } from './kit';

const T = SCENES.settle;

export function Settle({ s, rec, close }: { s: GameState; rec: CycleRecord; close: () => void }) {
  const [more, setMore] = useState(false);
  const ranks = (s.activity?.ranks ?? []).filter((r) => r.cycle === rec.cycle).sort((a, b) => a.week - b.week);
  const worst = Math.max(2, ...ranks.map((r) => r.rank));
  const pts = ranks.map((r, i) => ({
    x: ranks.length === 1 ? 290 : 90 + (i * 410) / (ranks.length - 1),
    y: 140 + ((r.rank - 1) / (worst - 1)) * 200, rank: r.rank, win: r.win,
  }));
  const card = rec.win ? 'A11' : rec.nominee ? 'A10' : 'A09';
  const net = rec.revenue - rec.production;
  const fans = rec.liveChange ? rec.liveChange.core + rec.liveChange.light : rec.gain.core + rec.gain.light;
  const sheet = more && <div class="ax-sheet"><div><Rows s={s} rec={rec} /></div><button type="button" onClick={() => setMore(false)}>{T.back}</button></div>;
  return <Stage kind="settle act-settle" label={`${rec.debut ? '데뷔 활동' : '컴백 활동'} 결산`} bg={'activity-cards/' + card + '.webp'} pos="70% 20%"
    shade="linear-gradient(90deg,#120c24 34%,#120c24c0 52%,transparent 84%),linear-gradient(transparent 60%,#120c24)" over={sheet}>
    <Txt x={40} y={24} size={36}>{T.title}</Txt>
    <Txt x={42} y={76} size={15} soft>{rec.debut ? '데뷔 활동' : `${rec.cycle}번째 앨범`} · DAY {rec.comeback + 1} ~ {rec.end + 1}</Txt>
    <svg class="ax-chart" viewBox="0 0 993 459" style={at(0, 0, 993, 459)} aria-hidden="true">
      <polyline points={pts.map((p) => p.x + ',' + p.y).join(' ')} fill="none" stroke="#bafffc" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <ol aria-label="주차별 음악방송 순위" style={at(0, 0)}>
      {pts.map((p, i) => <li key={i}>
        <i class="ax-dot" style={{ position: 'absolute', left: u(p.x), top: u(p.y), width: u(16), height: u(16) }} />
        <b class={'ax-rank' + (p.rank === rec.bestRank ? ' best' : '')} style={{ position: 'absolute', left: u(p.x), top: u(p.y - 12), ...fs(p.rank === rec.bestRank ? 40 : 24) }}>{p.rank}위</b>
      </li>)}
    </ol>
    {!pts.length && <Txt x={60} y={220} size={22} soft>순위 없음</Txt>}
    {rec.aimLine && <Txt x={40} y={352} w={700} size={16}>{rec.aimLine}</Txt>}
    <Num x={40} y={386} label={T.fans} value={signed(fans)} tone="mint" />
    <Num x={220} y={386} label={T.album} value={rec.albumSales.toLocaleString('ko-KR') + '장'} />
    <Num x={400} y={386} label={T.money} value={won(net)} tone="pink" />
    <Btn x={596} y={388} w={130} on={false} onClick={() => setMore(true)}>{T.more}</Btn>
    <Btn x={752} y={388} w={206} onClick={close}>{T.next}</Btn>
  </Stage>;
}

function Rows({ s, rec }: { s: GameState; rec: CycleRecord }) {
  const L = ACT_DATA.lines;
  const net = rec.revenue - rec.production;
  const next = rec.next == null ? null : s.calendar?.comebacks.filter((d) => d > rec.end).sort((a, b) => a - b)[0] ?? rec.next;
  return <>
    <table>
      <tbody>
        <tr><td>음악방송 최고 순위</td><td>{rec.win ? <Rank n={1} /> : rec.bestRank ? <><Rank n={rec.bestRank} />{rec.nominee && <> (<Rank n={1} /> 후보)</>}</> : '순위 없음'}{rec.bestWeek && ` · ${rec.bestWeek}주차`}</td></tr>
        <tr><td>음악방송</td><td>{rec.win ? '1위' : rec.nominee ? '1위 후보' : '무대 ' + rec.shows + '회'}</td></tr>
        <tr><td>팬 수</td><td>코어 <Count value={rec.fans.core} /> · 라이트 <Count value={rec.fans.light} /></td></tr>
        <tr><td>활동 기간 변화</td><td>{rec.liveChange ? <>코어 <Count value={rec.liveChange.core} sign /> · 라이트 <Count value={rec.liveChange.light} sign /></> : '시작 기록 없음'}</td></tr>
        <tr><td>음원 차트</td><td>{ACT_DATA.musicWord[rec.music]}</td></tr>
        <tr><td>여론</td><td>{ACT_DATA.opinionWord[rec.opinion]}</td></tr>
        <tr><td>활동 횟수</td><td>무대 {rec.shows}회 · 팬 사인회 {rec.fansigns}회</td></tr>
        <tr><td>앨범 판매량</td><td><Count value={rec.albumSales} unit="장" /></td></tr>
        <tr><td>수입 − 제작비</td><td>+<Money v={rec.revenue} /> − 제작 <Money v={rec.production} /> = <b><Money v={net} sign /></b></td></tr>
      </tbody>
    </table>
    {rec.albumPlan && <p><b>〈{rec.albumPlan.name}〉</b><br />{rec.albumPlan.theme} · {rec.albumPlan.visual} · {rec.albumPlan.sound}</p>}
    {rec.concept && <p><b>이번 콘셉트 평</b> 「{rec.concept.name}」 · {rec.concept.title} — {rec.concept.text}</p>}
    <p>{rec.producer}</p>
    <p>{rec.win ? L.win : rec.debut ? L.firstNoWin : L.noWin}</p>
    <p>{s.mode === 'offseason' ? '공백기 · ' : ''}{next == null ? '다음 컴백 미정' : '다음 컴백　DAY ' + (next + 1) + (next > s.day ? ' · D−' + (next - s.day) : '')}</p>
  </>;
}
