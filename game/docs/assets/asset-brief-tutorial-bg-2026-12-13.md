# 지시서 — 튜토리얼 배경 일러스트 (2026-12-13)

받는 사람: 그림 담당(Codex · 사용자 · 그림 도구). 목록 · 우선순위의 근거는 [asset-plan-tutorial-2026-12-13.md](asset-plan-tutorial-2026-12-13.md).

## 공통 규격
| 항목 | 값 |
|---|---|
| 비율 · 크기 | **9:16 세로, 1080×1920** (원본 1440×2560 권장) |
| 파일 | WebP, 한 장 400KB 안쪽 · 원본 PNG는 저장소 밖에 보관 |
| 넣는 곳 | `game/public/scene/portrait/<이름>.webp` · 밤은 `<이름>-night.webp` |
| 화풍 | 지금 인물 스탠딩과 같은 **애니 · 웹툰풍 셀 채색**. 사진 · 3D · 도트 아님. 선은 인물보다 가늘고 연하게, 디테일은 인물보다 적게(인물이 앞에 뜨도록) |
| 빛 · 색 | 낮: 형광등 + 창 빛, 살짝 바랜 회청색 · 베이지. 밤: 같은 구도, 창 밖 어둡고 실내 형광등 하나 · 주황 가로등 빛 |
| 사람 | **그리지 않음**(인물은 게임이 따로 올림). 글자 간판의 회사명 「일신기획」만 글자로 허용, 그 밖의 실존 상표 · 로고 · 가게 이름 금지 |
| 시점 | 눈높이(서 있는 사람 기준 약 160cm), 원근은 약하게 |

### 화면이 덮는 자리 (꼭 지킬 것)
```
┌───────────────┐ 0%
│  위 15%: 머리 줄 · 메뉴 │
│───────────────│ 15%
│ 장소를 알려 주는 것 │ ← 간판 · 거울 · 창 · 스피커 상자는 여기, 인물 양옆
│  (인물은 가운데 아래)  │
│───────────────│ 65~70%
│ 아래 30%: 글 상자가 덮음 │ ← 바닥 · 가구 이어지기만, 중요한 것 두지 않음
└───────────────┘ 100%
좌우 끝 5%: 폰에서 잘릴 수 있음
```
- 가운데 세로 띠(폭 40%)는 인물이 서는 자리 → 벽 · 바닥처럼 단순하게.
- 해설만 나오는 장면도 같은 그림을 쓰니 가운데가 휑하지 않게 바닥 · 가구는 이어서.

## 그릴 것 (우선순위 순)

### A1. 일신기획 사무실 — `ilshin-office`
- 장면: DAY 1~7 사무실 장면 37개(대표 · 선배 방문 · 사진 고르기 · 보고).
- 대본 근거: 「책상 두 개에 의자가 세 개. 한쪽 벽에는 거울이 붙어 있었고, 그 앞에 아직 포장도 뜯지 않은 스피커가 쌓여 있었다.」 상가 2층, 연습실 겸 사무실.
- 구도: 정면에서 약간 비스듬히. 왼쪽 위~가운데: 창(블라인드 반쯤), 오른쪽 벽: 전신 거울과 그 앞 스피커 박스 2~3개(포장 비닐 · 테이프). 책상 둘은 화면 양옆 아래쪽(글 상자 위로 윗면이 조금 보이게), 바퀴 의자 셋 중 하나는 남는 느낌.
- 소품: 서류철 · 프린터 · 종이컵 · 멀티탭, 벽에 A4 출력물 몇 장. 작고 낡았지만 지저분하지는 않게.
- 밤 버전: 필요(`ilshin-office-night`).

### A2. 상가 계단 · 철문 — `ilshin-stairs`
- 장면: DAY 1 첫 장면(도착), DAY 7 마지막(현관에서 간판을 다시 붙임).
- 대본 근거: 「1층은 부동산이고 3층은 입시미술학원」 · 「계단 옆 철문에 붙은 종이」 · 간판은 「어제 내가 뽑았어」 — A4.
- 구도: 계단참에서 철문을 봄. 철문 가운데 위쪽(화면 30~45% 높이)에 **A4 종이에 인쇄한 「일신기획」**, 테이프 네 귀퉁이. 아래층 · 위층으로 이어지는 계단 일부, 벽에 층 안내판(1F 부동산 · 3F 미술학원은 그림 표지로, 실존 상호 없이).
- 낮만. (DAY 7 마지막은 저녁 빛이면 더 좋음 → 선택: `ilshin-stairs-dusk`)

### B1. 연습실 — `practice-small`
- 장면: DAY 1 대관 전화 · 첫 인사, DAY 2 거울 장면, DAY 3 앞부분, DAY 7 대관 인계(11장면).
- 대본 근거: 대관 연습실. 거울 한 면, 「거울이 두 군데서 사람을 먹었다 — 이음새가 벌어진 데에 서면 눈 하나가 없어지고 오른쪽 끝에선 멀쩡한 사람이 홀쭉해졌다.」 끝나는 시간이 정해진 빌린 방.
- 구도: 거울 벽을 비스듬히. 거울은 **판 여러 장을 이어 붙였고 한 이음새가 눈에 띄게 벌어짐**(화면 위 25~55% 높이), 오른쪽 끝 판은 살짝 휨. 바닥 마루, 구석에 블루투스 스피커 · 물병 · 가방. 벽에 「이용 시간」 안내 종이(글자는 흐리게).
- 거울에 사람은 비치지 않게.
- 밤 버전: 필요(`practice-small-night`).

### B2. (선택) 연습실 거울 가까이 — `practice-mirror-close`
- 장면: DAY 2 아침(거울 이음새 앞에서 턱을 붙였다 뗐다), DAY 4 소개 연습.
- 거울 이음새가 화면 가운데 위에 크게. 없으면 B1을 씀.

### C1. 미팅 자리 — `meeting-cafe`
- 장면: DAY 6 행사 담당자 미팅(3장면).
- 동네 카페 구석 자리 또는 작은 회의실. 탁자 위 노트북 · 서류 봉투 · 커피 두 잔. 상호 · 로고 없음.

### C2. 연습실 유리문 — `practice-door`
- 장면: DAY 7 마지막 「연습실 유리문 너머에서 준희가 손을 흔들었다」.
- 복도에서 유리문을 봄. 문 너머는 연습실 불빛(인물은 게임이 올림). 저녁 빛.

## 확인 받을 것 (넘기기 전)
1. 1080×1920 · WebP · 400KB 안쪽인가
2. 아래 30% · 가운데 세로 띠에 중요한 것이 없는가 — 스탠딩(T20 준희 neutral)을 가운데 아래에 얹어 보고 간판 · 거울이 가려지지 않는지
3. 실존 상호 · 로고 · 사람 없음
4. 낮 · 밤 짝은 구도가 같은가(겹쳐 보면 일치)

## 넘긴 뒤 (Claude 몫)
- [`data/vn-art.json`](../../data/vn-art.json) `scenes`의 `tut/office` → `ilshin-office`, `tut/practice` → `practice-small`로 바꾸고, 밤 장면은 `-night`를 고르게 연결.
- DAY 1 첫 장면 · DAY 7 마지막에 `ilshin-stairs` 연결.
- PC 넓은 화면은 같은 그림 가운데 + 양옆 흐린 확장으로 처리.
- PR 설명에 「맡은 범위: 튜토리얼 배경」 + 파일 목록을 적어 주면 바로 받음.

## 그림 도구용 예시 문구 (참고, 영어)
- 공통 앞: `anime background illustration, korean webtoon style, clean cel shading, soft light, no people, vertical 9:16, eye-level, low detail at bottom third, empty center for character`
- A1: `small shabby talent agency office on second floor of an old commercial building, two desks, three office chairs, full-length mirror on wall with unopened speaker boxes wrapped in plastic in front, half-open blinds, printed A4 papers taped on wall, fluorescent light`
- A2: `stairwell landing of an old korean commercial building, grey steel door with an A4 paper sign taped on it reading "일신기획", floor directory plaque, worn stairs going up and down, daylight`
- B1: `small rented dance practice room, wall of joined mirror panels with one visibly gapped seam, wooden floor, bluetooth speaker and water bottles in corner, usage-hours notice paper on wall`
- 밤: 같은 문구 뒤에 `, night, dark window, single fluorescent light, warm streetlight glow`
