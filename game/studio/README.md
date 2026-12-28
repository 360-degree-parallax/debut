# DEBUT STUDIO · 독립 제작 설정

게임 저장을 건드리지 않고 다음 빌드에 쓰일 값을 편집한다. #484의 인물 명부와 이벤트 맵에 별도 코드를 삽입하지 않는다. 페이지에 미공개 설정과 그림이 포함되므로 제작용으로만 사용한다. 명령은 Node 24에서 의존성을 설치한 game 폴더 기준이다.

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

수량은 최초 구현 시점의 원본 기준이다. 인물별 호칭·말투 및 서사, LINK·PULSE·NOVEL 원본, 신규 그림 업로드, 상품 가격, 곡 등록, 개별 이벤트 편집은 이 화면에서 지원하지 않는다. 기존 이벤트 자료는 기존 도구를 사용한다. 공용 원본에서 표시한 필드만 수정하며 다른 항목은 그대로 둔다.

## 개발 검증

```sh
node studio/test.mjs
npm run check
# Chromium과 Playwright 설치 환경에서 기준 원본으로 생성한 HTML 사용
CHROMIUM_PATH=/usr/bin/chromium node studio/browser-test.mjs /tmp/debut-edit/index.html /tmp/browser-edit.json /tmp/results/before.json /tmp/results/after.json
```

가로 6종에서 각 편집 분야의 가로 넘침을 검사한다. 브라우저 시험의 900ms 및 410000원은 확인 전용이다. 시험 파일을 본편에 반영하지 않는다.
