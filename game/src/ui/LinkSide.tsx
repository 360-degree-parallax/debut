// LINK 「멤버의 방」(DEC-198): 왼쪽 얼굴 · 게이지, 답장에 찍히는 반응, 관계 단계가 오를 때의 장면.
// 공개 값(호감도 · 신뢰도 · 경계심 · 교류도)만 그림. 값은 엔진이 말풍선에 남긴 차이(line.fx)만 읽음.
import { isOutsider, outsideStage, stageName } from '../core/outside';
import { guestHalf, guestImg } from './guest-art';
import { ceoImg } from './ceo-art';
import { memberImg, asMember } from './member-art';
import { linkBond } from '../core/link-bond';
import { relStageOf, roomName, stageDef, stageOfMember } from '../core/chat';
import type { LineFx } from '../core/chat-model';
import { REL_LABEL } from '../core/labels';
import { goodBit } from '../core/link-fx';
import type { GameState } from '../core/model';
import { R } from '../game';
import { bigArt } from './team-view';
import { cssUrl, portraitUrl } from './Face';
import { OFFICE_BG } from './new-art';
import { linkContact } from './link-contacts';
import { linkBig, linkGroup } from './link-portraits';
import { Pfp } from './Pfp';
import { PxFace } from './pixel';
import { memberColor } from './vn-logic';

/** 방 얼굴 그림. 전용 원화가 있는 첫 팀은 원화, 나머지는 초상(TEAM과 같은 고르기). */
export const faceArt = (id: string) => asMember(bigArt(id), 'link');
/** LINK 큰 얼굴 칸의 <img> 값. 사용자가 고른 사진(DEC-360)이 있으면 그 사진, 없으면 원래 그림. */
export const bigPhoto = (id: string, cut: Parameters<typeof memberImg>[1], aspect: number) => {
  const p = linkBig(id);
  return p ? { src: portraitUrl(p.src), style: { objectPosition: p.at }, 'data-lk-photo': id } : memberImg(portraitUrl(faceArt(id)), cut, { aspect, screen: 'link' });
};
/** 단톡 사진 한 장. 첫 팀이 아니면 네 얼굴을 나눠 그림. */
export const GroupPhoto = ({ ids, small }: { ids: string[]; small?: boolean }) => {
  const src = linkGroup(ids);
  if (src) return <img class={small ? 'lkx-gphoto' : 'lkx-face'} src={portraitUrl(src)} data-lk-group alt="" decoding="async" />;
  // 셋 · 둘만 남은 방: 세로로 긴 칸으로 꽉 채움(배경이 비치지 않는 네 칸용 원화)
  if (ids.length < 4 && ids.every((id) => linkBig(id))) {
    const Box = small ? 'span' : 'div';
    return <Box class={small ? 'lkx-grid4 lkx-cols' : 'lkx-quad lkx-cols'} data-n={ids.length} aria-hidden="true">{ids.map((id) => <img key={id} src={portraitUrl(linkBig(id)!.src)} data-lk-photo={id} alt="" decoding="async" />)}</Box>;
  }
  return small ? <span class="lkx-grid4" aria-hidden="true">{ids.slice(0, 4).map((id) => <PxFace key={id} id={id} />)}</span>
    : <div class="lkx-quad">{ids.map((id) => <img key={id} {...memberImg(portraitUrl(faceArt(id)), 'face', { screen: 'link' })} alt="" decoding="async" />)}</div>;
};
/** LINK의 첫 팀 얼굴 뒤에 까는 장소 그림(DEC-264 · game/docs/assets/member-art-map.md). 앨범에 아직 없는 컷은 쓰지 않음. */
const PLACES: Record<string, string> = { T01: 'practice-room', T02: 'recording-booth', T03: 'dorm-rooftop', T20: 'backstage' };
export const placeStyle = (id: string): Record<string, string> => (PLACES[id] ? { '--lk-place': cssUrl(`scene/portrait/${PLACES[id]}.webp`) } : {});
const LABEL = { c: REL_LABEL.chemi, r: REL_LABEL.rapport, g: REL_LABEL.guard, e: '교류도', s: '체력', m: '의욕', n: '멘탈', x: '' } as const;
const bitText = (b: LineFx['bits'][number]) => `${b.label ?? LABEL[b.k]} ${b.d > 0 ? '+' + b.d : b.d}`;
const GAUGE = ['c', 'r', 'g', 'e'] as const;

/** 움직임이 끝나기 전(답 쓰는 중)에는 답하기 전 값을 보여 줌. */
export interface Live { fx: LineFx; waiting: boolean }

export function RoomSide({ s, id, live, openCard, quad, calm }: { s: GameState; id: string; live?: Live; openCard?: () => void; /** 단톡 사건: 왼쪽을 네 멤버 얼굴로(DEC-213) */ quad?: boolean; /** 먼저 연락하기가 열렸을 때: 게이지 대신 상태 메시지 한 줄(DEC-244) */ calm?: string }) {
  const m = s.members.find((x) => x.id === id), outside = isOutsider(s, id), rel = outside ? undefined : linkBond(s, id); // 팀 밖 사람은 팀의 관계 수치를 쓰지 않고 가까운 정도만
  const name = roomName(s, id);
  const art = m ? faceArt(id) : linkContact(id);
  const guest = !m && guestHalf(id) ? guestImg(guestHalf(id)!, 'close', 1.1) : null;
  const bits = live && !live.waiting ? live.fx.bits.filter((b) => b.id === id) : [];
  const back = (k: LineFx['bits'][number]['k']) => (live?.waiting ? live.fx.bits.find((b) => b.id === id && b.k === k)?.d ?? 0 : 0);
  const value = { c: rel?.chemi, r: rel?.rapport, g: rel?.guard, e: rel?.exchange };
  const stage = live?.waiting && live.fx.up?.id === id ? live.fx.up.from : m ? stageOfMember(s, id, R) : relStageOf(rel, R);
  const side = bits.filter((b) => b.k === 'm' || b.k === 'n');
  const ceo = id === 'ceo' && !quad; // 대표 방: 멤버 방과 같은 크기의 왼쪽 그림(사무실 + 상반신)
  return (
    <div class={'lkx-side' + (m ? '' : ceo ? ' ceo' : ' work')} style={{ '--mc': memberColor(id)?.bg ?? '#cdbfe6', ...placeStyle(id) } as Record<string, string>}>
      {m && !quad && PLACES[id] && <i class="lkx-facebg" aria-hidden="true" />}
      {quad ? <GroupPhoto ids={s.members.map((x) => x.id)} />
        : ceo ? <div class="lkx-face lkx-office"><img class="bg" src={portraitUrl(OFFICE_BG)} alt="" decoding="async" /><img class="who" {...ceoImg('talk', 1.28)} alt="" /></div>
        : m ? <img class="lkx-face" {...bigPhoto(id, 'close', 1.1)} alt="" decoding="async" />
        : guest ? <img class="lkx-face" {...guest} alt="" decoding="async" />
        : art && <img class="lkx-face" {...memberImg(portraitUrl(art), 'close', { aspect: 1.1, screen: 'link' })} alt="" decoding="async" />}
      <div class="lkx-info">
        <h2>
          {m && openCard ? <button type="button" class="lkx-name" data-lk-open-card={id} onClick={openCard} aria-label={`${name} 프로필 카드`}>{name}</button> : <span class="lkx-name">{name}</span>}
          {outside ? <small>{stageName(outsideStage(s, id))}</small> : rel && <small>{stageDef(stage).name}</small>}
          {side.map((b) => <em key={b.k} class={goodBit(b) ? 'up' : 'down'} role="status">{LABEL[b.k]} {b.d > 0 ? '▲' : '▼'}</em>)}
        </h2>
        {calm !== undefined ? calm && <p class="lkx-calm">“{calm}”</p> : rel && <ul class="lkx-gauges">
          {GAUGE.map((k) => {
            const n = Math.round(value[k]!) - back(k);
            const bit = bits.find((b) => b.k === k);
            return (
              <li key={k} data-rel={k} class={bit ? (goodBit(bit) ? 'up' : 'down') : ''} aria-label={`${LABEL[k]} ${n}`}>
                <span>{LABEL[k]}</span><b>{n}</b>
                <u><i style={{ width: Math.max(0, Math.min(100, n)) + '%' }} /></u>
                {bit && <em aria-hidden="true">{bit.d > 0 ? '▲' : '▼'}</em>}
              </li>
            );
          })}
        </ul>}
      </div>
    </div>
  );
}

/** 내 말풍선에 남는 반응: 얼굴 + 하트(내려가면 …) 옆으로 바뀐 값이 펼쳐졌다 접힘. 효과가 없으면 읽음. */
export function ReplyMark({ s, room, fx, live, numbers }: { s: GameState; room: string; fx: LineFx; live: boolean; numbers: boolean }) {
  const bits = fx.bits.filter((b) => b.k !== 'm' && b.k !== 'n');
  const who = room === 'group' ? bits[0]?.id ?? s.members[0]!.id : room;
  if (!fx.bits.length) return <p class={'lkx-mark seen' + (live ? ' live' : '')} data-lk-mark="seen">읽음</p>;
  const good = fx.bits.some(goodBit);
  const text = (b: LineFx['bits'][number]) => (room === 'group' && b.id !== 'team' ? roomName(s, b.id) + ' ' : '') + bitText(b);
  return (
    <p class={'lkx-mark' + (good ? ' up' : ' down') + (live ? ' live' : '')} data-lk-mark={good ? 'up' : 'down'}>
      <span class="lkx-react">
        <i aria-label={good ? '좋아하는 반응' : '아쉬운 반응'} role="img">{good ? '♥' : '…'}</i>
      </span>
      {numbers && bits.length > 0 && <span class="lkx-delta">{bits.map((b, i) => <b key={i} class={goodBit(b) ? 'up' : 'down'}>{text(b)}</b>)}</span>}
    </p>
  );
}

/** 관계 단계가 오른 순간 한 번. 누르면 건너뜀. */
export function StageUp({ s, up, bits, close }: { s: GameState; up: NonNullable<LineFx['up']>; bits: LineFx['bits']; close: () => void }) {
  return (
    <button type="button" class="lkx-up" data-lk-up onClick={close} style={{ '--mc': memberColor(up.id)?.bg ?? '#bafffc' } as Record<string, string>}>
      {linkContact(up.id) ? <img src={portraitUrl(linkContact(up.id)!)} alt="" /> : <img {...bigPhoto(up.id, 'chest', 1)} alt="" />}
      <span class="lkx-up-text">
        <strong>{roomName(s, up.id)}</strong>
        <span><s>{stageDef(up.from).name}</s> → <b>{stageDef(up.to).name}</b></span>
        {bits.filter((b) => b.id === up.id && b.k !== 'm' && b.k !== 'n').map((b) => <small key={b.label ?? b.k}>{bitText(b)}</small>)}
      </span>
    </button>
  );
}
