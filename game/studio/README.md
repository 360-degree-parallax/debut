# DEBUT STUDIO · 이벤트 맵 제작 설정

이벤트 맵 상단의 **제작 설정**에서 작업 현황을 열고 값을 바꾼다. 변경 검토에서 파일을 내려받은 뒤 아래 절차로 게임 원본에 적용한다. Esc로 닫아도 같은 화면에서는 입력이 유지된다. 새로고침 전에는 초안을 저장한다. 인물 명부와 이벤트 편집 내역은 각각 해당 화면에서 따로 저장한다.

- 기본 빌드는 `node tools/event-tool/build.mjs`로 만든다. 미승인 등록 목록은 넣지 않는다. 그림은 배포된 게임 경로를 사용한다.
- 내부 검수용은 `node tools/event-tool/build.mjs --studio --out /tmp/map/events.html`로 만든다. 그림 미리보기와 등록 초안을 포함하므로 공개 배포하지 않는다. 독립 편집기도 내부용이다.
- #486이 들어오면 채널 연결에서 데이터베이스의 인물 명부로 이동한다. #487의 경제 원본이 있으면 수익과 투자, 평일 업무가 나타난다. 금액은 만 원 단위다. 간격 및 주간 한도를 바꾸면 게임의 고정 안내 문구도 검토한다. 시설과 홍보 계약은 기획 단계다.

## 후속 PR에서 숫자 설정 추가하기

`studio/extensions/economy.mjs`처럼 기능별 파일 하나에 `register({config, number})`를 내보낸다. `config('이름')`이 null이면 등록하지 않는다. number에 파일명, 경로 배열, 그룹, 표시명, 하한과 상한을 준다. 소수는 integer를 false로, 순서가 바뀔 수 있는 행은 identity를 고유 이름으로 지정한다. conditions에는 비교할 필드 ID와 gt, gte 또는 lte를 넣는다. 같은 원본 경로를 중복 등록하면 빌드가 중단된다. 원본이 없는 버전에 가져온 변경은 적용 단계에서 거부된다.

`node studio/test.mjs`와 `node studio/map-browser-test.mjs /tmp/map/events.html /tmp/edit.json`으로 확인한다. 포함된 기능에 따라 --people, --economy를 붙인다. 브라우저 경로는 CHROMIUM_PATH로 지정한다.

Node 24에서 의존성을 설치한 game 폴더 기준이다.

## 작업 순서

1. 별도 작업 브랜치에서 아래 명령으로 화면을 생성한다. 정적 파일을 직접 열거나 로컬 서버의 주소로 접속한다. 브라우저에서 직접 열기를 막거나 저장소를 제한하면 로컬 서버를 사용한다.

```sh
mkdir -p /tmp/debut-edit
node studio/cli.mjs build /tmp/debut-edit/index.html
python3 -m http.server 4179 --bind 127.0.0.1 --directory /tmp/debut-edit
```

2. http://127.0.0.1:4179 에서 항목을 수정한다. 초안은 같은 브라우저와 주소, 기준 커밋에 저장된다. ‘변경 검토’에서 이전 값을 확인하고 ‘반영 파일 만들기’를 누른다. 다운로드한 파일을 아래 예시에서는 /tmp/edit.json으로 부른다. 출력 파일과 결과 폴더는 매번 새 이름을 쓴다.
3. 검토 후 필요하면 자동 플레이 비교를 돌린다. 기준판은 현재 작업 경로의 게임 파일이다. 파일을 수정하지 않는 동안 실행한다. 반영 전 실행해야 차이를 비교할 수 있다.

```sh
node studio/cli.mjs check /tmp/edit.json
node studio/run.mjs /tmp/edit.json /tmp/results train,care 2
```

4. ‘자동 플레이 비교’에 결과 폴더의 before.json과 after.json을 순서대로 넣는다. settings.json은 기준 커밋, 전략, 시드 수와 변경 내역이다. 실행기는 임시 복사본에서 기존 1년 시험을 호출한다. 지정한 전략별로 시드 100부터 7씩 늘린다. 양쪽 모두 오류 없이 끝난 같은 전략·시드만 집계한다. 외부에서 가져온 결과의 조건은 직접 대조한다.
5. 원본에 반영하려면 아래 명령을 실행한다. 먼저 원본과 변경 전 값을 대조한다. 재검증과 출시 모드 빌드에 실패하면 이번 쓰기를 돌려놓는다. 적용 중 프로세스 강제 종료나 외부 동시 편집이 있었다면 git diff로 먼저 확인한다. Git 커밋·푸시·배포는 자동으로 이뤄지지 않는다.

```sh
node studio/cli.mjs apply /tmp/edit.json /tmp/undo.json
git diff -- data config
node studio/cli.mjs build /tmp/debut-edit/updated.html
```

6. updated.html을 새 브라우저 환경에서 열어 확인한다. 되돌릴 때에는 성공한 적용의 복구 파일을 사용한다. 원래부터 목표와 일치한 항목은 복구 묶음에서 제외한다.

```sh
node studio/cli.mjs apply /tmp/undo.json /tmp/redo.json
```

## 지원 범위

| 분야 | 항목 | 범위 |
|---|---:|---|
| 배경음 | 2 | 전환 시간, 기본 음량 |
| 게임 규칙 | 7 | 일정 취소 의욕 차감, 원안 이행 성장 배율, 체급별 월 활동비 |
| 인물 관계 | 23 | 관계 판정과 소울메이트 조건, 관계도 선 및 변화 표시 |
| 두 사람 그림 | 18 | 첫 팀 6쌍의 기존 그림 연결과 높이·위치. 그림 속 인물과 좌우 순서는 직접 확인 |
| 곡명 | 36 | 콘셉트별 제목 |
| 의상 | 12 | 옷장 이름 |
| 화면 문구 | 18 | 수첩 관계 및 옷장 문구 |

### 추가 편집과 등록

| 분야 | 항목 | 범위 |
|---|---:|---|
| 공연 운영 | 4 | 녹음·준비 시간, 앙코르, 인사 효과 |
| 성장과 평가 | 8 | 그룹 성장 점수, 유형 유지·교체·평가 기준 |
| 호칭과 말투 | 57 | 두 사람 12방향의 직접·단체 호칭, 매니저 호칭과 비중, 연장자 말높이 |

기본 설정 185항목에 더해 등록 곡과 상품은 별도 목록으로 관리한다. ‘작업 현황’에서 분야를 연다. 독립 편집기의 ‘채널 연결’은 이벤트 맵 및 #484 인계 PR로 이동한다. #484의 원본, 편집기, 저장 형식은 여기서 수정하지 않는다.

- **관계도**에서 두 사람을 고른다. 한 방향만 바꾸면 반대 방향은 유지된다. 직접·단체 호칭은 `config/studio-addresses.json`에서 대화 지시문을 만들 때 사용한다. 빈칸은 기존 나이 규칙을 따른다. 이미 작성된 대사와 과거 저장은 바뀌지 않는다. 실시간 대화 모델은 연결하지 않는다.
- **호칭과 말투**에서 매니저 호칭의 비중 합계를 멤버별로 100%에 맞춘다. 호칭 허용 조건을 유지한다. `rules/linkVoice` 변경 시 확정된 원문과 말높이 회귀 시험도 실행한다. 이미 확정한 호칭을 임의로 바꾸거나 연장자에게 반말을 적용하면 검사가 반영을 거부하고 이번 묶음을 되돌릴 수 있다.
- **이미지**에서 두 사람 그림, 데모와 상품의 사용처를 본다. 해당 편집 화면에서 PNG·JPEG·WebP 파일을 선택한다. 최대 입력 12MB, 한 변 4096px, 변환 후 약 4MB다. 브라우저가 WebP로 다시 인코딩한다. 새 이미지 적용에는 Python 3와 Pillow가 필요하다. 서버를 쓴다면 localhost 등 보안 컨텍스트에서 연다.
- 파일은 내용별 이름으로 public/activity-cards에 추가한다. 등록이나 교체를 취소하면 연결은 원상복구되지만 이미 반영한 파일을 자동 삭제하지 않는다. 다른 참조가 없는지 확인 후 정리한다. 브라우저 저장 한도를 넘기면 초안 보존이 되지 않으므로 즉시 파일로 내보낸다.
- **곡 등록**에서 고유 ID, 기준 데모, 곡명, 소개와 두 장의 그림을 등록한다. 선택한 데모의 판정과 기존 대사를 물려받는다. 신규 음원이나 고유한 대사는 생성하지 않는다. 공개 후 새 제작의 후보 풀에 포함되며 기존 후보가 저장된 회차는 유지된다.
- **상품 등록**에서 고유 ID, 착용 멤버, 세트, 상품명, 가격과 그림을 등록한다. 상품은 승인과 그림 대조가 끝난 뒤 해당 멤버의 의상 목록에서 미보유 미리보기로 확인한다. 구매·지급을 자동 실행하지 않는다. 보유 의상은 기존 착용·정산 규칙을 사용한다.

### 등록과 공개 구분

등록 및 복제 후 ‘등록 저장’ → ‘변경 검토’ → ‘반영 파일 만들기’ → 앞의 check·apply 절차를 거친다. 등록과 수정은 `studio/library.json`에 보관한다. 게임은 `config/studio-live.json`에 공개한 기록만 추가로 읽는다. 공개한 상품의 착용 멤버와 등록 유형은 바꾸지 않는다. 기본 곡 및 상품과 같은 ID를 쓸 수 없다.

검토를 마친 담당자만 아래 명령에서 예시 ID를 실제 ID로 바꿔 실행한다. 상품은 실제 그림 대조를 마친 경우에만 승인한다. 게임 공개 파일을 갱신하는 단계이며 GitHub 배포는 별개다.

```sh
node studio/cli.mjs approve studio-example-song --approved-song
node studio/cli.mjs approve studio-example-outfit --approved-art-matched
npm run check
git diff -- config data studio/library.json
git status --short -- public/activity-cards
```

공개 검사 실패 시 그 직전의 공개본으로 복구한다. 성공 후 수정이 필요하면 해당 ID의 등록 정보를 다시 검토하고 재승인한다. 이미 공개된 항목의 삭제는 차단한다. 등록 시 생성된 복구 파일로 공개본을 삭제할 수 없다. 신규 그림은 Git 추적 여부도 확인한다.

## 개발 검증

```sh
node studio/test.mjs
npm run check
# Chromium과 Playwright 설치 환경에서 기준 원본으로 생성한 HTML 사용
CHROMIUM_PATH=/usr/bin/chromium node studio/browser-test.mjs /tmp/debut-edit/index.html /tmp/browser-edit.json /tmp/results/before.json /tmp/results/after.json /tmp/browser-register.json
```

가로 6종에서 각 편집 분야의 가로 넘침을 검사한다. 브라우저 시험의 900ms 및 410000원은 확인 전용이다. 시험 파일을 본편에 반영하지 않는다.
