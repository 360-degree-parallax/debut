"""Check relative inline links and the source index from the repository root."""
import csv
import json
import os
import re
import subprocess
from pathlib import Path
from urllib.parse import unquote

root = Path(__file__).resolve().parent
os.chdir(root)
tracked = subprocess.check_output(["git", "ls-files", "-z"]).decode().split("\0")
paths = {Path(p) for p in tracked if p}
targets = paths | {parent for p in paths for parent in p.parents}
docs = sorted(p for p in paths if p.suffix.lower() == ".md")
errors = []
links = 0
index = Path("02-reference/README.md")
inline = re.compile(r"\]\(([^\s()]+)\)")


def resolve(page, url):
    path = unquote(re.split("[?#]", url)[0])
    return Path(os.path.normpath(page.parent / path)) if path else page


for page in docs:
    text = page.read_text(encoding="utf-8")
    body = re.sub(r"```.*?```|`[^`\n]+`", lambda m: "\n" * m[0].count("\n"), text, flags=re.S)
    for number, line in enumerate(body.splitlines(), 1):
        for url in inline.findall(line):
            if url.startswith(("/", "#")) or re.match(r"^[a-zA-Z][\w+.-]*:", url):
                continue
            links += 1
            if resolve(page, url) not in targets:
                errors.append(f"{page}:{number} 대상 없음 {url} — 현재 경로를 연결하거나 과거 경로를 코드로 표시하세요.")

entries = [line for line in index.read_text().splitlines() if line.startswith("- [")]
if not entries:
    errors.append(f"{index} 비교 자료 목록을 복구하세요.")
for line in entries:
    pair = inline.findall(line)
    if len(pair) < 2 or pair[0] == pair[1]:
        errors.append(f"{index} 자료 옆에 근거 링크를 추가하세요. {line}")
        continue
    page = resolve(index, pair[0])
    if page in paths:
        header = "\n".join(page.read_text().splitlines()[:2])
        sources = {resolve(page, url) for url in inline.findall(header)}
        if resolve(index, pair[1]) not in sources:
            errors.append(f"{page} 첫 두 줄의 근거를 {index}와 대조하세요.")

def read_table(path):
    with open(path, encoding="utf-8-sig", newline="") as source:
        return list(csv.DictReader(source))


def compare_ids(label, expected, actual):
    if len(actual) != len(set(actual)):
        errors.append(f"{label} 중복 ID를 확인하세요.")
    for key in sorted(set(expected) ^ set(actual))[:10]:
        errors.append(f"{label} 양쪽에서 {key}의 누락과 변경 이력을 확인하세요.")


database = read_table("research-db/research-db.csv")
for kind, path, column in [
    ("레퍼런스", "02-reference/reference-audit.csv", "REF"),
    ("관측값", "02-reference/observation-audit.csv", "관측 ID"),
]:
    table = read_table(path)
    compare_ids(path, [row["id"] for row in database if row["row_type"] == kind],
                [row[column] for row in table])
    for row in table:
        if row.get("채택한 설명") and not row["원문"].startswith("https://"):
            errors.append(f"{path} {row[column]}의 설명에 출처를 붙이거나 보류하세요.")


def check_followup():
    path = Path("02-reference/source-followup.md")
    refs = {r["REF"]: r for r in read_table("02-reference/reference-audit.csv")
            if r["추가 대조"] != "선행 47건"}
    observations = {r["id"]: r["ref"] for r in database if r["row_type"] == "관측값"}
    lines = [line.split(" | ") for line in path.read_text().splitlines()
             if line.startswith("| REF-")]
    compare_ids(path, refs, [line[0][2:] for line in lines])
    for line in lines:
        key = line[0][2:]
        if key not in refs:
            continue
        row = refs[key]
        status = row["재확인 범위"]
        if observations.get(row["첫 관측 ID"]) != key:
            errors.append(f"{key} 첫 관측 ID가 다른 대상입니다. DB에서 같은 REF의 행을 고르세요.")
        if status.startswith("보류 · "):
            if (row["채택한 설명"] or row["원문"] or len(line) != 5
                    or line[3] != status.removeprefix("보류 · ")
                    or line[4] != row["첫 관측 ID"] + " |"):
                errors.append(f"{key} 보류 사유와 ID를 맞추고 채택 문구를 비우세요.")
            continue
        url = row["원문"].replace("(", "%28").replace(")", "%29").replace(" ", "%20")
        claim = row["채택한 설명"].translate(str.maketrans("|[]*", "／［］＊"))
        if (not claim or not row["근거 위치"] or len(line) != 4
                or line[2] != f"[{status}]({url})" or line[3] != claim + " |"):
            errors.append(f"{key} 대조표와 Markdown의 설명, 출처, 근거 위치를 확인하세요.")


check_followup()


def check_current_sources():
    refs = {r["REF"]: r for r in read_table("02-reference/reference-audit.csv")
            if r["추가 대조"] == "최신 원문"}
    rows = read_table("01-market-research/data/source-current.csv")
    cards = [json.loads(line) for line in Path("research-db/refs/cards/current.jsonl").read_text().splitlines()]
    compare_ids("공개 원문", [r["첫 관측 ID"] for r in refs.values()], [r["record_id"] for r in rows])
    compare_ids("공개 원문 카드", refs, [c["ref"] for c in cards])
    sources = {r["record_id"]: r for r in rows}
    db = {r["id"]: r for r in database if r["row_type"] == "관측값"}
    for card in cards:
        key = card["ref"]
        ref = refs.get(key, {})
        rid = ref.get("첫 관측 ID")
        row = sources.get(rid, {})
        summary = card.get("summary", {})
        if not row or not (
            row["entity"] == card["name"] == ref["이름"]
            and row["metric"] == ref["근거 위치"]
            and row["source_url"] == ref["원문"] == db.get(rid, {}).get("source")
            and row["value"] == ref["채택한 설명"] == summary.get("v")
            and summary.get("ev") == [rid] and summary.get("g") == row["evidence_grade"]
        ):
            errors.append(f"{key}의 설명·URL·근거 ID를 원문 표와 카드에서 맞추고 DB를 다시 만드세요.")


check_current_sources()


def check_citations():
    refs = {r["REF"]: r for r in read_table("02-reference/reference-audit.csv")}
    for page in docs:
        if page.parts[0] not in ("00-bible", "01-market-research", "02-reference"):
            continue
        for number, line in enumerate(page.read_text().splitlines(), 1):
            for key in re.findall(r"REF-\d{4}\b", line):
                if key not in refs:
                    errors.append(f"{page}:{number} 삭제된 {key}의 인용을 지우거나 현재 근거로 바꾸세요.")
    for key, row in refs.items():
        if not row["채택한 설명"].strip() or not row["원문"].startswith("https://"):
            errors.append(f"{key} 원문 주소와 확인한 설명이 모두 있어야 인용할 수 있습니다.")


check_citations()


def check_progress():
    project = Path('PROJECT.md').read_text()
    items = [line.split('|') for line in project.splitlines() if re.match(r'\| \d\d ', line)]
    done = full = waiting = missing = 0
    for row in items:
        states = [cell.strip()[:1] for cell in row[2:5]]
        count = states.count('✓')
        done += count
        full += count == 3
        waiting += states.count('△')
        missing += states.count('?')
        if set(states) - {'✓', '△', '?'} or row[5].strip() != f'{count}/3':
            errors.append(f'PROJECT.md {row[1]}의 세 칸과 확인 수를 대조하세요.')
    total = len(items) * 3
    if not total or f'| **전체** | {done}/{total} | {done/total:.1%} | {waiting} | {missing} | {full}/{len(items)} |' not in project:
        errors.append('PROJECT.md 전체 행을 각 산출물의 확인·보류·미확인 수로 다시 계산하세요.')

    milestones = Path('MILESTONES.md').read_text()
    progress = re.findall(r'^\| \[(M\d+) .*?\| (\d+/\d+) \|', milestones, re.M)
    keys = re.findall(r'^- \[[ x]\] (M\d+)\.', milestones, re.M)
    if not progress or {key for key, _ in progress} != set(keys):
        errors.append('MILESTONES.md 진행판과 세부 항목의 마일스톤 번호를 맞추세요.')
    for key, count in progress:
        marks = re.findall(rf'^- \[([ x])\] {key}\.\d+ ', milestones, re.M)
        if count != f"{marks.count('x')}/{len(marks)}":
            errors.append(f'MILESTONES.md {key}의 체크와 진행판 통과 수가 다릅니다.')

    backlog = Path('BACKLOG.md').read_text()
    for priority in ['P0', 'P1', 'P2']:
        states = re.findall(rf'^\| {priority}-[^|]+\| ([^|]+)\|', backlog, re.M)
        closed = sum(s.startswith('종료') for s in states)
        if not states or f'{priority} {closed}/{len(states)}' not in backlog:
            errors.append(f'BACKLOG.md {priority} 종료 수를 확인하세요. 현재 {closed}/{len(states)}')


check_progress()


for folder, filename in [
    ("04-scenario/series-154", "series-154"),
    ("05-validation/conditional-276", "conditional-276"),
]:
    data = json.loads(Path(f"game/data/{filename}.json").read_text(encoding="utf-8"))
    episodes = data if isinstance(data, list) else data["episodes"] + data["posts"]
    titles = {row["id"]: row["title"] for row in episodes}
    ids = []
    for page in Path(folder).glob("*.md"):
        for key, title in re.findall(r"^## ([A-Z]\d+(?:-\d+)?) · (.+)$",
                                     page.read_text(encoding="utf-8"), re.M):
            ids.append(key)
            if key in titles and titles[key] != title:
                errors.append(f"{page} {key}의 제목을 실행 원고와 대조하세요.")
    compare_ids(folder, titles, ids)

print(f"Markdown {len(docs)}개 · 상대 링크 {links}개 · 비교 자료 {len(entries)}개")
if errors:
    raise SystemExit("\n".join(errors))
