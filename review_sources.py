"""Build an offline review queue. No observation is marked verified by this script."""
import argparse
import csv
import json
import re
import subprocess
from collections import defaultdict
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def read(file):
    with (ROOT / file).open(encoding='utf-8-sig', newline='') as stream:
        return list(csv.DictReader(stream))


def policy(kind, row):
    text = row['이름'] + ' ' + row['채택한 설명']
    if kind == '법·제도' or re.search('약관|개인정보|심의|등급분류|운영 정책', text):
        return '출시 전·변경 시', None
    if re.search('API|토큰 가격|요금제|모델 성능', text):
        return '가격·모델', 30
    if row['재확인 범위'] == '작품 소개' or kind in ('웹소설', '웹툰', '드라마·영상', '숏드라마'):
        return '판본 변경 시', None
    if re.search('매출|평점|순위|다운로드|방문자|구독자', text):
        return '시장 수치', 60
    if 'kci.go.kr' in row['원문'] or re.search('논문|학술', text):
        return '정정·철회·후속 연구 시', None
    if kind == '통계·보고서':
        return '보고서', 180
    return '기능·사례', 90


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--as-of', type=date.fromisoformat, default=date.today())
    args = parser.parse_args()
    db = json.loads((ROOT / 'research-db/research-db.json').read_text())
    kinds = {r['ref']: r['type'] for r in db['refs']}
    refs = read('02-reference/reference-audit.csv')
    verified = {r['record_id']: r for r in read('01-market-research/data/source-current.csv')}
    used = defaultdict(set)
    by_url = defaultdict(set)
    for r in refs:
        for url in re.findall(r'https://[^\s|]+', r['원문']):
            by_url[url].add(r['REF'])
    for filename in subprocess.check_output(['git', 'ls-files', '-z', '*.md'], cwd=ROOT).decode().split('\0'):
        if not filename or filename.startswith(('02-reference/source-', '04-scenario/bloom-archive/', 'archive/')):
            continue
        text = (ROOT / filename).read_text()
        for key in re.findall(r'\bREF-\d{4}\b', text):
            used[key].add(filename)
        for url in re.findall(r'https://[^\s)<>\]]+', text):
            for key in by_url.get(url, ()):
                used[key].add(filename)
    with args.output.open('x', encoding='utf-8-sig', newline='') as f:
        writer = csv.writer(f)
        writer.writerow(['REF','대상','자료 유형','검토 기준','원문 확인일','다음 검토일','검토 상태','원문','확인 범위','등급','해석 한계','직접 참조 문서(URL 또는 REF)'])
        for r in refs:
            key = r['REF']
            rule, days = policy(kinds[key], r)
            src = verified.get(r['첫 관측 ID'], {})
            stamp = src.get('observed_at', '')
            due = date.fromisoformat(stamp) + timedelta(days=days) if days and stamp else None
            state = '날짜 확인 필요' if not stamp else ('조건부' if not due else '재검토' if due <= args.as_of else '기한 전')
            writer.writerow([key,r['이름'],kinds[key],rule,stamp,due or '',state,r['원문'],r['채택한 설명'],
                             src.get('evidence_grade',''),src.get('limitations',r['재확인 범위']),' | '.join(sorted(used[key]))])
    print(f'{len(refs)}건 · 원문 확인일 기록 {len(verified)}건 · {args.output}')


if __name__ == '__main__':
    main()
