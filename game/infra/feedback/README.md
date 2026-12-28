# DEBUT 화면 제보 · 비공개 Cloudflare D1 접수

제보 경로의 page와 scene은 [화면 DB](../../../01-database/screens.md)에서 찾는다. 비공개 접수 내용과 공개 화면 분류를 구분한다.

## 데이터와 접근

게임의 제보 버튼은 화면 보기만으로 정보를 전송하지 않는다. 사용자가 **제보 보내기**를 누를 때 미리 확인한 문장, 분류, 코드에 정해진 화면·장면 키, 화면·브라우저·게임 뷰포트(CSS px), 방향·DPR, 브라우저가 알려 주거나 직접 적은 기종, 빌드 번호 및 직접 첨부를 선택한 게임 화면만 전송한다. 요청에 UUID를 사용해 같은 전송을 다시 눌러도 기록은 한 건이다. 아이폰 브라우저는 구체적인 기종을 제공하지 않을 수 있다. 화면 크기로 역추정하지 않는다.

D1에는 이 정보와 접수 시각, 운영자가 처리할 상태가 남는다. 게임 저장 파일, 계정 정보, URL, 원문 UA, IP, 위치를 별도 필드로 읽거나 저장하지 않는다. CDN의 운영 로그 설정은 서비스 계정에서 따로 확인하고 요청 본문이 로그에 남는 설정은 켜지 않는다. POST·OPTIONS만 공개하고 조회·상태 변경 API는 이 워커에 두지 않는다. D1은 Cloudflare 계정 소유자와 권한을 부여한 내부 관리자만 볼 수 있다. 운영 전 보관 기간도 소유자가 정한다.

## 소유자 설정 · 배포는 별도 확인

1. [D1 시작 가이드](https://developers.cloudflare.com/d1/get-started/)를 따라 빈 D1 debut-feedback을 만든다. 기존 운영 DB, 권한, 데이터를 건드리지 않는다.
2. 이 폴더의 wrangler.example.toml을 **커밋하지 않는** 로컬 wrangler.toml로 복사하고, D1의 ID 및 정확한 게임 출처(예: 경로 없는 https://360-degree-parallax.github.io)를 지정한다. 기존 Cloudflare 도메인을 쓰면 routes의 예시를 승인한 정확한 호스트로 바꾸고 workers_dev=false를 유지한다. **별도 도메인 없는 테스트**라면 intake에 한해 routes 줄을 삭제하고 workers_dev=true로 Cloudflare의 이 Worker 전용 주소를 사용한다. 두 경우 모두 preview_urls=false로 유지한다. 게임 플레이어가 로그인 없이 접수하므로 intake Worker 전체에는 Access를 걸지 않는다. **관리 Worker 전체만** 별도로 보호한다. 명령은 Cloudflare에 직접 로그인한 소유자가 실행한다. 토큰을 채팅이나 저장소에 넣지 않는다.
3. 테스트 환경에서 먼저 **npx wrangler d1 execute debut-feedback --local --file=./schema.sql**로 검사한다. 원격은 확인된 **빈 제보 DB**에만 **npx wrangler d1 execute debut-feedback --remote --file=./schema.sql**을 실행한다. [D1의 Worker 바인딩](https://developers.cloudflare.com/d1/worker-api/d1-database/)은 FEEDBACK_DB다. 관리 페이지는 별도 Worker로 만들고 [Cloudflare Access](https://developers.cloudflare.com/cloudflare-one/identity/authorization-cookie/)에서 보호한 뒤 붙인다.
4. 빈 제보 DB에 schema.sql을 적용한 뒤 이 폴더에서 **npx wrangler deploy --config ./wrangler.toml**로 접수 전용 Worker만 올린다. 접수 Worker의 전체 HTTPS **/api/reports**가 승인된 게임 Origin에서 합성 제보를 접수하며 GET 요청은 거부하는지 별도 환경에서 확인한다. [workers.dev 주소](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/) 또는 [커스텀 도메인](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/). CORS Origin은 출처 확인이지 관리자 인증이 아니다. 분당 접수량의 상한을 두었지만 필요하면 Cloudflare에서 해당 쓰기 경로의 엣지 속도 제한도 설정한다.
5. GitHub Pages 배포에서 저장소 변수 **DEBUT_FEEDBACK_ENDPOINT**에 **검증된 전체 HTTPS URL**(예: 승인된 호스트의 /api/reports)을 설정해야 UI 전송이 켜진다. 로컬은 VITE_FEEDBACK_ENDPOINT를 사용한다. 변수가 비어 있거나 잘못된 주소면 플레이 화면을 기존 전체 폭으로 유지하고, 제보 도구를 보이지 않게 한다. 구성된 빌드만 플레이 영역 밖 전용 제보 칸을 표시한다. 서버가 동일한 UUID의 접수 영수증을 돌려주기 전에는 성공을 표시하지 않는다. 실패 원인을 안내하고 입력을 유지한다.

## 로컬 검사

**node --test game/infra/feedback/worker.test.mjs**는 임시 SQLite에서 스키마·접수·재전송·접수량 상한·원치 않는 데이터 차단을 검증한다. Node 22 이상 필요. Cloudflare·GitHub 운영 주소로 테스트 트래픽을 보내지 않는다.

### 화면 첨부 배포 순서

1. schema.sql 적용 후 [관리자 설치 절차](admin/README.md)에 따라 같은 D1에 `npx wrangler d1 migrations apply debut-feedback --remote`로 0003_screenshot.sql까지 적용한다.
2. 관리자 Worker → 접수 Worker → 게임 순서로 갱신한다. 관리자 Access 인증과 이메일 허용 목록을 유지한다. 공개 Worker에는 조회 기능이 없다.
3. 제보창을 열 때 게임 DOM만 기기에서 이미지로 만든다. 입력란과 비공개 표시 영역은 제외한다. 화면에 표시된 이름과 대사는 포함될 수 있어 사용자가 미리 보고 선택한 경우에만 전송한다. 캡처 실패 시 글만 보낼 수 있다.
4. WebP 한 장을 최대 192 KiB까지 제보 행에 저장한다. 재시도는 기존 ID를 유지한다. 목록에는 이미지 본문을 포함하지 않는다. 보관 기한에 맞춰 screenshot을 NULL로 갱신하거나 제보 행을 삭제하면 된다.
