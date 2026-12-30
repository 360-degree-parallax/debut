// LINK 연락처는 표시명이 아닌 저장된 방/화자 ID로 구분한다.
import { portraitOf } from '../core/face';
import { OUTSIDE } from '../core/outside';
import { CEO_FACE } from './new-art';
// 주말의 실명 인맥과 직함만 같은 업무 연락처는 다른 사람이다.
const contacts = new Map<string,string>([
  ['ceo',CEO_FACE],
  ['applicant','art/link-pfp/contacts/applicant.webp'],
  ['crew','art/link-pfp/contacts/crew.webp'],
  ['family:T01','art/link-pfp/contacts/family-T01.webp'],
  ['family:T02','art/link-pfp/contacts/family-T02.webp'],
  ['family:T03','art/link-pfp/contacts/family-T03.webp'],
  ['family:T20','art/link-pfp/contacts/family-T20.webp'],
  ['friend:T01','art/link-pfp/contacts/friend-T01.webp'],
  ['friend:T02','art/link-pfp/contacts/friend-T02.webp'],
  ['friend:T03','art/link-pfp/contacts/friend-T03.webp'],
  ['friend:T20','art/link-pfp/contacts/friend-T20.webp'],
  ['group','art/link-pfp/contacts/group.webp'],
  ['junk','art/link-pfp/contacts/junk.webp'],
  ['planner','art/link-pfp/contacts/planner.webp'],
  ['producer','art/link-pfp/contacts/producer.webp'],
  ['reporter','art/link-pfp/contacts/reporter.webp'],
  ['rivalmgr','art/link-pfp/contacts/rivalmgr.webp'],
  ['senior','art/link-pfp/contacts/senior.webp'],
  ['trainer','art/link-pfp/contacts/trainer.webp'],
  ['visitor','art/link-pfp/contacts/visitor.webp'],
  ['writer','art/link-pfp/contacts/writer.webp'],
]);

/** 팀 밖 사람은 프로필 얼굴을 쓴다 */
export const linkContact = (id:string) => contacts.get(id) ?? (id in OUTSIDE ? portraitOf(id) ?? undefined : undefined);
