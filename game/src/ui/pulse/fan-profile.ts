import { fansView, pulseView } from '../../core/feed';
import type { Rules } from '../../core/config';
import type { GameState } from '../../core/model';

export function fanDirectory(s: GameState, rules: Rules) {
  const accounts = fansView(s, rules);
  const favorites = accounts.filter(f => f.fav);
  const changes = (s.feed?.notes ?? []).slice().reverse().flatMap(note => {
    const account = accounts.find(f => f.id === note.fan);
    return account ? [{ ...note, account }] : [];
  });
  return { accounts, favorites, changes };
}

// 팬별 원문은 통합 피드에서 같은 사건의 대표 글로 묶였어도 상세를 열 수 있다.
export function publicFanPost(s: GameState, rules: Rules, id: string) {
  return pulseView(s, rules, 200).find(p => p.id === id && p.kind === 'fan' && !p.scheduled);
}

export const fanCovers: Record<string, string> = {
  fan_core:'dorm-rooftop', fan_photo:'backstage', fan_skill:'recording-booth',
  fan_pair:'practice-small', fan_all:'practice-room', fan_edit:'practice-small-night',
  fan_critic:'ilshin-stairs-dusk', fan_light:'ilshin-stairs',
};
