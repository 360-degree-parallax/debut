import { portraitUrl } from './Face';

type Signal = 'call-speaker' | 'call-active' | 'call-incoming' | 'media-video' | 'media-photo' | 'account-official' | 'share-scope';

/** 옆에 항상 한글 명칭이 있다. 외부 SVG도 현재 글자색을 따라가도록 마스크로 표시한다. */
export function SignalIcon({ name }: { name: Signal }) {
  const mask = 'url("' + portraitUrl('icons/' + name + '.svg') + '") center / contain no-repeat';
  return <i aria-hidden="true" data-signal={name} style={{ display: 'inline-block', width: '1.12em', height: '1.12em', verticalAlign: '-.2em', marginRight: '.28em', backgroundColor: 'currentColor', mask, WebkitMask: mask }} />;
}
