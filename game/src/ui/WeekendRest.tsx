import { useRef, useState } from 'preact/hooks';
import type { Activity } from '../core/weekend';
import { reward } from '../core/weekend';
import type { GameState } from '../core/model';
import { R } from '../game';
import { portraitUrl } from './Face';

const text = [
  '알람을 끄고 이불을 턱밑까지 끌어올린다.',
  '창가에 앉아 따뜻한 커피와 토스트를 먹는다.',
  '헤드폰을 쓰고 좋아하는 앨범을 처음부터 듣는다.',
  '밀린 예능을 몰아본다. 오늘은 메모장도 덮어 둔다.',
];
function Photo({ item }: { item: Activity }) {
  const i = item.image!;
  return (
    <span class="we-rest-photo" aria-hidden="true">
      <span
        style={{
          backgroundImage: 'url(' + portraitUrl('weekend/rest.webp') + ')',
          backgroundPosition: (i % 2 ? 'right' : 'left') + ' ' + (i < 2 ? 'top' : 'bottom'),
        }}
      />
    </span>
  );
}

export type RestView = 'quick' | 'gallery' | 'agenda' | 'wide';
interface Props {
  s: GameState;
  mode: RestView;
  items: Activity[];
  initial?: string;
  am?: string;
  later?: Activity;
  open: (mode: RestView) => void;
  back: () => void;
  go: (a: Activity) => void;
  error: string;
}
export function WeekendRest({ s, mode, items, initial, am, later, open, back, go, error }: Props) {
  const [id, choose] = useState(initial ?? 'rest-2');
  const swipe = useRef<number | null>(null);
  const index = Math.max(
    0,
    items.findIndex((a) => a.id === id),
  );
  const item = items[index]!;
  const step = (dir: number) => choose(items[(index + dir + items.length) % items.length]!.id);
  const half = am ? '오후' : '오전',
    day = s.day % 7 === 5 ? '토요일' : '일요일';
  const energy = s.manager.energy;
  const delta =
    '기력 ' +
    Number(energy.toFixed(2)) +
    ' → ' +
    Number(Math.min(100, energy + R.weekPlan.restEnergy).toFixed(2));
  const next = am
    ? '18:00　저녁'
    : later
      ? '14:00　' + later.name + ' ' + later.role + '와 약속'
      : '14:00　오후 자유 시간';
  const title = (
    <div class="we-rest-title">
      <button aria-label="뒤로" onClick={back}>
        ←
      </button>
      휴식
      <span>
        {day} {half}
      </span>
    </div>
  );
  const action = (
    <button class="we-rest-submit we-go" onClick={() => go(item)}>
      {half} 보내기<span>→</span>
    </button>
  );
  const caption = (
    <div key={'caption-' + id} aria-live="polite" class="we-rest-caption">
      {mode === 'agenda' && (
        <div>
          0{index + 1}　/　0{items.length}
        </div>
      )}
      {mode === 'quick' && (
        <div>
          {day}　/　{half}
        </div>
      )}
      {mode === 'wide' && <div>ϟ　{delta}</div>}
      <h2>{item.name}</h2>
      <p>{mode === 'quick' ? delta : text[item.image!]}</p>
      {mode === 'wide' && <strong>{next}</strong>}
    </div>
  );
  const options = items.map((a) => (
    <button
      key={a.id}
      aria-label={a.name}
      aria-pressed={a.id === item.id}
      class="we-rest-option"
      onClick={() => choose(a.id)}
    >
      {mode !== 'quick' && <Photo item={a} />}
      {mode !== 'agenda' && <strong>{a.name}</strong>}
      {(mode === 'quick' || mode === 'gallery') && <span>{reward(a, s, R)}</span>}
      {a.id === item.id && (mode === 'wide' || mode === 'gallery') && <i aria-hidden="true">✓</i>}
    </button>
  ));
  return (
    <div class={'we-rest we-rest-' + mode}>
      {mode === 'quick' ? (
        <>
          <div class="we-rest-hero">
            <Photo key={'photo-' + id} item={item} />
            {caption}
          </div>
          <div class="we-rest-list">
            <div class="we-rest-title">
              ☾ 휴식
              <button aria-label="닫기" onClick={back}>
                ×
              </button>
            </div>
            {options}
            <div class="we-rest-next">{next}</div>
            {action}
          </div>
        </>
      ) : mode === 'gallery' ? (
        <>
          <div class="we-rest-top">
            {title}
            <strong>{next}</strong>
          </div>
          <div class="we-rest-cards">{options}</div>
          <div class="we-rest-bottom">
            {caption}
            <span class="we-rest-gain">{delta}</span>
            <button class="we-rest-submit" onClick={() => open('agenda')}>
              오늘 일정　›
            </button>
            {action}
          </div>
        </>
      ) : mode === 'wide' ? (
        <>
          <Photo key={'photo-' + id} item={item} />
          {title}
          {caption}
          <div class="we-rest-list">
            {options}
            {action}
          </div>
        </>
      ) : (
        <>
          <div
            class="we-rest-hero"
            onPointerDown={(e) => {
              swipe.current = (e.target as Element).closest('button') ? null : e.clientX;
            }}
            onPointerCancel={() => {
              swipe.current = null;
            }}
            onPointerUp={(e) => {
              if (swipe.current === null) return;
              const d = e.clientX - swipe.current;
              swipe.current = null;
              if (Math.abs(d) > 35) step(d > 0 ? -1 : 1);
              else if (Math.abs(d) < 8) open('wide');
            }}
          >
            <Photo key={'photo-' + id} item={item} />
            {title}
            <button class="we-rest-expand" aria-label="사진 크게 보기" onClick={() => open('wide')}>
              ⛶
            </button>
            <button class="we-rest-prev" aria-label="이전 활동" onClick={() => step(-1)}>
              ‹
            </button>
            <button class="we-rest-next-photo" aria-label="다음 활동" onClick={() => step(1)}>
              ›
            </button>
            {caption}
          </div>
          <div class="we-rest-plan">
            <div class="we-rest-stamp">
              오늘 일정
              <span>
                {day}　{am ? '14:00' : '10:32'}
              </span>
            </div>
            <div class="we-rest-slots">
              {(['오전', '오후'] as const).map((h, i) => (
                <div key={h} class={half === h ? 'we-rest-current' : ''}>
                  <div>
                    {i ? '14:00' : '오전'}　{half === h ? '선택 중' : i ? (later ? '약속 확정' : '오후') : '완료'}
                  </div>
                  <strong>
                    {half === h ? item.name : i ? (later ? later.name + ' ' + later.role : '자유 시간') : am}
                  </strong>
                  {half === h ? (
                    <span class="we-rest-gain">{delta}</span>
                  ) : (
                    i && later && <span>{later.hint}</span>
                  )}
                </div>
              ))}
            </div>
            <strong>휴식　·　{items.length}가지 중 선택</strong>
            <div class="we-rest-thumbs">{options}</div>
            {action}
          </div>
        </>
      )}
      {error && (
        <div class="we-rest-error" role="alert">
          {error}
        </div>
      )}
    </div>
  );
}
