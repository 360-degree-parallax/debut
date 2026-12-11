# RES-037 원문 대조 결과

원문 대조 결과: 확인 10 / 수정 6 / 삭제 0 / 미확인 3 (대상 19)

- 대상 문서: [res-037-session-competition.md](res-037-session-competition.md) · [data/res-037-session-competitors.csv](data/res-037-session-competitors.csv)
- 대조일: 2026-12-10 · 대조자: Claude
- 방법: 인용된 공개 페이지를 하나씩 열어 봄(curl, JS 페이지는 Playwright). 로그인·가입·결제 안 함. 403·봇 확인 화면은 우회하지 않음.
- 접속: 이 환경의 클라우드 접속 지역. 앱 스토어는 미국판(`/us/`, `hl=en_US`)을 봄.
- CSV에 `record_id`가 없어 위치는 제품 이름으로 적음. CSV 15행을 모두 봄(MD 5~18줄과 내용이 같음).

## 대조표

| 주장(짧게) | 위치 | 판정 | 원문 근거 | 고칠 내용 |
|---|---|---|---|---|
| 공개 문서 기반 15개 사례 | MD 2줄, CSV | 확인 | CSV 15행, 제품 중복 없음 | 없음 |
| CENTER: web, 15–30분/런, 육성·선택 | MD 4줄, CSV CENTER | 확인 | afterwork-game.itch.io/center-kpop: "A run takes 15-30 minutes", HTML5, 브라우저 저장 | 제작자 주장(A·회사주장)이라고 적기 |
| PLAYORA: 104주 게임 내 월별 평가 | MD 5·19줄, CSV PLAYORA | 수정 | playora.lol/idol/: 연습생 104주 + 데뷔 뒤 3년(앨범 6장). 공식 FAQ "한 판 보통 20~30분", 자동 저장, 설치·가입 없음, 과금·광고 보상 없음 | '미측정'이 아님. 실제 한 판 20~30분(운영자 주장)을 넣기. 게임 속 기간은 '104주 + 3년'으로 |
| Fandom Tycoon: web, 방치형 관리 | MD 6줄, CSV Fandom Tycoon | 미확인 | 인용 devlog URL과 게임 페이지 모두 404. 개발자 페이지(metadream.itch.io) 목록에도 없음 | 출처 죽음이라고 적고 비교에서 빼거나 보관본을 찾기 |
| Frontia: web, 캐릭터 대화/에피소드 | MD 7줄, CSV Frontia | 수정 | help.frontia.ai/en/help/soul/soul-basics: 에피소드와 1:1 채팅 둘 다 있음. 앱과 웹 모두 됨. 답장 1번에 10 Stars | 플랫폼 'web' → 'web/app'. 답장마다 재화 소모도 적기 |
| Melloy: web, 채팅·소설 | MD 8줄, CSV Melloy | 수정 | melloy.io: '챗'과 '노벨' 모드, 통화 기능, 웹·iOS·안드로이드. 가입 때 300 크레딧 | 플랫폼 'web' → 'web/app'. '통화'를 루프에 더하기 |
| Yuwol: web, 캐릭터 서비스 | MD 9줄, CSV Yuwol | 수정 | pigmalion.studio: 유월은 2026.07 출시, App Store · Google Play. 각본 없는 연애 리얼리티형 AI 로맨스 게임. 같은 회사의 '프로젝트 디토'는 하루 한 통 편지, 30일 | 플랫폼 'web' → 'app'. 루프는 'AI 로맨스 스토리(각본 없음)'. 회사 페이지가 출처라 회사 주장 |
| WEBTOON: 회차·Fast Pass | MD 10줄, CSV WEBTOON | 미확인 | webtoon.zendesk.com 도움말이 403(봇 확인 화면) | 사람이 브라우저로 직접 확인: 위 URL |
| KakaoPage: 회차 소비 | MD 11줄, CSV KakaoPage | 확인 | kakaocorp.com 서비스 페이지: 오리지널 웹툰·웹소설 매일 연재, "기다리면 무료" | '기다리면 무료'를 루프에 적으면 세션 비교에 더 쓸모 있음 |
| Weverse DM: app, 메시지 | MD 12줄, CSV Weverse DM | 수정 | help.weverse.io FAQ 000005568: 아티스트와 프라이빗 메시지, 아티스트 단위 유료 구독, "앱 및 웹에서 모두 이용 가능" | 플랫폼 'app' → 'app/web'. '유료 구독' 적기 |
| Love and Deepspace: 일일 과제·관계 | MD 13·19줄, CSV LADS | 미확인 | loveanddeepspace.wiki.gg/wiki/Agenda 403(Blocked) | 등급 C(커뮤니티 위키) 표시는 맞음. 공식 공지로 바꾸거나 직접 확인 |
| Ensemble Stars Music: 리듬·캐릭터 | MD 14줄, CSV ESM | 확인 | ensemble-stars.jp/game/music/: 3D MV 리듬 게임 200곡 이상. 솔로 라이브 하루 1회, 아이돌 일 의뢰 매일 | 하루 1회·매일 의뢰 같은 '일일 주기'를 적으면 비교에 쓸모 있음 |
| ReelShort: 회차·광고·코인 | MD 15줄, CSV ReelShort | 확인 | Google Play: "one-minute episodes", Contains ads, In-app purchases, 다운로드 1억+. 개발사 답변: 출석·광고 보기로 무료 보상, 광고로 회차 열기 | '미측정' 대신 '회차 약 1분(스토어 설명)'을 넣을 수 있음 |
| CLIFF: AI 드라마·이어보기 | MD 16줄, CSV CLIFF | 확인 | App Store id6810959713: AI 숏드라마, "pick up where you left off", 회차 대여 365일, 코인 후원. 평가 6개 | 평가 수가 매우 적어 초기 앱이라고 적기 |
| TikTok: app, 피드 | MD 17줄, CSV TikTok | 확인 | App Store 스토리 id1728311017: For You 피드 소개 | 없음(웹판도 있지만 비교 범위 밖이면 둬도 됨) |
| YouTube Shorts: 최대 3분, 세션 아님 | MD 18줄, CSV Shorts | 확인 | support.google.com/youtube/answer/15424877: 2024-10-15 이후 업로드한 정사각·세로 영상 3분까지 Shorts | '2024-10-15 이후 업로드 기준' 붙이기 |
| 시간 목표는 실험값, 업계 평균 아님 | MD 21~27줄 | 확인 | 기준 문서 §8과 맞음 | 없음 |
| 현 단계 수치는 출시 판단용 벤치마크 아님 | MD 29줄 | 확인 | 실제 스톱워치 측정 없음(MD 19줄 자기 진술) | 없음 |
| MD·CSV 형식과 등급 | CSV 머리 줄, MD 전체 | 수정 | 기준 §6 공통 헤더(record_id · evidence_grade · value_type · observed_at …)와 행마다 등급이 없음. MD도 10단 목차가 아님 | 공통 헤더로 바꾸기. 공식 페이지·스토어 = A(회사 주장), 위키 = C, 죽은 링크·403 = U |

## 해석 점검
- [사실] '게임 속 기간 ≠ 실제 세션'은 MD가 바르게 구분했음. 그런데 PLAYORA는 실제 시간(20~30분)을 공식 FAQ에 적어 두었는데 빠짐.
- [해석] CENTER 15–30분과 PLAYORA 20~30분은 둘 다 만든 쪽 주장. 실측이 아님. '웹 육성 게임 한 판 = 15~30분'은 후보 기준일 뿐임.
- [해석] '미측정' 13개 중 일부는 공식 문서에 주기·길이 단서가 있음(ReelShort 회차 약 1분, ESM 하루 1회 솔로 라이브, 카카오페이지 기다리면 무료, 프로젝트 디토 하루 한 통). 세션 '길이'가 아니라 '복귀 주기' 칸을 따로 두면 비교가 됨.
- [해석] 플랫폼 오기 4건(Frontia · Melloy · Yuwol · Weverse DM). 'web 경쟁작'으로 묶인 것 중 Yuwol은 앱 전용. 웹 경쟁 구도를 말할 때 이 점을 반영해야 함.
- [한계] 스토어 평가 수(ReelShort 203만, CLIFF 6)는 대리 지표. 절대 인기 비교에 쓰지 않음.
- [한계] 번역 점검: 일본어(ESM) · 영어(CENTER · Frontia · ReelShort · CLIFF · Shorts) 요약이 원문 뜻과 맞음.

## 결정에 주는 영향
- 세션 표의 '퇴근 후 8~12분 · 몰입 20분+'는 웹 육성 게임 두 개가 말한 한 판 15~30분과 부딪히지 않음. 다만 둘 다 회사 주장이라 근거 강도는 '약'.
- '이동·대기 30~90초 첫 선택'은 ReelShort의 약 1분 회차와 같은 결임. 실험값으로 두는 판단은 그대로.
- 웹 직접 경쟁작은 CENTER · PLAYORA · Frontia · Melloy 정도로 줄어듦(Yuwol은 앱, Fandom Tycoon은 출처 죽음). '웹에서 가입 없이 첫 선택'은 PLAYORA도 이미 함(설치·가입 없음). 차별점이 아니라 기본값으로 봐야 함.
- 프로젝트 디토(하루 한 통, 30일)처럼 '느린 복귀 주기'도 경쟁 단위임. 복귀 설계 실험(D1/D7)에 대조안으로 넣을 만함.
- 위 수정 6건을 반영하면 '원문 대조 완료'로 올릴 수 있음. WEBTOON · LADS · Fandom Tycoon 3건은 사람이 직접 확인 필요.
