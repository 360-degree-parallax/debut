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
    x: ranks.length === 1 ? 250 : 68 + (i * 364) / (ranks.length - 1),
    y: 130 + ((r.rank - 1) / (worst - 1)) * 190, rank: r.rank, win: r.win,
  }));
  const card = rec.win ? 'activity-cards/A11.webp' : 'art/stand/four-stage.webp';
  const net = rec.revenue - rec.production;
  const fans = rec.liveChange ? rec.liveChange.core + rec.liveChange.light : rec.gain.core + rec.gain.light;
  const sheet = more && <div class="ax-sheet"><div><Rows s={s} rec={rec} /></div><button type="button" onClick={() => setMore(false)}>{T.back}</button></div>;
  const line = pts.map((p) => p.x + ',' + p.y).join(' ');
  return <Stage kind="settle act-settle act-px" label={`${rec.debut ? '데뷔 활동' : '컴백 활동'} 결산`} bg={card} pos="50% 20%"
    shade="linear-gradient(90deg,#120c24 36%,#120c2400 58%),linear-gradient(transparent 68%,#120c24)" over={sheet}>
    <Txt x={32} y={20} size={24}>{T.title}</Txt>
    <Txt x={32} y={54} size={16} soft>{rec.debut ? '데뷔 활동' : `${rec.cycle}번째 앨범`} · DAY {rec.comeback + 1} ~ {rec.end + 1}</Txt>
    <svg class="ax-chart" viewBox="0 0 993 459" style={at(0, 0, 993, 459)} aria-hidden="true">
      <polyline points={line} fill="none" stroke="#a673ff" stroke-width="10" opacity=".28" />
      <polyline points={line} fill="none" stroke="#d9c6ff" stroke-width="3" />
    </svg>
    <ol aria-label="주차별 음악방송 순위" style={at(0, 0)}>
      {pts.map((p, i) => <li key={i}>
        <i class="ax-dot" style={{ left: u(p.x), top: u(p.y), width: u(12), height: u(12) }} />
        <b class={'ax-rank' + (i === pts.length - 1 ? ' last' : '')} style={{ left: u(p.x), top: u(p.y - 10), ...fs(i === pts.length - 1 ? 30 : 17) }}>{p.rank}위</b>
        <small class="ax-week" style={{ left: u(p.x), top: u(p.y + 12), ...fs(14) }}>{ranks[i]!.week}주</small>
      </li>)}
    </ol>
    {!pts.length && <Txt x={60} y={220} size={22} soft>순위 없음</Txt>}
    {rec.aimLine && <Txt x={32} y={352} w={700} size={16}>{rec.aimLine}</Txt>}
    <Num x={32} y={384} size={21} label={T.fans} value={signed(fans)} />
    <Num x={190} y={384} size={21} label={T.album} value={rec.albumSales.toLocaleString('ko-KR') + '장'} />
    <Num x={348} y={384} size={21} label={T.money} value={won(net)} />
    <Btn x={700} y={389} w={96} h={48} on={false} onClick={() => setMore(true)}>{T.more}</Btn>
    <Btn x={812} y={389} w={150} h={48} onClick={close}>{T.next}</Btn>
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
