#!/usr/bin/env python3
"""시장조사 DB 만들기.

원본(고치는 곳):
  01-market-research/data/*.csv     관측값(숫자 + 정성 관찰)
  00-overview/data/res-importance.csv  조사(RES) 주제·중요도·문서
  05-validation/res-ledger.md        조사 상태
  07-ideation/data/findings.csv      발견(FND)
만들어지는 곳(직접 고치지 않음):
  research-db/research-db.json      웹페이지와 찾기 도구가 읽음
  research-db/research-db.csv       한 DB 표(행 = 레퍼런스 · 조사 · 발견 · 빈칸 · 관측값, row_type 칸)
  research-db/STATUS.md             요약 · 빈칸 · 검사 결과
쓰는 법:  python3 research-db/build.py          (검사 오류가 있으면 1로 끝남)
"""
import csv, glob, json, os, re, sys, collections

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'research-db')
GRADES = {'A', 'B', 'C', 'D', 'U'}
VTYPES = {'관측', '보도', '추정', '계산', '자기보고', '회사주장'}
FIELDS = ['id', 'ref', 'res', 'kind', 'entity', 'market', 'platform', 'category', 'metric', 'value', 'unit',
          'denom', 'grade', 'vtype', 'otype', 'url', 'pub', 'obs', 'limits', 'file']
NUM = re.compile(r'^[-+~약]?\s*[\d,]*\.?\d+\s*[%+]?$')


def rd(p):
    with open(p, newline='', encoding='utf-8-sig') as f:
        return list(csv.DictReader(f))


def na(v):
    v = (v or '').strip()
    return '' if v.upper() in ('NA', 'N/A', '-', 'NONE') else v


def market(v):
    s = na(v)
    if not s:
        return 'NA'
    low = s.lower()
    if '글로벌' in s or 'global' in low or s == '전체':
        return '글로벌'
    for key, names in (('KR', ('kr', '한국', 'korea')), ('JP', ('jp', '일본', 'japan')),
                       ('US', ('us', '미국', 'usa')), ('TW', ('tw', '대만', 'taiwan')),
                       ('CN', ('cn', '중국', 'china'))):
        if any(low == n or low.startswith(n) for n in names):
            return key
    return '기타'


def kind(value, given=''):
    g = na(given)
    if g in ('수치', '정성'):
        return g
    return '수치' if NUM.match(na(value)) else '정성'


def resid(v, fallback):
    m = re.search(r'RES-\d{3}(?:[~\-]\d{3})?', v or '')
    return m.group(0).replace('RES-001-010', 'RES-001~010') if m else fallback


def common(r, fn, fallback):
    """공통 헤더 · 예전 Codex 헤더(region) 둘 다."""
    known = {'record_id', 'research_id', 'entity', 'entity_id', 'category', 'market', 'region', 'platform',
             'source_id', 'source_url', 'source_type', 'published_at', 'observed_at', 'metric', 'value',
             'unit', 'denominator', 'evidence_grade', 'value_type', 'observation_type', 'limitations',
             'kind', 'doc_section'}
    extra = {k: v for k, v in r.items() if k and k not in known and na(v)}
    raw = na(r.get('market') or r.get('region'))
    if raw and market(raw) in ('기타', '글로벌') and raw not in ('글로벌', '기타'):
        extra['market_raw'] = raw
    return dict(ref='', id=r.get('record_id', ''), res=resid(r.get('research_id'), fallback),
                kind=kind(r.get('value'), r.get('kind')), entity=na(r.get('entity')),
                market=market(r.get('market') or r.get('region')), platform=na(r.get('platform')),
                category=na(r.get('category')) or na(r.get('category_detail')), metric=na(r.get('metric')),
                value=na(r.get('value')), unit=na(r.get('unit')), denom=na(r.get('denominator')),
                grade=na(r.get('evidence_grade')), vtype=na(r.get('value_type')),
                otype=na(r.get('observation_type')), url=na(r.get('source_url')),
                pub=na(r.get('published_at')), obs=na(r.get('observed_at')),
                limits=na(r.get('limitations')), file=fn, extra=extra)


def blank(fn, res, i, **kw):
    d = {k: '' for k in FIELDS}
    d.update(id=f'{res.lower()}-{i:04d}', res=res, file=fn, market='NA', extra={}, ref='')
    d.update(kw)
    d['kind'] = kind(d['value'], kw.get('kind', ''))
    return d


def odd(rows, fn, res):
    """공통 헤더 이전의 표 4개."""
    out = []
    if 'motive' in fn:  # RES-033: 교차표 → 칸마다 한 줄
        for r in rows:
            for k, v in r.items():
                if k not in ('category', 'n'):
                    out.append(blank(fn, res, len(out) + 1, entity=r['category'], category='동기 겹침',
                                     metric=f'{k} 태그 수', value=v, unit='건', denom=f"{r['n']}(표본)",
                                     grade='C', vtype='계산', otype='집계'))
    elif 'roster' in fn:  # RES-035
        for r in rows:
            out.append(blank(fn, res, len(out) + 1, entity=f"{r['ip']} · {r['character']}",
                             category='캐릭터 인기', metric=f"{r['metric']} 순위 {r['rank']}",
                             value=r['votes'], unit='표', url=r['source'], grade='C', vtype='관측',
                             otype='공개페이지', limits=r.get('note', '')))
    elif 'session' in fn:  # RES-037
        for r in rows:
            out.append(blank(fn, res, len(out) + 1, id=r.get('record_id') or f'{res.lower()}-{len(out)+1:04d}', entity=r['product'], platform=r['platform'],
                             category='세션·루프', metric='한 판 길이·주기', kind='정성',
                             value=f"{r['observed_time_or_cadence']} / 루프: {r['loop']}", url=r['source'],
                             grade='B', vtype='관측', otype='공개페이지'))
    elif 'overseas' in fn:  # RES-038
        for r in rows:
            out.append(blank(fn, res, len(out) + 1, id=r.get('record_id') or f'{res.lower()}-{len(out)+1:04d}', entity=r['case'], market=market(r['market']),
                             category='해외 사례', metric='근거', kind='정성', value=r['evidence'],
                             url=r['source'], grade='B', vtype='보도', otype='문서'))
    return out


TAX = json.load(open(os.path.join(OUT, 'taxonomy.json'), encoding='utf-8'))
ENUM = {'type': 'type', 'genre': 'genre', 'markets': 'market', 'status': 'status', 'start_format': 'start_format',
        'protagonist_who': 'protagonist_who', 'protagonist_custom': 'protagonist_custom',
        'protagonist_gender': 'protagonist_gender', 'pov': 'pov', 'failure': 'failure', 'cast_shape': 'cast_shape',
        'relation': 'relation', 'intensity': 'intensity', 'late_game': 'late_game', 'bm': 'bm', 'ai_use': 'ai_use',
        'channels': 'channel'}


def load_refs(records):
    """레퍼런스: refs/index.csv(목록) + refs/cards/*.jsonl(칸). 관측값에 ref id를 붙임."""
    err = []
    idx = os.path.join(OUT, 'refs', 'index.csv')
    if not os.path.exists(idx):
        return [], err
    refs, by_alias = [], {}
    for r in rd(idx):
        al = [a.strip() for a in r['aliases'].split(' | ') if a.strip()]
        d = dict(ref=r['ref_id'], name=r['name'], aliases=al, type=r['type'], main=r['main'],
                 markets=[m for m in r['markets'].split(';') if m], n=0, filled=False)
        if r['type'] not in TAX['type']:
            err.append(f"{r['ref_id']}: 종류 '{r['type']}'")
        refs.append(d)
        for a in al:
            by_alias[a] = d
    for rec in records:
        d = by_alias.get(rec['entity'])
        rec['ref'] = d['ref'] if d else ''
        if d:
            d['n'] += 1
    ids = {d['ref']: d for d in refs}
    recids = {r['id'] for r in records}
    for p in sorted(glob.glob(os.path.join(OUT, 'refs', 'cards', '*.jsonl'))):
        for i, line in enumerate(open(p, encoding='utf-8'), 1):
            if not line.strip():
                continue
            try:
                c = json.loads(line)
            except Exception as e:
                err.append(f'{os.path.basename(p)}:{i} JSON 오류 {e}')
                continue
            d = ids.get(c.get('ref'))
            if not d:
                err.append(f"{os.path.basename(p)}:{i} 모르는 ref {c.get('ref')}")
                continue
            for k, cell in c.items():
                if k in ('ref', 'name'):
                    continue
                if isinstance(cell, dict) and k in ENUM:
                    vs = cell.get('v')
                    vs = vs if isinstance(vs, list) else [vs]
                    bad = [v for v in vs if v not in TAX[ENUM[k]]]
                    if bad:
                        err.append(f"{c['ref']}.{k}: 목록에 없는 값 {bad}")
                if isinstance(cell, dict):
                    miss = [e for e in cell.get('ev', []) if e not in recids]
                    if miss:
                        err.append(f"{c['ref']}.{k}: 없는 근거 id {miss[:3]}")
                d['markets_cell' if k == 'markets' else k] = cell  # index의 markets 목록은 그대로 둠
            d['filled'] = True
    return refs, err


CHR_ENUM = {'cast_tier': 'chr_tier', 'final_result': 'chr_result', 'archetype': 'chr_archetype',
            'narrative_function': 'chr_function', 'arc_type': 'chr_arc', 'layer_gap': 'chr_gap'}
CHR_REAL_NA = ('private_self', 'desire', 'fear', 'value', 'contradiction', 'habit', 'camera_gap', 'layer_gap')


def load_chars(records):
    """인물 DB(RES-059): chars/cards/*.jsonl + relations-*.csv + events-*.csv. 칸 값·근거·관계 양끝 검사."""
    err, chars = [], []
    base = os.path.join(OUT, 'chars')
    if not os.path.isdir(base):
        return chars, [], [], err
    recids = {r['id'] for r in records}
    for p in sorted(glob.glob(os.path.join(base, 'cards', '*.jsonl'))):
        fn = os.path.basename(p)
        for i, line in enumerate(open(p, encoding='utf-8'), 1):
            if not line.strip():
                continue
            try:
                c = json.loads(line)
            except Exception as e:
                err.append(f'chars/{fn}:{i} JSON 오류 {e}')
                continue
            cid = c.get('chr', '')
            for k, cell in c.items():
                if not isinstance(cell, dict):
                    continue
                vs = cell.get('v')
                if k in CHR_ENUM:
                    vl = vs if isinstance(vs, list) else [vs]
                    bad = [v for v in vl if v not in TAX.get(CHR_ENUM[k], [])]
                    if bad:
                        err.append(f'{cid}.{k}: 목록에 없는 값 {bad}')
                if k == 'skills' and isinstance(vs, dict):
                    bad = [v for v in vs.values() if v not in TAX.get('chr_skill', [])]
                    if bad:
                        err.append(f'{cid}.skills: 목록에 없는 값 {bad}')
                if cell.get('g') and cell['g'] not in GRADES:
                    err.append(f"{cid}.{k}: 등급 '{cell['g']}'")
                miss = [e for e in cell.get('ev', []) if e not in recids]
                if miss:
                    err.append(f'{cid}.{k}: 없는 근거 id {miss[:3]}')
            if c.get('reality') == '실제':
                for k in CHR_REAL_NA:
                    v = (c.get(k) or {}).get('v') if isinstance(c.get(k), dict) else c.get(k)
                    if v not in (None, '', '해당 없음'):
                        err.append(f'{cid}.{k}: 실제 인물은 해당 없음이어야 함')
            c['file'] = fn
            chars.append(c)
    seen = collections.Counter(c.get('chr') for c in chars)
    err += [f'{k}: 인물 id 중복' for k, v in seen.items() if v > 1]
    ids = set(seen)
    rels, evts = [], []
    for p in sorted(glob.glob(os.path.join(base, 'relations-*.csv'))):
        for r in rd(p):
            if r.get('type') not in TAX.get('chr_rel', []):
                err.append(f"{r.get('rel_id')}: 관계 종류 '{r.get('type')}'")
            for e in ('from', 'to'):
                if r.get(e) not in ids:
                    err.append(f"{r.get('rel_id')}: 없는 인물 {r.get(e)}")
            rels.append(r)
    for p in sorted(glob.glob(os.path.join(base, 'events-*.csv'))):
        for r in rd(p):
            if r.get('type') not in TAX.get('chr_event', []):
                err.append(f"{r.get('evt_id')}: 사건 종류 '{r.get('type')}'")
            if r.get('chr') not in ids:
                err.append(f"{r.get('evt_id')}: 없는 인물 {r.get('chr')}")
            evts.append(r)
    return chars, rels, evts, err


def ledger():
    st = {}
    p = os.path.join(ROOT, '05-validation/res-ledger.md')
    for line in open(p, encoding='utf-8'):
        c = [x.strip() for x in line.strip().strip('|').split('|')]
        if len(c) >= 3 and c[0].startswith('RES-'):
            st[c[0]] = dict(topic=c[1], status=c[2])
    return st


def status_text(value):
    """Keep the primary status and complete inline links in the Markdown index."""
    first = re.split(r' — | · (?:담당|추가 조사)', value, maxsplit=1)[0]
    return re.sub(r'`(01-market-research/[^`]+[.]md)`', r'[조사 메모](../\1)', first) or '—'


def main():
    warn, err = [], []
    research = {}
    for r in rd(os.path.join(ROOT, '00-overview/data/res-importance.csv')):
        research[r['res_id']] = dict(res=r['res_id'], topic=r['topic'], importance=r['importance'],
                                     skeleton=r['skeleton'], best_grade=r['best_grade'],
                                     summary=r['one_line'], doc=na(r['path']), status='')
    for k, v in ledger().items():
        ids = [k]
        m = re.match(r'RES-(\d{3})~(\d{3})', k)
        if m:
            ids = [f'RES-{n:03d}' for n in range(int(m.group(1)), int(m.group(2)) + 1)]
        for i in ids:
            d = research.setdefault(i, dict(res=i, topic=v['topic'], importance='', skeleton='',
                                            best_grade='', summary='', doc='', status=''))
            d['status'] = v['status']
            if not d['topic']:
                d['topic'] = v['topic']

    records = []
    for p in sorted(glob.glob(os.path.join(ROOT, '01-market-research/data/*.csv'))):
        fn = os.path.relpath(p, ROOT)
        base = os.path.basename(p)
        m = re.match(r'res-(\d{3})', base)
        fallback = f'RES-{m.group(1)}' if m else 'RES-???'
        rows = rd(p)
        if not rows:
            warn.append(f'{fn}: 빈 파일')
            continue
        head = set(rows[0].keys())
        if {'record_id', 'metric', 'value'} <= head:
            got = [common(r, fn, fallback) for r in rows]
        else:
            got = odd(rows, fn, fallback)
            if not got:
                err.append(f'{fn}: 모르는 헤더 {sorted(head)[:6]}')
        for i, d in enumerate(got, 1):
            if not d['id']:
                d['id'] = f"{d['res'].lower()}-{i:04d}"
        records += got

    seen = collections.Counter(r['id'] for r in records)
    for r in records:
        if seen[r['id']] > 1:
            r['id'] = f"{r['id']}@{os.path.basename(r['file'])[:7]}"
    for r in records:
        if r['grade'] and r['grade'] not in GRADES:
            err.append(f"{r['id']}: 등급 '{r['grade']}' (A·B·C·D·U만)")
        if r['vtype'] and r['vtype'] not in VTYPES:
            warn.append(f"{r['id']}: value_type '{r['vtype']}'")
        if r['grade'] in ('A', 'B') and not r['url']:
            warn.append(f"{r['id']}: {r['grade']} 등급인데 출처 URL 없음")
        if not r['grade']:
            warn.append(f"{r['id']}: 등급 없음")
        if r['res'] not in research:
            research[r['res']] = dict(res=r['res'], topic='', importance='', skeleton='', best_grade='',
                                      summary='', doc='', status='')

    findings = []
    for f in rd(os.path.join(ROOT, '07-ideation/data/findings.csv')):
        findings.append(dict(fnd=f['fnd_id'], res=f['res_id'], text=f['statement'], grade=f['evidence_grade'],
                             verified=f['verified'], skeleton=f['skeleton'], funnel=f['funnel'],
                             motive=f['motive'], risk=f['risk'], direction=f['direction'],
                             url=f['source_url'].split(';')[0]))

    cnt = collections.Counter(r['res'] for r in records)
    fcnt = collections.Counter(f['res'] for f in findings)
    for k, d in research.items():
        d['records'] = cnt.get(k, 0)
        d['findings'] = fcnt.get(k, 0)
        if d['doc'] and not os.path.exists(os.path.join(ROOT, d['doc'].split(';')[0])):
            warn.append(f'{k}: 문서 경로 없음 {d["doc"]}')
    research = sorted(research.values(), key=lambda d: d['res'])
    no_data = [d['res'] for d in research if not d['records'] and d['doc']]

    refs, rerr = load_refs(records)
    err += rerr
    chars, rels, evts, cerr = load_chars(records)
    err += cerr
    db = dict(research=research, records=records, findings=findings, refs=refs,
              counts=dict(research=len(research), records=len(records), findings=len(findings),
                          numbers=sum(r['kind'] == '수치' for r in records),
                          notes=sum(r['kind'] == '정성' for r in records), refs=len(refs),
                          refs_main=sum(1 for x in refs if x.get('main') == 'Y'),
                          refs_filled=sum(1 for x in refs if x.get('filled')),
                          chars=len(chars), rels=len(rels), events=len(evts)))
    with open(os.path.join(OUT, 'research-db.json'), 'w', encoding='utf-8') as f:
        f.write('{"counts":' + json.dumps(db['counts'], ensure_ascii=False) + ',\n"research":[\n')
        f.write(',\n'.join(json.dumps(x, ensure_ascii=False) for x in research))
        f.write('],\n"refs":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in refs))
        f.write('],\n"chars":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in chars))
        f.write('],\n"rels":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in rels))
        f.write('],\n"events":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in evts))
        f.write('],\n"findings":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in findings))
        f.write('],\n"records":[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False) for x in records) + ']}\n')
    # 한 DB: 레퍼런스 · 조사 · 발견 · 빈칸 · 관측값을 같은 표의 행으로
    def cv(c):
        v = c.get('v') if isinstance(c, dict) else ''
        return ' · '.join(map(str, v)) if isinstance(v, list) else str(v or '')
    with open(os.path.join(OUT, 'research-db.csv'), 'w', newline='', encoding='utf-8') as f:
        w = csv.writer(f, lineterminator='\n')
        w.writerow(['row_type', 'id', 'name', 'value', 'ref', 'res', 'market', 'grade', 'kind', 'status', 'source'])
        for x in refs:
            w.writerow(['레퍼런스', x['ref'], x['name'], cv(x.get('summary')), x['ref'], '', ';'.join(x['markets']),
                        '', x['type'], '칸 채움' if x.get('filled') else ('주요' if x.get('main') == 'Y' else '기본'), ''])
        for c in chars:
            w.writerow(['인물', c.get('chr', ''), c.get('name', ''), cv(c.get('archetype')) + (' / ' + cv(c.get('narrative_function')) if c.get('narrative_function') else ''),
                        c.get('work', ''), 'RES-059', '', '', c.get('reality', ''), cv(c.get('final_result')), c.get('work_name', '')])
        for d in research:
            w.writerow(['조사', d['res'], d['topic'], d['summary'], '', d['res'], '', d.get('best_grade', ''), '',
                        d['status'], d['doc']])
        for fd in findings:
            w.writerow(['발견', fd['fnd'], fd['text'][:60], fd['text'], '', fd['res'], '', fd['grade'], fd.get('skeleton', ''),
                        fd['verified'], fd.get('url', '')])
        for x in refs:
            g = (x.get('gaps') or {}).get('v') if isinstance(x.get('gaps'), dict) else None
            for i, t in enumerate(g if isinstance(g, list) else ([g] if g else [])):
                if t and t not in ('모름', '없음', '해당 없음'):
                    w.writerow(['빈칸', f"{x['ref']}#{i + 1}", x['name'], t, x['ref'], '', ';'.join(x['markets']), 'U', '', '', ''])
        for d in research:
            if not d['records'] and d['doc']:
                w.writerow(['빈칸', f"{d['res']}#관측값", d['topic'], '관측값을 아직 행으로 안 옮김', '', d['res'], '', 'U', '', d['status'], d['doc']])
        for r in records:
            w.writerow(['관측값', r['id'], r['entity'], (r['metric'] + ': ' if r['metric'] else '') + r['value'] + (' ' + r['unit'] if r['unit'] else ''),
                        r['ref'], r['res'], r['market'], r['grade'], r['kind'], r['limits'], r['url']])

    mk = collections.Counter(r['market'] for r in records)
    gr = collections.Counter(r['grade'] or '없음' for r in records)
    L = ['# 시장조사 DB 상태 (생성 파일, 직접 고치지 않음)', '',
         '`python3 research-db/build.py`가 만듦. 찾기: `python3 research-db/find.py 낱말`. 웹페이지: `research-db/index.html`.', '',
         f"- 인물 {len(chars)}명 · 관계 {len(rels)} · 사건 {len(evts)} (RES-059)",
         f"- 조사 {len(research)}개 · 관측값 {len(records)}줄(수치 {db['counts']['numbers']} · 정성 {db['counts']['notes']}) · 발견(FND) {len(findings)}장",
         '- 시장: ' + ' · '.join(f'{k} {v}' for k, v in mk.most_common()),
         '- 등급: ' + ' · '.join(f'{k} {v}' for k, v in sorted(gr.items())), '',
         '## 조사별', '', '[원문 대조 범위](../02-reference/source-review.md) · [관측 ID별 기록](../02-reference/observation-audit.csv)', '', '| RES | 주제 | 중요도 | 상태 | 관측값 | FND |', '|---|---|---|---|---|---|']
    for d in research:
        L.append(f"| {d['res']} | {d['topic']} | {d['importance'] or '—'} | {status_text(d['status'])} | {d['records']} | {d['findings']} |")
    L += ['', '## 관측값 CSV가 없는 조사 (문서에만 있음)', '', (', '.join(no_data) or '없음'), '',
          f'## 검사: 오류 {len(err)} · 경고 {len(warn)}', '']
    L += [f'- 오류: {e}' for e in err]
    wk = collections.Counter(w.split(': ', 1)[1].split(' ')[0] if ': ' in w else w for w in warn)
    L += [f'- 경고 묶음: {k} {v}건' for k, v in wk.most_common(10)]
    open(os.path.join(OUT, 'STATUS.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print(f"인물 {len(chars)} · 관계 {len(rels)} · 사건 {len(evts)} · 조사 {len(research)} · 관측값 {len(records)} (수치 {db['counts']['numbers']} · 정성 {db['counts']['notes']}) · FND {len(findings)} · 오류 {len(err)} · 경고 {len(warn)}")
    for e in err[:20]:
        print('오류', e)
    return 1 if err else 0


if __name__ == '__main__':
    sys.exit(main())
