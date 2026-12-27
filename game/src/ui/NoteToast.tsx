// 실시간 알림 한 줄: 위에서 내려오는 띠. 밤 하루 화면과 진행 화면의 돌발(DEC-427)이 같은 것을 씀
import type { ComponentChildren } from 'preact';
import { clockOf } from './day-arc-view';
import { colorOf } from './WeekBlocks';

export function NoteToast({ face, art, who, label, text, at, go, style, ...rest }: {
  /** 작은 동그란 얼굴 */ face?: ComponentChildren; /** 얼굴 대신 왼쪽을 채우는 큰 그림 */ art?: ComponentChildren; /** 이름 색(사람 · 방) */ who: string; label: string; text: string; at: number; go: () => void; style?: Record<string, string>; [attr: `data-${string}`]: string | undefined;
}) {
  return <button type="button" class={'df-toast' + (art ? ' has-art' : '')} {...rest} style={{ '--c': colorOf(who), ...style } as never} onClick={go}>
    {art ? <i class="note-art" aria-hidden="true">{art}</i> : face}<span><b>{label}</b>{text}</span><time class="fl-time">{clockOf(at % 1440 / 60)}</time></button>;
}
