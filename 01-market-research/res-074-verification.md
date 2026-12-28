# RES-074 원문 대조 결과

[RES-074 관측 16행 중 재열람 텍스트가 있는 행 10개](../02-reference/observation-audit.csv)

당시 대조 결과: 확인 7 / 수정 8 / 강등 0 / 미확인 0 (대상 15, 새 줄 R074-016 1개 추가)

- 대상 문서: [res-074-ai-chat-service-failures-notes.md](res-074-ai-chat-service-failures-notes.md) · [data/res-074-ai-chat-service-failures.csv](data/res-074-ai-chat-service-failures.csv)
- 대조일: 2026-12-11 · 별도 세션 검토
- 방법: source_url을 curl로 하나씩 열어(약 2초 간격) 대조. 로그인·가입·결제 안 함. 이름·아이디는 모으지 않음.
- 막힌 곳 2곳:
  - https://www.businessinsider.in/tech/news/an-ai-company-restored-erotic-roleplay-to-its-chatbot-after-an-update-separated-users-from-their-partners-report-says/articleshow/99015230.cms : 프록시가 502(접속 불가). R074-003은 로이터 재게시(Globe and Mail)로 바꿔 확인. BI의 정정문은 직접 확인 못 함(직접 확인: 위 주소를 브라우저로 열기).
  - https://abcnews.com/Technology/wireStory/chinese-users-ai-companions-bereft-after-government-tightens-regulations : 404. R074-013은 같은 AP 기사를 실은 Boston Globe로 바꿈.
- 수정 중 "등급 D→B"는 원문을 직접 열어 값이 맞아 올린 것. 값이 달라 고친 것은 008·010·011.

## 대조표

| record_id | 주장(짧게) | 판정 | 원문 근거 | 고친 내용 |
|---|---|---|---|---|
| 001 | Replika 성적 롤플레이 중단, 일부는 결혼으로 여김 | 확인 | 로이터 재게시(Kitco): 2월 초 중단, "married"로 여김 | 없음 |
| 002 | CEO: PG-13까지, 이탈리아·투자자와 무관 | 확인 | 같은 기사 | 없음 |
| 003 | 2월 1일 전 가입자 복원 선택권 | 수정 | 로이터 재게시(Globe): 3/24 CEO 글, 이후 가입자 제외 | D→B, URL 교체. BI 정정은 못 봄 |
| 004 | 이탈리아 벌금 500만 유로 | 확인 | EDPB: 결정 2025-04-10, 게시 05-21, 연령 확인 미비 서술 | 없음 |
| 005 | Soulmate 약 1주 전 통보, 매각 | 확인 | Yahoo 재게시 | 없음 |
| 006 | Paradot·Chai·Kindroid 이동 | 확인 | 같은 기사 | 없음 |
| 007 | CarynAI 10월 하순 접속 불가 | 수정 | 404 Media: 10월 23일부터 접속 불가(운영자 개인 사건 서술은 규칙상 생략) | D→B |
| 008 | NSFW 청원 약 5천(4월)→5만(7월) | 수정 | 기사 갱신 기록: 4/14 2만, 5/10 5만 | 값 고침: 5만은 5월 10일. D→B |
| 009 | 18세 미만 자유 대화 11/25까지 중단 | 확인 | Fortune: 11월 25일, 2시간 제한 | 없음 |
| 010 | 레딧 반응 갈림, "늦고 부족"·우회 | 수정 | Futurism: 미성년 일부 환영, 성인은 신분증 업로드 우려 | 값 고침("늦고 부족"은 원문에 없음). D→B |
| 011 | c.ai+ 9.99/94.99, 2023-05 출시 후 불변 | 수정 | 블로그: 가격표 불변, 출시는 2023 말(그림은 2024) | 출시 시기 고침. D→B(블로그 신뢰 낮음) |
| 012 | Kindroid 8/18 발표, 10/1 Lite 종료, 50회 | 수정 | 블로그 열람: 모두 맞음, 읽기 전용 | D→B. 회사 공지는 못 봄 |
| 013 | 중국 7/15 규제, 철수, 기록 이전 | 수정 | AP(Boston Globe): 7/15 시행, 기록 이전 시도 | URL 교체. D→B. "ByteDance 안내"는 못 찾음 |
| 014 | KISO 자율 가이드라인 | 수정 | 머니투데이방송: 가안, 연령 확인·과몰입 완화 | D→B |
| 015 | 제타 요금 반발 못 찾음 | 확인 | 재검색에도 없음 | 없음 |
| 016(새) | 제타 청소년 하루 3시간·월 10만 원 제한 | 추가(B) | 경향신문 2026-10-12 열람 | 새 줄. 반발 사례는 아님 |

## notes 1~5절 중 CSV와 다른 곳(notes는 고치지 않음)

| notes 위치 | notes 문구 | 원문·CSV | 비고 |
|---|---|---|---|
| 4행 | 15행 전부 D | 이제 B 다수, 16행 | |
| 2절 16행(C08) | 청원 수만 서명 | 5월 10일 5만 | 7월 아님 |
| 2절 17행(C09~10) | 반응 갈림 | 맞음. 단 "늦고 부족" 비판은 원문에 없음 | |
| 2절 19행(C13) | ByteDance 다른 앱으로 안내 | AP에서 못 찾음 | 미확인 |
| 3절 23행 | 벌금 2025-05-19 발표 | EDPB: 결정 04-10, 게시 05-21 | 05-19는 당국 발표일로 직접 확인 못 함 |
| 3절 28행 | c.ai+ 불변 | 가격표는 불변, 출시 시기 글마다 다름 | |
