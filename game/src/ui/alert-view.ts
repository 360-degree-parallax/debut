// HOME 「알림」(DEC-425): 온 소식을 보낸 사람마다 한 장으로 모은다. 본문은 싣지 않고 무슨 일인지만 짧게 적는다. 화면 · DOM 없음, 읽기만.
import DAY from '../../data/home-day.json';
import { roomName } from '../core/chat';
import type { Rules } from '../core/config';
import { incidentDef } from '../core/incidents';
import type { GameState } from '../core/model';
import { actionableOffers } from '../core/night-rhythm';
import { reviewMail } from '../core/feed';
import type { HomeChip } from './home-chips';
import type { NewsItem } from './home-view';
import { linkContact } from './link-contacts';
import { rooms } from './link-rooms';
import { linkGroup } from './link-portraits';
import { talkDue } from './night-moon-view';

const T = DAY.alertCard;
const fill = (t: string, v: Record<string, string | number>) => t.replace(/\{([^}]+)\}/g, (_, k: string) => String(v[k] ?? ''));
const CEO = 'art/story/w05-ceo-photo.webp', OFFICE = 'scene/portrait/ilshin-office.webp', OFFER = 'activity-cards/M01.webp';

const SENDER: Record<string, string> = { 대표: 'ceo', 트레이너: 'trainer', '예능 작가': 'writer' };

export type AlertGo = { t: 'room'; room: string } | { t: 'post'; id: string; msg?: string } | { t: 'pulse'; id: string } | { t: 'todo'; key: string } | { t: 'chip'; key: string };
export interface AlertCard { key: string; who: string; note: string; today: boolean; /** 답하거나 처리할 것 */ need: boolean; art: string; go: AlertGo }

/** 보낸 사람의 그림. 사람이 없는 알림에 남의 얼굴을 세우지 않는다(DEC-418). */
export function senderArt(s: GameState, id: string | undefined): string {
  if (!id) return OFFICE;
  if (id === 'ceo') return CEO;
  if (id === 'group') return linkGroup(s.members.map((m) => m.id)) ? 'art/stand/sq-practice.webp' : linkContact('group')!;
  if (['T01', 'T02', 'T03', 'T20'].includes(id) && s.members.some((m) => m.id === id)) return `art/link-live/${id}.webp`;
  return linkContact(id) ?? OFFICE;
}

const short = (s: GameState, id: string) => s.members.find((m) => m.id === id)?.name ?? (id === 'ceo' ? T.ceo : roomName(s, id));

/** 답할 것(오늘까지 먼저) → 새 소식. news = homeNews 전부(칩에 나온 톡은 빠져 있음), inc = 맨 앞 사건의 uid. */
export function alertCards(s: GameState, R: Rules, p: { chips: HomeChip[]; news: NewsItem[]; inc?: string }): AlertCard[] {
  const out: AlertCard[] = [];
  const seen = new Set<string>();
  const add = (c: AlertCard) => { if (!seen.has(c.key)) { seen.add(c.key); out.push(c); } };
  const incident = (uid: string) => {
    const i = s.incidents.find((x) => x.uid === uid), def = i && incidentDef(i.id);
    if (!i || !def) return;
    const m = s.inbox.find((x) => x.incident === uid);
    const dm = m?.channel === 'dm' ? m.from : m?.channel === 'group' ? 'group' : undefined;
    // 「트레이너 메일: 연습 불참」 → 보낸 사람 · 무슨 일
    const cut = def.title.indexOf(': '), from = cut < 0 ? '' : def.title.slice(0, cut).replace(/ 메일$/, '');
    const face = dm ?? SENDER[from] ?? (i.members.length === 1 ? i.members[0] : undefined);
    add({ key: 'inc:' + uid, who: dm ? short(s, dm) : from || T.incident, note: cut < 0 ? def.title : def.title.slice(cut + 2), today: true, need: true, art: senderArt(s, face),
      go: dm ? { t: 'room', room: dm } : { t: 'post', id: 'inc:' + uid, msg: m?.id } });
  };
  for (const c of p.chips) {
    if (c.kind === 'talk' && c.room) add({ key: 'room:' + c.room, who: short(s, c.room), note: T.urgent, today: talkDue(s, R, c.room) === 'today', need: true, art: senderArt(s, c.room), go: { t: 'room', room: c.room } });
    else if (c.kind === 'post') {
      const list = actionableOffers(s), now = list.filter((x) => x.expires === s.day).length;
      add({ key: 'offer', who: fill(T.offer, { n: now || list.length }), note: T.wait, today: now > 0, need: true, art: OFFER, go: { t: 'chip', key: c.key } });
    } else add({ key: c.key, who: T.todo, note: c.short, today: true, need: true, art: OFFICE, go: { t: 'chip', key: c.key } });
  }
  if (p.inc) incident(p.inc);
  const mails: NewsItem[] = [], posts: NewsItem[] = [];
  for (const n of p.news) {
    if (n.kind === 'todo') add({ key: n.key, who: T.todo, note: n.preview, today: true, need: true, art: OFFICE, go: { t: 'todo', key: n.todo! } });
    else if (n.kind === 'link' && n.room) {
      const r = rooms(s).find((x) => x.id === n.room), wait = r?.badge?.kind === 'action';
      add({ key: 'room:' + n.room, who: n.who, note: wait ? T.wait : fill(T.talk, { n: r?.unread || 1 }), today: wait && talkDue(s, R, n.room) === 'today', need: wait, art: senderArt(s, n.room), go: { t: 'room', room: n.room } });
    } else if (n.kind === 'mail') {
      const m = s.inbox.find((x) => x.id === n.msg), review = m && reviewMail(s, m);
      if (review?.open) add({ key: 'rv:' + review.uid, who: review.member, note: T.review, today: review.deadlineDay <= s.day, need: true,
        art: senderArt(s, s.members.find((x) => x.name === review.member)?.id), go: { t: 'post', id: 'rv:' + review.uid, msg: n.msg } });
      else if (n.badge?.kind === 'action' && m?.incident) incident(m.incident);
      else mails.push(n);
    } else if (n.kind === 'pulse') posts.push(n);
  }
  // 읽기만 하면 되는 것은 종류마다 한 장
  if (mails.length) add({ key: 'mails', who: 'POST', note: fill(T.mail, { n: mails.length }), today: false, need: false, art: OFFICE, go: { t: 'post', id: 'msg:' + mails[0]!.msg, msg: mails[0]!.msg } });
  if (posts.length) add({ key: 'pulse', who: 'PULSE', note: fill(T.pulse, { n: posts.length }), today: false, need: false, art: 'art/stand/sq-stage.webp', go: { t: 'pulse', id: posts[0]!.post! } });
  const rank = (c: AlertCard) => (c.today ? 0 : c.need ? 1 : 2);
  return out.map((c, i) => [c, i] as const).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([c]) => c);
}

/** 한 번에 네 장. 다섯 장부터는 다음 묶음으로 넘긴다. */
export const alertPage = (list: AlertCard[], page: number): { rows: AlertCard[]; rest: number } => {
  const pages = Math.max(1, Math.ceil(list.length / 4)), at = (page % pages) * 4;
  return { rows: list.slice(at, at + 4), rest: Math.max(0, list.length - 4) };
};
