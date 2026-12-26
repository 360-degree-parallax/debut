import copy from '../../data/scoop.json';
import type { GameState, Message } from './model';

export function scoopArticle(s: GameState, message: Message) {
  const incident = message.incident ? s.incidents.find(i => i.uid === message.incident) : undefined;
  const entry = incident && copy.incidents[incident.id as keyof typeof copy.incidents];
  const name = s.members.find(m => m.id === incident?.members[0])?.name;
  const group = s.group.name || '신인 그룹';
  const byline = message.text.match(/^\[([^\]]+)\]\s*/);
  const key = /^feed:news:([^:]+):/.exec(message.id)?.[1];
  const lineup = message.id === 'opening:lineup' ? s.members.map(m=>m.id) : undefined;
  const body = message.id==='story:debut-photo' ? message.text.split('\n')[1] : lineup
    ? s.members.map(m=>m.name).join(' · ') + '  /  ' + s.company.name
    : key ? copy.feed[key as keyof typeof copy.feed] : undefined;
  const text = message.id==='story:debut-photo'?message.text.split('\n')[0]!:message.text.slice(byline?.[0].length ?? 0);
  const title = entry?.[1] && (name || !entry[1].includes('{이름}'))
    ? entry[1].replace('{이름}',()=>name ?? '').replace('{그룹}',()=>group)
    : text.replace(/^(기사 알림|모니터링):\s*/, '');
  const category = entry?.[0] ?? (message.id.startsWith('alumni:') ? '근황' : message.id.includes(':act:rank') ? '차트' : '연예');
  const scene = entry?.[3] ?? (/녹음/.test(title) ? 'recording-booth' : /연습|평가/.test(title) ? 'practice-room'
    : /대응|관리/.test(title) ? 'ilshin-office' : 'backstage');
  return {message, lineup, title:incident?.story?.report?.title ?? (incident?.page8 ? message.text.split('\n').slice(0,2).join(' · ') : title), category, scene, member: name ? incident?.members[0] : undefined,
    byline: byline?.[1], body: incident?.story?.report?.body ?? (incident?.page8 ? message.text.split('\n').slice(2).join('\n') : entry?.[2] ?? body), incident, pending: incident?.status === 'open'};
}

export type Article = ReturnType<typeof scoopArticle>;

export function scoopList(s: GameState) {
  return s.inbox.filter(m => m.channel === 'news').map(m => scoopArticle(s,m))
    .sort((a,b) => Number(b.pending)-Number(a.pending) ||
      (a.pending && b.pending ? a.incident!.deadline-b.incident!.deadline : 0) ||
      b.message.day-a.message.day || b.message.minute-a.message.minute);
}

// 열람은 대응과 별개다. 기한과 선택 결과는 사건 엔진만 변경한다.
export function readScoop(s: GameState, id?: string) {
  for (const m of s.inbox) if (m.channel === 'news' && (id === undefined || id === m.id)) m.read = true;
}
