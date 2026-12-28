# DEBUT 비공개 제보 관리자

[관리자 분류](map.mjs)의 42개 항목 중 7개는 상위 분류다. [실화면 기록](../../../../01-database/screens.md)이 없는 상위 분류에는 관측 키를 채우지 않는다.

게임은 접수만 하는 Worker, 관리 화면은 접수 내용을 읽고 분류·처리만 하는 별도 Worker다. 둘은 같은 **비공개 D1**에 서버 바인딩으로 연결된다. GitHub 공개 저장소에는 코드뿐이며 DB 목록·제보·운영 인증정보가 들어가지 않는다.

## 운영 흐름

- **미해결**: 새로 접수 → 분류 완료 → 수정 중 → 재검증 대기. **해결**: 수정 완료 / 중복 / 재현 안 됨. 해결 뒤에도 다시 열 수 있다. 중복은 원본 제보 ID를 남기고 내용을 지우지 않는다.
- 플레이어 분류를 보존하고 운영 분류/세부 분류를 따로 기록한다. 9개 분류 안에서 잘림·겹침, 터치 영역, 뒤로가기, 진행 불가, 저장·복귀 등으로 좁혀볼 수 있다.
- 페이지맵 예: **HOME → 주간표 → 예상 성적표 · 첫날 주간표**, **LINK → 대화방**, **POST → 메일 본문**. **매니저의 방 → 검수 자료**와 **PULSE/POST/HOME → 글 검수 → 단서 대조**는 다른 화면이다. 연결되지 않은 장면은 상위 화면만 보여준다. 맵의 동선은 정해진 진입 경로이며 사용자의 실제 이동 이력을 수집하지 않는다.
- 상세에는 제보 본문, 기종(확인 가능한 경우), 화면/브라우저/게임 크기, 방향/DPR, 빌드와 처리 상태를 보여준다. 창 크기는 CSS px이다. 확인할 수 없는 기종은 기기 모델을 추측하지 않는다.

## 비공개 배포 준비 (운영 권한 필요)

1. Cloudflare **Workers & Pages → D1 → Create**에서 전용 DB **debut-feedback**을 만든다. 이미 만든 제보 전용 DB가 있다면 그대로 재사용하고 다른 운영 DB에 붙이지 않는다.
2. 신규 설치는 접수 폴더의 [README](../README.md)대로 해당 DB에 **schema.sql**을 먼저 적용한다. 접수 DB가 이미 데이터와 함께 있으면 이 단계를 반복할 필요 없다. 관리자 배포 설정으로 **복사한 설정 파일**에서 같은 이름과 UUID를 확인한 뒤 먼저 `npx wrangler d1 migrations list debut-feedback --remote`, 그다음 `npx wrangler d1 migrations apply debut-feedback --remote`를 실행한다. `0002_workflow.sql`과 `0003_screenshot.sql`이 운영 분류·세부 분류·중복 참조·수정 버전 및 선택적 화면 첨부 컬럼을 추가하며 기존 제보를 유지한다. 마이그레이션 적용 기록을 써서 다시 실행해도 이미 적용된 파일을 재실행하지 않는다. 테스트는 별도 DB 또는 `--local`로 한다. [D1 마이그레이션](https://developers.cloudflare.com/d1/reference/migrations/)
3. 관리자 폴더에서 `wrangler.example.toml`을 **커밋 금지**인 `wrangler.toml`로 복사한다. `FEEDBACK_DB`에 해당 DB를 바인딩한다. 주소가 없는 상태(`workers_dev=false`, `preview_urls=false`)로 이 폴더에서 `npx wrangler deploy`를 실행해 **관리 Worker만** 먼저 올린다. issuer/AUD/소유자 설정이 비어 있으면 Worker는 닫혀 있다.
4. **별도 도메인 없이:** **Workers & Pages → debut-feedback-admin → Access → Protect this Worker behind Access → All traffic → Apply Access**. 그 Worker에 생긴 Access 앱을 Zero Trust에서 열고 Allow 조건을 **본인 이메일**로 좁힌다. Bypass 정책은 두지 않는다. 다른 Worker에 영향을 주는 **Protect all Workers**는 사용하지 않는다. 이 정책을 만든 다음에만 설정 파일의 `workers_dev`를 `true`로 바꿔 관리 주소를 켠다. `preview_urls=false`는 유지한다. [Worker Access](https://developers.cloudflare.com/workers/configuration/cloudflare-access/)
   - 기존 Cloudflare 관리 도메인을 쓰려면 대신 **Zero Trust → Access controls → Applications → Create new application → Self-hosted and private → Add public hostname**에서 관리자 호스트(경로 칸 비움)를 보호한다. 그 뒤 **Workers & Pages → debut-feedback-admin → Settings → Domains & Routes → Add → Custom Domain**에 같은 호스트를 연결한다. 이 방식은 `workers_dev=false` 유지. [사용자 도메인](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
5. 설정 파일에 `ACCESS_ISSUER`는 팀 도메인(`https://팀이름.cloudflareaccess.com`), `ACCESS_AUDIENCE`는 위에서 만든 Access 앱의 **Application Audience(AUD)** 태그로 입력한다. 같은 폴더에서 본인 계정에 로그인된 Wrangler로 `npx wrangler secret put ACCESS_OWNER_EMAILS`를 실행하여 운영자 이메일(복수면 쉼표 연결)을 넣고 다시 `npx wrangler deploy` 한다. CLI를 쓰지 않고 바인딩을 관리하면 **Bindings → Add binding → D1 database**에서 variable name `FEEDBACK_DB`, DB `debut-feedback`을 지정한다. **Settings → Variables and Secrets → Add**에 issuer/AUD는 Text, 운영자 이메일은 Secret. Admin Worker는 Access가 보낸 서명된 앱 JWT와 운영자 이메일을 서버에서 확인한다. 둘 중 하나라도 확인되지 않으면 관리자 화면·정적 파일·API가 열리지 않는다. 값, 로그인, API 토큰은 채팅·레포·플레이어 빌드에 넣지 않는다. [서버 JWT 검증](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/)
6. 주소를 공유하기 전에 시크릿 창에서 관리자 호스트의 `/`와 `/api/reports` 모두 로그인 요청/차단이 되는지 확인한다. 운영자 로그인 뒤에는 합성 제보 한 건이 목록·상세에 보이고 상태가 변경되어야 한다. 접수 전용 호스트에는 읽기·변경을 허용하지 않는다. 로그인 후에도 관리 화면이 열리지 않으면 Access 앱/환경 설정을 점검하고, 서버 인증 검사를 완화하지 않는다. 합성 제보에 실제 사람의 위치, 계정, 개인정보를 쓰지 않는다.

## 격리 검증

레포 루트의 `node --test game/infra/feedback/admin/test/admin.test.mjs` (Node 22.13+)는 **메모리 SQLite**에 레포의 접수 스키마와 관리자 마이그레이션을 실제 순서대로 적용한다. 실제 접수 Worker로 넣은 합성 제보만 처리하며 가짜 공개 서명키로 Access 검증까지 실행한다. 원격 서비스에 요청하지 않는다. 접수 작업 트리가 따로 있으면 해당 `game/infra/feedback` 경로를 `DEBUT_FEEDBACK_INTAKE_DIR`에 임시 지정할 수 있다.
