import type { Rules } from '../core/config';
import { cleanName } from '../core/naming';
import T from '../../data/start-ui.json';

export function checkStartName(raw: string, rules: Rules) {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  const result = cleanName(raw, rules);
  // nameManager는 UTF-16 기준으로 저장한다. 이모지 중간에서 잘리지 않게 확인한다.
  const length = trimmed.length;
  const error = !trimmed ? '' : /https?:|www\./i.test(trimmed) ? T.link :
    !result.ok ? result.error : length > rules.naming.maxLen ? T.wide : '';
  return { length, error, name: result.ok && !error ? result.name : '' };
}

export function submitOnEnter(e: KeyboardEvent) {
  return e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && !e.repeat;
}
