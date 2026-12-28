# 시장조사 통합본 (RES-001~078)

**현행 대조**　[자유 대화 보류 DEC-243](../06-decisions/decision-log.md)

- 날짜: 2026-12-11 · 정리: Claude · 사용자 요청 「시장조사도 통합」. 전면 수정 전 스냅샷.
- 이 문서가 RES 전체 분석(2026-12-10)을 대체한다(그 문서는 지움, git 기록에 있음). 기획 통합본은 [통합 기준본](current-baseline-2026-12-11.md).
- **찾는 곳**: 숫자 · 관찰은 시장조사 DB(`python3 research-db/find.py 낱말`), 번호 · 상태는 [RES 장부](../05-validation/res-ledger.md), 표 원본은 [data/res-importance.csv](data/res-importance.csv)(DB가 이 파일을 읽음).
- **중요도**: S 큰 선택을 바꿈 · A 설계 한 칸에 바로 씀 · B 배경 · 주의 · C 낮음. 전면 수정 뒤 다시 매길 수 있다.
- **골격 칸**: VIS 2.5D 조형 · MKT 마케팅 · IDOL 아이돌 · VN 비주얼노벨 · TYC 육성 · CHAT AI 채팅 · BM 상품 · 가격 · OPS 1인 운영 · 법
- **대조**: 대조 = 원문 대조 끝 · 일부 · 전 = 대조 전 · 진행 = 조사 중. '전'인 줄은 결론의 단독 근거로 쓰지 않는다.

## 1. RES를 가로질러 나온 것 [해석]
줄마다 근거 RES를 단다. 결정이 아니다.
1. **돈은 관계 · 서사에 낸다. 육성은 몰입 장치.** 032(성취 동기 19/500) · 018(남주 1명 기념일) · 064(캐릭터챗 메시지 41% 유료)
2. **값은 투명하고 단순하게.** 016(과금 불만 88%) · 019 · 032 · 073(결제 직전 가입 강제는 이탈)
3. **첫 화는 역할과 목표 먼저.** 024 · 040
4. **허구 캐릭터임을 밝히고 사람 자리를 노리지 않는다.** 011 · 021 · 015 · 045(미국 주법 AI 고지)
5. **1인 제작 규모가 가장 큰 위험.** 063(인물 많은 스토리 게임은 팀 · 수년) · 058(잭 잔느 4.5년 · 32명) · 068(전부 갈라 쓰기는 대형 팀 분량) · 031(콘텐츠 따라 커지는 비용)
6. **관계 중심 아이돌 육성극이 장르 때문에 망한 증거는 없다. 망한 이유는 운영 · 수익.** 060(종료 공지 16건 중 장르 이유 0) · 031 · 052(베리드 스타즈: 평은 좋고 사업은 작음)
7. **본편 + AI 채팅 결합은 국내 웹툰 선례가 있고, 게임 선례는 없다. 원가는 감당 가능한 쪽.** 064 · 065 · 066
8. **AI 채팅의 핵심은 기억이고, 쓰던 것을 빼면 반발한다.** 029(불만 1순위 기억) · 067 · 074
9. **정사는 공유하고 관계는 개인 층에.** 029 · 018(새 남주 취소 뒤 -68%) · 069(팬은 결말보다 인물로 모임)
10. **웹 단독 1회 결제의 성공 수치는 없다. 펀딩은 작게 성공한다.** 070 · 075(86% 성공, 중앙 약 681만 원) · 045(결제 수단 제약)
11. **숏폼은 쇼츠, 하지만 자연 유입 전환 수치는 없다.** 013 · 034 · 044 · 057(직캠 팬 ≠ 육성 플레이어)
12. **시장 기대는 보수적으로.** 042(여성향 아이돌물 수십만 단위) · 017 · 030
13. **서바이벌 구조의 사실값**: 12주 안팎 · 3회 탈락 + 결승(046), 첫 평가 최상위 7~16%(078), 성적 · 이미지 · 팬 · 신뢰는 따로 움직임(056), 탈락자 팬덤은 계약이 지속을 정함(071)


## 2. S 핵심 (14)
| RES | 주제 | 한 줄 결론 | 골격 | 대조 | 문서 |
|---|---|---|---|---|---|
| 015 | 법·약관 | AI 고지·약관·라벨·등급분류 | OPS · VIS · CHAT · MKT | 대조 | [열기](../01-market-research/res-015-legal-terms.md) |
| 016 | 유월 | 과금 불만 88%, 기억해 주는 AI 칭찬 | BM · CHAT | 전 | [열기](../01-market-research/res-016-yuwol.md) |
| 018 | 러브앤딥스페이스 | 남주 1명 기념일·1인칭, 남주 추가 취소 뒤 -68% | CHAT · IDOL · BM | 대조 | [열기](../01-market-research/res-018-love-and-deepspace.md) |
| 019 | 포니 | 여성향·웹·AI·투명가격·아이돌 남주 선점, 차별 4축 | ALL · BM · CHAT | 전 | [열기](../01-market-research/res-019-phonie.md) |
| 022 | 육성×연애×군상극 | 큰 공개 신호는 공략형·군상극에 몰림. 제안: 군상극 뼈대+데뷔 목표 판+AI 채팅 최애 관계(루트 없음) | VN · TYC · CHAT | 탐색(대조 전) | [열기](../01-market-research/res-022-structure-comparison.md) |
| 024 | 프롤로그 성과 비교 | 상위작은 첫 화에서 역할·목표 명시, 1:1 훅은 하위 | VN · IDOL | 전 | [열기](../01-market-research/res-024-prologue-benchmarks.md) |
| 031 | 실패·중단 여성향 IP | 종료 중앙값 약 23개월, 콘텐츠 따라 커지는 비용 | OPS · BM · CHAT | 대조 | [열기](../01-market-research/res-031-failed-ip.md) |
| 032 | 결제 동기 | 돈은 관계·서사, 성취 19/500, 예측 불가 과금에 불만 | BM · TYC · CHAT | 대조 | [열기](../01-market-research/res-032-willingness-to-pay.md) |
| 040 | 프론티아 프롤로그 7개 | 아이돌물 프롤로그 장면 기능 | VN · IDOL | 전 | [열기](../01-market-research/frontia-prologue-benchmarks.md) |
| 052 | 베리드 스타즈 | 아이돌 서바이벌 + 게임 속 SNS 선례. 평가는 좋았지만 사업은 작음(판매 비공개, 스튜디오 해체) | IDOL · VN | 대조 | [열기](../01-market-research/res-052-buried-stars.md) |
| 058 | 잭 잔느 | 공연 · 육성 · 군상극 직접 인접 사례. 10만 본, 기획~출시 4.5년 · 인물 32명, 매출 미확인 | VN · TYC | 대조 | [열기](../01-market-research/res-058-jack-jeanne-codex.md) |
| 060 | 관계 중심 남자 아이돌 육성극 반증 | 종료 공지 16건 중 장르를 이유로 든 곳 0건. 이유는 운영 · 수익 | IDOL · BM · OPS | 대조 | [열기](../01-market-research/res-060-relationship-idol-falsify.md) |
| 063 | 등장인물 수와 제작 규모 | 인물 많은 스토리 게임은 작아도 팀, 길면 5년. 1인 + 주요 10명 이상 확인 사례는 하나뿐 | OPS | 대조 | [열기](../01-market-research/res-063-cast-production-scale.md) |
| 064 | 작가 본편 + AI 채팅 혼합 | 네이버웹툰 캐릭터챗: 메시지 41% 유료, 쓴 사람 매출 31~44%↑(자기 선택 수치) | CHAT · BM | 대조 | [열기](../01-market-research/res-064-authored-story-ai-chat.md) |

## 3. A 설계 (24)
| RES | 주제 | 한 줄 결론 | 골격 | 대조 | 문서 |
|---|---|---|---|---|---|
| 007 | 데못죽 | 메인 레퍼런스, 그림체 굿즈 수익 | IDOL · VN | 일부 | [열기](../01-market-research/market-landscape.md) |
| 009 | 더 루키 | 가장 가까운 아이돌 육성 인터랙티브 | IDOL · VN · TYC | 일부 | [열기](../01-market-research/market-landscape.md) |
| 011 | AI 아이돌 반응 | 사람 자리 대신하는 척에 반발 | IDOL · MKT · VIS | 대조 | [열기](../01-market-research/res-011-ai-idol-reception.md) |
| 013 | 팬 채널 | 쇼츠 93.7% | MKT · IDOL | 대조 | [열기](../01-market-research/res-013-fan-channels.md) |
| 017 | 해외 AI 채팅 | 여성은 이야기·관계 구매, AI 채팅 수익성 약함 | CHAT · BM | 대조 | [열기](../01-market-research/res-017-global-realistic-ai-chat.md) |
| 021 | 2.5D 캐릭터 IP | 관심·광고는 모음, 장기 수익 미증명 | VIS · MKT · IDOL | 일부 | [열기](../01-market-research/res-021-2p5d-character-ip.md) |
| 027 | CLIFF 과금 | 무료 본편 뒤 30~100코인 | BM · VN · MKT | 전 | [열기](../01-market-research/res-027-cliff-paywall-benchmarks.md) |
| 029 | 공식 서사 vs 개인 분기 | 팬은 정사가 내 관계 자리를 건드릴 때 가장 화냄. AI 채팅 불만 1순위는 기억. 공유 본편 + 개인 층 분리 | VN · CHAT | 진행 | — |
| 034 | 숏폼→외부 전환 | 전환 수치는 유료 광고 주장뿐 | MKT | 대조 | [열기](../01-market-research/res-034-shortform-conversion.md) |
| 036 | IP 수명·운영 | 상위 2편 76% 쏠림, 원본→파생 | MKT · OPS | 전 | [열기](../01-market-research/res-036-ip-lifecycle.md) |
| 042 | 프론티아 여성향 여부 | 아이돌물 여성 목록에만, 수십만 단위 | IDOL · VN · MKT | 전 | [열기](../01-market-research/res-042-frontia-female-orientation.md) |
| 045 | 결제 · 법 · 현지화 | 1인 한국 판매자가 4개 시장을 받을 쉬운 결제 길 없음(Paddle 충전형 재화 금지). AI 채팅 규제는 미국 주법이 가장 셈 | BM · OPS | 대조 | [열기](../01-market-research/res-045-payments-law-localization.md) |
| 048 | 아이돌 게임의 데뷔 뒤 | 데뷔로 끝나는 게임은 짧음(4~6시간). 길게 가려면 기획사 운영 루프, 불만은 '갈수록 할 게 줆' | TYC · BM | 대조 | [열기](../01-market-research/res-048-idol-game-post-debut.md) |
| 051 | 게임 속 폰 · AI 연동 | 폰 · 메신저는 여성향 선례 많음. AI SNS · DM 앱도 이미 있음, 불만은 DM 비용 | CHAT · VN | 대조 | [열기](../01-market-research/res-051-in-game-phone.md) |
| 057 | 오가닉 유입 · 연습생 플레이 적합성 | 직캠 팬덤 ≠ 연습생 육성 플레이어. 직접 연습생 플레이의 상업 성공은 미검증 | MKT · TYC | 대조 | [열기](../01-market-research/res-057-organic-acquisition.md) |
| 059 | 캐릭터 분석 DB | 인물 114명: 탈락자 서사 기능은 '희생'이 압도. 원형만으로 데뷔 여부 안 갈림 | IDOL · VN | 대조 | [열기](../01-market-research/res-059-character-db.md) |
| 065 | 복합 과금 · 가격 | 게임 본편 + AI 채팅을 함께 판 게임 못 찾음. AI 채팅은 구독 월 10~15달러 + 재화 | BM · CHAT | 대조 | [열기](../01-market-research/res-065-hybrid-pricing.md) |
| 066 | AI 채팅 토큰 원가 | 월 900메시지 소형 약 0.24달러 · 상위 4.4달러(가정). 많이 쓰는 사람이 변수 | CHAT · OPS | 대조 | [열기](../01-market-research/res-066-token-unit-economics.md) |
| 067 | 기억 · 성격 유지 · 평가 | 기억은 고정 칸 + 자동 요약 두 층이 표준. 기억 용량이 유료 상품이 됨 | CHAT | 대조 | [열기](../01-market-research/res-067-memory-persona-eval.md) |
| 068 | 가변 등장인물 · 작가 집필 | 전부 갈라 쓰기는 대형 팀 분량. 조건 판정 · 고정 사건 등 장치로 양립 | VN · OPS | 대조 | [열기](../01-market-research/res-068-variable-cast-authored.md) |
| 070 | 독립 유료 웹게임 | 자체 웹 1회 결제 스토리 게임의 판매 수치 못 찾음. 공개 성공은 '웹 무료, 돈은 다른 곳' | BM · OPS | 대조 | [열기](../01-market-research/res-070-paid-webgame-cases.md) |
| 073 | 첫 결제 · 체험 UX | 결제 직전 가입 강제는 이탈 원인. 체험 길이보다 위치 · 순서 | BM | 대조 | [열기](../01-market-research/res-073-first-payment-trial-ux.md) |
| 074 | AI 채팅 운영 실패 | 쓰던 기능을 빼면 반발 큼. 종료는 관계 상실로 보도됨. 규제가 변경을 강제 | CHAT · OPS | 대조 | [열기](../01-market-research/res-074-ai-chat-service-failures.md) |
| 075 | 텀블벅 게임 펀딩 | 스토리형 116개 중 86% 성공, 모금 중앙 약 681만 원 · 후원자 214명 | BM · MKT | 전 | [열기](../01-market-research/res-075-tumblbug-games.md) |

## 4. B 참고 (27)
| RES | 주제 | 한 줄 결론 | 골격 | 대조 | 문서 |
|---|---|---|---|---|---|
| 001 | 월간아이돌 | 육성 모바일 수요 | TYC · IDOL | 일부 | [열기](../01-market-research/market-landscape.md) |
| 004 | 프론티아 | AI 플레이드라마 수요 | VN | 일부 | [열기](../01-market-research/market-landscape.md) |
| 005 | 숏드라마 시장 | 글로벌 앱 매출 추정 | MKT | 일부 | [열기](../01-market-research/market-landscape.md) |
| 006 | 플레이브 | 사람 연기 가상 아이돌 팬덤 | IDOL | 일부 | [열기](../01-market-research/market-landscape.md) |
| 008 | 앙상블스타즈 | 그룹·수집·시즌 | IDOL · TYC | 일부 | [열기](../01-market-research/market-landscape.md) |
| 010 | 버블 | 메시지 구독 | CHAT · BM | 일부 | [열기](../01-market-research/market-landscape.md) |
| 012 | 활자돌 실사화 | 실사 드라마 1~4%, 그림체 굿즈 | IDOL · VIS | 대조 | [열기](../01-market-research/res-012-webnovel-live-action.md) |
| 014 | 사전 등록 벤치마크 | 300 하한·1,000 충분 | MKT · OPS | 대조 | [열기](../01-market-research/res-014-preregistration-benchmarks.md) |
| 020 | 반실사 인스타 IP | 3D 만화풍 상승, 이야기 몰입 우선 | VIS · MKT | 전 | [열기](../01-market-research/res-020-semi-real-insta-ip.md) |
| 025 | 팬 애착 댓글 | 이름·조합·예측 댓글 | IDOL · MKT | 일부 | [열기](../01-market-research/res-025-fan-attachment-followup.md) |
| 030 | 접근 가능한 시장 | 결제자 1인당 매출 일본 최대. 숏드라마 앱 결제는 미국 49%. 오토메 매출 일본 ≫ 미국 | ALL | 예약 | — |
| 033 | 소비층 교집합 | 분야별 동기 분포, 개인 교집합 0 | ALL | 대조 | [열기](../01-market-research/res-033-audience-overlap.md) |
| 035 | 캐릭터 흥행 | 투표≠매출, 미성년 분리 | IDOL · CHAT | 대조 | [열기](../01-market-research/res-035-character-hit-factors.md) |
| 037 | 세션 경쟁 | 웹 경쟁 4개, 한 판 20~30분 | TYC · VN | 대조 | [열기](../01-market-research/res-037-session-competition.md) |
| 039 | 프론티아 한국 랭킹 | 작가 집중, 한국판 수치 미확인 | VN · MKT | 일부 | [열기](../01-market-research/frontia-ranking-2026-12-10.md) |
| 041 | 프론티아 리뷰 | 정성 관찰 | VN · VIS | 전 | [열기](../01-market-research/frontia-review-insights.md) |
| 043 | 4개 시장 소재 수용성 | 대만 녹색(잠정) · 미국 노랑 · 일본 노랑(빨강 쪽). 미국은 AI 거부감이 큼 | MKT · IDOL | 일부 | [열기](../01-market-research/res-043-cross-market-acceptance.md) |
| 044 | 4개 시장 채널 · 광고비 | 한국은 쇼츠, 일본 여성은 LINE. 광고 단가 공식값 없음. 숏드라마 앱은 유료 광고로 큼(설치 73%) | MKT | 대조 | [열기](../01-market-research/res-044-channels-ad-costs.md) |
| 046 | 데뷔까지 시간 | 실제 서바이벌 10~12주 · 11~13화, 피날레→데뷔 39~109일. 데못죽은 1년 제한 | IDOL · TYC | 대조 | [열기](../01-market-research/res-046-time-to-debut.md) |
| 050 | 커스텀 vs 고정 주인공 | 비율 집계 없음(모름). 여성향 연애 게임은 이름을 바꿀 수 있는 쪽 | VN | 대조 | [열기](../01-market-research/res-050-custom-protagonist-survival.md) |
| 053 | 김준익 IP | 웹툰 → SNS · 음원 · 외전 · 웹게임 · 캐릭터톡 확장. 팬덤 · 상품성 갈등 레퍼런스 | IDOL · MKT | 대조 | [열기](../01-market-research/res-053-junik-ip.md) |
| 056 | 방송 서사 · 편집 · 합숙 | 무대 성적 · 방송 이미지 · 팬 충성 · 동료 신뢰는 따로 움직임 | IDOL | 대조 | [열기](../01-market-research/res-056-survival-narrative.md) |
| 062 | 직캠 · 순위 역전 · 총공 사례 | 직캠 → 순위를 보도가 연결한 사례 2건뿐. 역전 직전 장면 기록은 대부분 빔 | IDOL · MKT | 대조 | [열기](../01-market-research/res-062-p1-cases.md) |
| 069 | 복수 엔딩 팬덤 | 팬은 결말보다 인물로 모임. 반발은 선택이 결말에 반영 안 될 때 | VN | 대조 | [열기](../01-market-research/res-069-multi-ending-fandom.md) |
| 071 | 탈락자 팬덤 지속 | 탈락자 파생 그룹은 생김. 지속은 계약 구조가 정함 | IDOL | 대조 | [열기](../01-market-research/res-071-eliminated-fandom.md) |
| 072 | 다회차 동기 | 첫 엔딩 본 사람 약 절반이 전 루트. 가장 큰 이탈은 첫 엔딩 전 | VN | 대조 | [열기](../01-market-research/res-072-replay-motivation.md) |
| 078 | 서바이벌 첫 평가 · 등급 발표 | 첫 평가 최상위 등급 7~16%, 0명 사례 없음. 독자는 업계 고증을 칭찬 | IDOL | 전 | [열기](../01-market-research/res-078-survival-first-eval.md) |

## 5. C 낮음 (10)
| RES | 주제 | 한 줄 결론 | 골격 | 대조 | 문서 |
|---|---|---|---|---|---|
| 002 | 월간엔터 | 10만+ 다운로드 | TYC | 일부 | [열기](../01-market-research/market-landscape.md) |
| 003 | Idol Manager | Steam 리뷰 4,100 | TYC | 일부 | [열기](../01-market-research/market-landscape.md) |
| 038 | 해외 | 일본 비중 감소는 중국 희석 | MKT | 대조 | [열기](../01-market-research/res-038-overseas-market.md) |
| 047 | BL 시장 규모 | 공식 통계 없음. 4개 시장 모두 성장 쪽, 독자 여성 다수(비율 수치는 일본만) | MKT | 대조 | [열기](../01-market-research/res-047-bl-market-size.md) |
| 049 | 팀 서바이벌 · 전속계약 7년 | 팀 대항전 6~7팀 · 7~9주, 라운드 틀 비슷. 7년은 2009 표준약관 | IDOL | 대조 | [열기](../01-market-research/res-049-team-survival-contract.md) |
| 054 | 김준익 웹게임 | 팬 생활 자원 루프는 강점, 초기 목표 · 서사 긴장은 약함(1세션 탐색) | TYC | 대조 | [열기](../01-market-research/res-054-junik-webgame.md) |
| 055 | 서바이벌 규칙 추가 | 방송 일정 · 파트 · 투표 규칙 탐색 초안(Codex) | IDOL | 대조 | [열기](../01-market-research/res-055-survival-rules.md) |
| 061 | 제목 후보 겹침 | 상표는 확인 못 함(사람이 직접). 'DEBUT'는 같은 이름 앱 · 아이돌 게임 여럿 | OPS | 전 | [열기](../01-market-research/res-061-title-check.md) |
| 076 | 업적 · 배지 효과 | 수집 중(결론 없음) | TYC | 진행 | [열기](../01-market-research/res-076-effects-notes.md) |
| 077 | 아이돌 공개 스타일링 | 24인 패션 근거 222행(협찬/사복 구분) | VIS | 전 | [열기](../05-validation/res-ledger.md) |

## 6. 실행 전 · 직접 해야 하는 것
- RES-023 직접 경쟁 UX: 직접 체험 필요
- RES-026 숏폼→게임 실험: 실험으로만
- RES-028 제작 경제성: 직접 기록으로만

## 7. 빈칸 (조사로 못 채운 것)
| 빈칸 | 채우는 법 |
|---|---|
| 자연 유입 숏드라마 → 웹 전환율 | 직접 게시해 잼(RES-026) |
| 1인 제작 시간 · AI 원가 실측 | 직접 만들며 기록(RES-028) |
| 웹 단독 1회 결제 스토리 게임의 판매 수치 | 공개 자료 없음(070). 펀딩 · 사전 판매로 직접 확인 |
| 게임 본편 + AI 채팅 결합 과금 선례 | 없음(065) |
| 제목 상표 | 사람이 KIPRIS · USPTO · J-PlatPat에서 직접(061) |
| 원문 대조 전 RES(077 · 078 등) | 대조 후 결론에 씀 |
