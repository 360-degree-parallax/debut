> **레퍼런스 전용** · 현행 기준은 [04-ux-bx](../../../00-bible/04-ux-bx.md)에서 관리한다. [자료별 사용 범위](../../../02-reference/README.md#04-ux-bx)를 확인한다. 아래 원문의 과거 지시·수치·검토안은 현행 규칙에 우선하지 않는다.

# DEBUT! UI 컴포넌트

[UX/BX §04 어두운 톤](../../../00-bible/04-ux-bx.md#fanlight)의 공통 규격을 Preact에서 사용한다. 이 문서는 컴포넌트의 사용법과 실제 적용 범위를 관리한다. 색·서체·표면은 [공식 FANLIGHT / CLEAR 기준](ux-bx-bible.md#fanlight)과 [fanlight-tokens.css](../../src/ui/fanlight-tokens.css)를 따른다. 간격과 기존 화면 호환 값은 [tokens.css](../../src/ui/tokens.css)를 참조한다.

## 카탈로그 열기

저장소 루트에서 다음 명령을 실행한다. 이미 의존성을 설치했다면 설치 단계는 생략한다.

```sh
cd game
npm ci
npm run dev
```

출력된 로컬 주소 뒤에 `/design-system.html`을 붙인다. [카탈로그](../../design-system.tsx)는 [본편 모듈](../../src/ui/kit.tsx)과 [스타일](../../src/ui/kit.css)을 직접 사용한다. 예시의 순서·입력·확인 설정은 페이지 안에서만 바뀐다. 게임 저장·재화에 접근하지 않는다. 본편 빌드의 시작 화면에는 포함되지 않는다.

## 사용 기준

| 컴포넌트 | 입력과 동작 | 실제 사용처 |
|---|---|---|
| Button | 기본 type은 button. primary 반전, secondary 회색, quiet 글자, accent 운영 강조, inherit 기존 화면 외형을 사용한다. 제출할 때만 submit 지정 | 주간 목표, 보고서의 빼기, 시작 시트 하단 |
| IconButton | label에 대상과 방향을 포함한다. 기호는 읽기에서 제외한다. 맨 위와 맨 아래에서 불가능한 방향은 disabled | 보고 순서 위·아래, 시트 닫기 |
| CheckRow | checked와 onChange(boolean)를 연결한다. 라벨 전체를 눌러 전환하며 키보드 Space로도 선택할 수 있다. | 시작 전 확인 생략 설정 |
| Sheet | 열릴 때 마운트하고 onDismiss에서 닫거나 이전 단계로 돌아간다. Escape·바깥 클릭과 초점 복귀를 제공한다. 닫기 버튼은 자식으로 제공한다. | HOME 재화·능력치와 일정 넣기, 오늘 일정 확인. 뒤로가기 이력·드래그·멤버 상세는 Preflight에서 처리 |
| Tabs | items의 id는 인스턴스 안에서 고유하다. value와 onSelect를 함께 갱신한다. 좌우 방향키, Home, End 지원 | 카탈로그는 Tabs, LINK·PULSE·POST·TEAM은 같은 useTabs로 동작을 공유 |
| Card | 독립적인 한 덩어리를 묶는 비대화형 면. 내부에 필요한 버튼을 둔다. | HOME 재화 창의 목표·예보 |
| Field | label과 입력을 연결한다. hint보다 error를 먼저 읽는다. 길이·공백·부적절한 이름 검증은 호출 화면이 맡는다. | POST 검색. compact는 보이는 라벨 대신 접근 가능한 이름을 제공 |
| Notice | 정보와 주의는 status, 차단은 alert로 알린다. 본문에 원인과 해결 행동을 쓴다. | HOME 제안 상세의 일정 문제 |
| Toast | 메시지가 없어도 마운트를 유지한다. 호출 화면이 메시지를 지우고 타이머를 정리한다. 필수 확인은 시트로 보낸다. | TEAM 설정 저장 성공은 5초간 표시. 복사·불러오기 오류는 계속 표시 |

서비스 탭은 기존 로고, 읽지 않은 개수, 스와이프, 잠금 표시를 유지한다. [LINK](../../src/ui/Chat.tsx)처럼 useTabs에 선택 가능한 값만 순서대로 넣고 button과 panel의 반환 속성을 각각 탭과 본문에 연결한다. [PULSE](../../src/ui/pulse/Pulse.tsx)는 잠긴 버튼을 disabled로 렌더링한다. 단일 본문은 선택에 따라 내용을 바꾸며 카탈로그처럼 별개 패널을 유지할 때만 separate를 켠다.

## 조합 예시

```tsx
import { Button, CheckRow, IconButton, Sheet } from './kit';

function Confirm({checked, change, cancel, apply}: {
  checked: boolean;
  change: (next: boolean) => void;
  cancel: () => void;
  apply: () => void;
}) {
  return <Sheet label="일정 확인" onDismiss={cancel}>
    <IconButton label="닫기" onClick={cancel}>×</IconButton>
    <CheckRow checked={checked} onChange={change}>
      다음부터 주의할 일이 없으면 바로 시작
    </CheckRow>
    <Button variant="accent" onClick={apply}>오늘 일정 시작</Button>
  </Sheet>;
}
```

확인란은 임시 상태를 바꾼다. 취소 시 버리고 시작 시에만 반영한다. 경고나 충돌이 생기면 저장한 생략 설정보다 경고가 우선한다. [실제 적용](../../src/ui/Preflight.tsx)에서 화면 진입·복귀와 실행 판정을 확인한다.

## 터치와 검증

- 체크 표식은 20px로 유지하고 실제 input과 아이콘 버튼의 가로·세로를 최소 44px로 잡는다. `::before`로 버튼 밖을 덮지 않는다. 인접한 칸의 이벤트가 겹치지 않아야 한다.
- 주간표에서 ‘회복’을 선택한 뒤 다른 목표도 독립적으로 선택할 수 있어야 한다. 결재에서 항목을 아래로 옮기면 첫 줄과 제목도 함께 바뀌어야 한다. 마지막 항목의 아래로는 비활성이다.
- 본편은 `npm run check`와 `npm run check-layout`을 실행한다. 화면 통과 여부와 별도로 출력 끝의 44px 미달 항목을 읽는다.
- 카탈로그는 개발 서버를 켠 채 Playwright와 Chromium이 설치된 환경에서 `node tests/ui-kit.browser.mjs http://localhost:5173/design-system.html`로 검사한다. 다른 포트는 실제 주소로 바꾼다. 시스템 Chromium을 쓸 때는 CHROMIUM_PATH를 지정할 수 있다.
- 2026.12.15 · [PR #75](https://github.com/360-degree-parallax/debut/pull/75) · 공통 9종과 사용 예 등록. 4종을 본편 3개 화면에 우선 적용했다. 기존 서비스 고유 색상과 하단 탭 구조는 유지한다.

## 화면 통합 회귀 검사

- HOME에서 재화 창을 열고 Tab과 Shift+Tab으로 양끝을 넘겨도 초점은 창 안에 둔다. Esc로 닫으면 원래 버튼으로 돌아간다. 대화권을 통한 상점 전환도 검사한다.
- LINK·PULSE·POST·TEAM에서 활성 탭 하나만 Tab 순서에 넣는다. 좌우 키는 잠긴 항목을 건너뛰어 순환하고 Home과 End는 처음과 끝으로 이동한다. 표시 중인 패널과 선택한 버튼의 연결을 확인한다.
- 긴 운동대회 제목에서도 날짜와 시각을 끝까지 읽을 수 있어야 한다. 1363px에서는 TEAM과 LINK를 동시에 열고 ‘매니저’가 한 줄인지 확인한다.

## 터치와 화면 복귀 검사

- 스토어를 터치로 열면 대화권 버튼에 주황색 외곽선이 남지 않는다. 키보드 Tab 이동 시에는 선택한 버튼이 뚜렷해야 한다.
- 출석 확인을 취소할 때는 달력에 머물고, 달력에서 돌아가면 상점, 상점을 닫으면 원래 탭이 보여야 한다. 뒤로가기나 Esc 한 번으로 두 화면을 닫지 않는다.
- 상세 화면의 뒤로가기는 원래 목록과 필터를 보존한다. 다른 탭의 숨은 화면은 현재 탭의 뒤로가기를 처리하지 않는다.

[화면 이동](../../src/ui/navigation.ts)의 useBack에 현재 서비스와 실제 뒤로가기 동작을 등록한다. 하위 레이어가 앞서야 하면 depth를 높인다. 네이티브 dialog는 cancel 처리로 연결한다. 상위 화면의 뒤로가기를 동시에 실행하지 않는다. 진행 필수 장면에는 취소할 수 없는 이력을 추가하지 않는다.

미리보기 서버 실행 후 game 폴더에서 `node tests/navigation.browser.mjs http://localhost:4173/`을 실행한다. Chromium 경로는 CHROMIUM_PATH로 지정할 수 있다. 이 테스트는 터치 후 표시, 키보드 전환, 실제 브라우저 이력 이동을 확인한다. 상품 가격·지급량 및 출석 조건은 바꾸지 않는다.
