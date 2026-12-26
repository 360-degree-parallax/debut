// 이야기 안에서 여는 지난 대사(DEC-381: 옛 「수첩」 단추는 지난 대사 보기만). 줄을 누르면 그 줄로.
import text from '../../data/desk.json';

export interface PastQuote { name: string; text: string; note: boolean; results: string[] }

export function PastLines({ quotes, idx, jump, close }: { quotes: PastQuote[]; idx: number; jump: (i: number) => void; close: () => void }) {
  return <>
    <h2>{text.log.lines}<button type="button" class="sl-close" onClick={close}>{text.book.close}</button></h2>
    {quotes.map((q, i) => (q.text || q.name) && (
      <button type="button" class={`sl-quote ${q.note ? 'note' : ''}`} key={i} aria-current={idx === i} onClick={() => jump(i)}>
        {q.name && <b>{q.name}</b>}{q.text}{q.results.map((r) => <small key={r}>{r}</small>)}
      </button>
    ))}
  </>;
}
