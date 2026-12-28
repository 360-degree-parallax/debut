# DEBUT 콘텐츠 실측

2026-12-28 · Claude · `card-art-12` · ([DEC-438](06-decisions/decision-log.md)) · 월~금 카드 그림 92 → 94장, 연습 그림 345 → 351장, 고른 그림 모음 892 → 900장. 새 원고 없음.
2026-12-28 · Claude · `card-art-11` · ([DEC-437](06-decisions/decision-log.md)) · 연습 그림 268 → 345장(1장은 바꿈), 고른 그림 모음 815 → 892장. 새 원고 없음.
2026-12-28 · Claude · `card-art-10` · ([DEC-436](06-decisions/decision-log.md)) · 월~금 카드 그림 81 → 92장, 연습 그림 256 → 268장(2장은 바꿈), 고른 그림 모음 792 → 815장. 새 원고 없음.
2026-12-27 · Claude · `practice-pick` · ([DEC-435](06-decisions/decision-log.md)) · 연습 그림 256장 그대로, 이 가운데 74장을 고쳐 바꿈. 고른 그림 모음 837 → 792장. 새 원고 없음.
2026-12-27 · Claude · `practice-one` · ([DEC-434](06-decisions/decision-log.md)) · 연습 그림 267 → 256장(시작 30장 빠짐, 실패 19장 더함), 고른 그림 모음 801 → 837장. 새 원고 없음.
2026-12-27 · Claude · `card-art-9` · ([DEC-432](06-decisions/decision-log.md)) · 월~금 카드 그림 70 → 81장, 연습 그림 237 → 267장. 새 원고 없음.
2026-12-27 · Claude · `mute-tone` · ([DEC-431](06-decisions/decision-log.md)) · 옛 집 옷 상반신 47장과 옛 도트 얼굴 40장을 지움. 나머지 그림은 수가 그대로이고 색만 바뀜. 새 원고 없음.

[장면 154편](game/data/series-154.json)과 [공개 글 80건](game/data/series-80.json)이 기존 234건이다. [조건부 276건](game/data/conditional-276.json)을 포함한 검수 목록은 510건이다. 한 회차에 모두 열리지는 않는다.

[이전 콘텐츠 집계 기록](archive/WORK-HISTORY.md#content)

2026-12-21 · main bda73e8e · [제작판](PROJECT.md) · [검수](QA.md) · [후속 작업](BACKLOG.md)

game/data 직속 JSON 122개 중 아래 원고 묶음을 집계했다. 한 플레이에서 만나는 양과 최종 승인량은 별도로 잰다. 분기와 중복 때문에 채널 합계를 전체 에피소드 수로 사용하지 않는다.

| 원본 | 실측 단위 | 다음 확인 |
|---|---|---|
| tutorial-scenes | 장면 65개, lines 1,008행, choice 키가 있는 장면 17개 | DAY별 진행 조건과 분기 복귀 |
| incidents | 사건 50개, 응답 161개, blocking 11개 | 기한 만료와 기본 응답의 결과 |
| link-events | 이벤트 28개, beats 97개 | 수신·읽음·답장 및 저장 복귀 |
| chat / pulse-stories | 템플릿 76개, 팬 스레드 5개 | 반복 노출과 인용 중복 |
| bond-scenes | 기본 장면 15개 중 데이터상 확정 2·초안 13, 선택지 29개 | 편성표 승인 상태와 대조. drink·chains 별도 |
| vn-art | 장면 키 35개 | 배경 재사용과 실제 로딩 대조 |

| 지표 | 승재 | 태건 | 도하 | 준희 |
|---|---:|---:|---:|---:|
| 기본 관계 장면 | 4 | 4 | 4 | 3 |
| LINK 참여 이벤트, 공동 출연 중복 포함 | 10 | 12 | 10 | 13 |
| LINK beats.lines 첫 값이 화자 ID인 행 | 54 | 57 | 51 | 107 |

준희의 LINK 발화 행은 도하의 약 2.1배다. 실제 노출 차이는 조건에 따라 달라진다. C2에서 단체방과 개인방, 선택 가능 여부를 나눠 비교한 뒤 추가 집필을 판단한다.

## 파일과 연결

2026-12-23 · 감정 보이스 107개 추가(표승재 23 · 진태건 22 · 남도하 23 · 안준희 23 · 대표 16, 청취 검수 전). 원고 수량은 그대로.

2026-12-22 · codex/link-contacts-1222 병합 기준. LINK 연락처용 인장 20개 추가. 기존 프로필 사진 및 대화 원고 수량 유지.

game/public에는 WebP 757개, PNG 9개, SVG 26개, WOFF 1개, OGG·MP3 각 166개가 있다(2026-12-24 DEC-245 · 250 ~ 252, 배경음 21 · 장면용 편곡 16 · 징글 14 · 관객 7 · 효과음 묶음 1 · DEC-258 감정 보이스 107). 오디오 포맷 두 벌은 [음원 목록](game/public/audio/README.md)과 대조한다. 출시 고지 검토는 #290에서 관리한다.

- WebP 인물 169, 활동 카드 152, PULSE 134, 스토리 112, LINK 112(캐스팅 38·프로필 36·연락처 20·라이브 7·개인 4·기타 7), 배경 26, 관계 25, first-takes 8, 주말 12, 작업실 7.
- 관계 원고 전체의 고유 cut 24개 모두 파일 존재. 원화 25개 중 직접 참조 24개(96%). B15.webp는 이미 있어 재제작 요청을 보류한다. B15 선택·결과 승인 뒤 연결한다. B09는 원화 적합성과 해금 동작을 따로 확인한다.

## 노출 검수

M1~M5에서 준비기와 데뷔 후 1~24개월을 분리한다. 월별로 저장 ID, 주차, 선택 경로, 멤버, 채널, 원고 ID, 최초·반복, 직전 노출일, 결과 반영을 기록한다. 미관측 월은 공란으로 두고 관측한 월에 한해 0건을 표시한다. 같은 저장에서 다른 선택으로 한 번 더 진행해 같은 대사가 연속되거나 한 멤버의 신규 반응이 없는 달을 C2에 등록한다. 전체 월별 실측은 대기 중이다.

## 다시 세기

저장소 루트에서 python3로 실행한다. 버전과 결과가 바뀌면 위 표와 관련 QA를 같이 갱신한다.

```python
from pathlib import Path
from collections import Counter
import json
def get(f,k):return json.loads(Path('game/data/'+f+'.json').read_text())[k]
b=get('bond-scenes','scenes')
l=get('link-events','events')
t=get('tutorial-scenes','scenes')
i=get('incidents','incidents')
p=Path('game/public')
print('관계',len(b),Counter(x['member'] for x in b),Counter(x['status'] for x in b),sum(len(x.get('choices',[])) for x in b))
print('컷',Counter(str(x.get('cut')) for x in b))
print('LINK',len(l),Counter(m for x in l for m in x['members']),sum(len(x['beats']) for x in l), Counter(y[0] for x in l for z in x['beats'] for y in z.get('lines',[]) if y[0] in ('T01','T02','T03','T20')))
print('튜토리얼',len(t),sum(len(x['lines']) for x in t),sum('choice'in x for x in t))
print('사건',len(i),sum(len(x['options']) for x in i),sum(x['blocking'] for x in i))
print(Counter(x.suffix for x in p.rglob('*') if x.is_file()))
print(Counter(x.parts[2]+'/'+x.parts[3] if x.parts[2]=='art' else x.parts[2] for x in p.rglob('*.webp')))
print('JSON',len(list(Path('game/data').glob('*.json'))))
import re
cuts=set(re.findall(r'"cut"\s*:\s*"([^"]+)"',Path('game/data/bond-scenes.json').read_text()))
files={x.stem for x in (p/'art/bond').glob('*.webp')}
print(len(cuts&files),files-cuts,cuts-files)
for f,k in [('pulse-stories','threads'),('chat','templates'),('vn-art','scenes')]:print(f,k,len(get(f,k)))
```

## 첫 팀 24개월 실측

2026-12-21 · main 101c0681 · 브라우저에서 첫 주를 마친 승재·태건·도하·준희의 월요일 저장 두 개를 사용했다. [장기 시뮬레이터](game/tests/year-sim.ts)의 무작위 선발 대신 W1A(약속 수락·정책 시드 100), W1B(거절·107)에서 진행했다. 두 판은 선택 정책도 달라 약속만의 효과를 추정할 수 없다. 각 판을 연속 진행과 데뷔 후 336일에 한 번 복원한 진행으로 반복했다. 28일 × 24개월을 채우면 멈췄다.

| 전략·저장 | 데뷔일→공연 접근일 | 음수 잔고 일수 | 마지막 잔고(원) | 월별 신규 사건 ID 최소~최대 |
|---|---|---:|---:|---:|
| 연습 W1A | 167→839 | 27 | 79,594,006 | 11~35 |
| 연습 W1B | 167→839 | 31 | 79,977,332 | 16~34 |
| 혼합 W1A | 83→755 | 0 | 155,405,822 | 14~25 |
| 혼합 W1B | 83→755 | 2 | 239,592,680 | 12~22 |
| 현장 W1A | 83→755 | 0 | 300,454,720 | 15~23 |
| 현장 W1B | 83→755 | 0 | 213,021,918 | 15~27 |

6쌍 모두 최종 멤버·관계·앨범 진열장과 시뮬레이션 결과가 같았고 공연 접근 조건이 열렸다. 확정 공연장 기록은 없었다. 144개 관측 월에서 사건 ID가 없던 달은 없었다. 사건 ID는 발생 건수여서 같은 원고의 반복도 포함한다. 멤버별 실제 읽은 원고와 엔딩별 연출은 추가 확인한다.

연습 위주 두 판 모두 데뷔가 84일 늦었고 데뷔 후 음수 잔고가 27~31일이었다. 기획은 첫 정산 전후 수입·고정비와 회복 수단을 먼저 확인한다. 무작위 선발 비교군 9쌍에서는 연습·현장 기말 중앙값이 각각 131,056,639원·454,077,775원이었다. 첫 팀 결과와 합산하지 않는다.

## 같은 첫 팀 저장으로 다시 비교한 결과

[12월 21일 #296 검증](05-validation/play-1221.md)에서 월요일 W1A로 고정하고 정책 시드 8개씩을 대조했다. 연습 위주 첫 평가 8판 모두 인기가 기준 미달이었다. 앨범 두 장의 센터·원고·반응과 태건의 4일 간격 동일 문장 반복을 기록했다. 첫 LINK 읽기 방식만 바뀌어 원고·파일 수량은 유지한다.


## 첫 팀 서술 표기

2026-12-21 · [#298](https://github.com/360-degree-parallax/debut/pull/298) [서술 실측](05-validation/narration-1221.md). 게임 데이터 116개를 점검했다. 원본 25개 파일의 지문 712개를 교정하고 관계 장면은 출력 시 변환한다. 장면 수, 화자, 원화 해금과 승인 상태는 유지한다.

## 12월 21일 후속 실측

[5건 검증](05-validation/finale-1221.md)에서 약속 20건의 이행·취소 후속 대사 40경로와 공연 12조합을 확인했다. 같은 원고를 여러 화면에서 재생한 횟수는 콘텐츠 수량에 더하지 않는다. 태건의 반복 게시물 Q08은 별도 추적한다.

## 2026-12-21 · [출시 전 점검 #306](05-validation/local-release-1221.md)

인물 6명 기준과 LINK 173개 정의 중 교정 48개를 반영했다. 음원 고지와 빌드 대조를 마쳤다. 제작판은 87/99, 전체 완료 27/33을 유지한다.

## #305 첫 팀 원고 추가

95cb455c의 직속 JSON 116개에 series-80과 series-154를 더해 118개다. 공개 글 80건과 대본 154편에 고유 ID를 부여했다. 댓글·분기 후속은 모수에서 제외한다. [234건 검수표](05-validation/series-234.md) 참조.

## #305 재편성 후 실측

[재편성 실측](05-validation/series-234.md) · 기존 모수 234건 유지. 앨범 경로 24판의 첫 3개월 평균 114.75→28.79건, 마지막 6개월 2.42→48.58건. [276건 시안](07-ideation/series-276-preview.md)은 편성 수량에서 제외한다.

- 2026-12-21 · #313 [DAY 5](05-validation/friday-main.md) 사무실 뒤 현수막 8줄과 보관 4줄, 공개 후 태건 LINK 연결 복구. 원문 수량 변화 없음.

## 2026-12-21 · #315 [주차별 프롤로그](05-validation/weekly-prologue.md)

기존 대본에 주차별 편성과 7주차 회상 17줄, LINK 독백을 추가했다. 사건 색인 980건·42개 그룹·참조 319개. 기본 대본과 주차별 교정문을 장면 두 개로 합산하지 않는다.

## #308 조건부 원고 276건

[집필·실측표와 통독본](05-validation/conditional-276.md) · game/data 직속 JSON 122개. 신규 conditional-276.json의 글 80건과 대본 196편을 더해 총 510건이다. 댓글 80개와 선택 후속 44개는 별도 편수로 합산하지 않았다. 24판에서 신규 252종 관측.
