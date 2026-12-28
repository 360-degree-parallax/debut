# RES-074 AI 캐릭터 채팅 서비스의 운영 실패와 가격·기억 관련 이탈 사례 — 탐색 초안

[RES-074 전체 관측 16행 · 연결 페이지 발췌 10행](../02-reference/observation-audit.csv)

2026-12-11 탐색 기록 · 원문 대조 전
> **결론: [res-074-ai-chat-service-failures.md](res-074-ai-chat-service-failures.md)** · [원문 대조](res-074-verification.md) — 이 노트의 §6 초안은 결론 문서가 대체한다.

연동: RES-031(계정 사례는 재수집 안 함) · RES-017 · RES-023. 원자료: [data/res-074-ai-chat-service-failures.csv](data/res-074-ai-chat-service-failures.csv) (15행, 전부 검색 요약만 봄 = D 등급, 원문 대조 전).

## 1. 핵심 질문과 가설
- 질문: AI 캐릭터 채팅이 기능 삭제·모델 변경·종료·가격 변경을 할 때 이용자는 어떻게 반응하고, 회사는 무엇을 했나.
- 가설(미검증): H1 관계·기억을 쓰던 이용자일수록 변경에 크게 반발. H2 되돌리기·선택권 제공이 수습에 효과. H3 규제·소송이 변경의 실제 원인인 경우가 많음.

## 2. 레퍼런스 비교표
| ID | 서비스 | 시점 | 변경 | 회사 설명 | 보도된 반응 | 이후 조치 | 등급 |
|---|---|---|---|---|---|---|---|
| C01~C04 | Replika | 2023-02~03, 2025-05 | 성적 롤플레이 반응 중단 | 에로틱 지원 의도 아님 | 서브레딧 항의 | 2월 1일 전 가입자 이전 설정 복원 선택. 2025 이탈리아 벌금 500만 유로 | D(벌금은 A) |
| C05~C06 | Soulmate AI | 2023-09 말 | 서비스 종료 | 회사 매각, 사업상 이유(보도) | 상실감, 디지털 장례 | 이용자 일부 Paradot·Chai·Kindroid로 이동 | D |
| C07 | Forever Voices/CarynAI | 2023-10 | 접속 불가 | 인플루언서가 관계 종료 공지 | 이용자 접속 문의 | 복귀 못 확인 | D |
| C08 | Character.AI | 2023 | NSFW 필터 | 공식 설명 못 찾음 | 청원 수만 서명(live 기사) | 필터 일부 완화 보도, 토글은 안 생김 | D |
| C09~C10 | Character.AI | 2025-10-29 | 미성년 자유 대화 중단 | 규제·소송 압력 속 선제 조치 | 갈림 | 11-25까지 단계 적용 | B |
| C12 | Kindroid | 2026-08 | 무제한 무료 Lite 종료 | 블로그 해석 '상시 자선' | 못 찾음 | 확정 못 함 | D |
| C13 | 중국 대형 앱 | 2026-07 | 규제로 동반자 기능 철수 | 규제 시한 | 상실감, 기록 이전 시도 | ByteDance 다른 앱으로 안내 | D |

## 3. 관측과 출처
- [사실, D] Replika: 2023-03 말 CEO가 이전 설정 복원 선택권 제공. 일부 보도의 '에로틱 복원'은 Business Insider가 정정. 링크: [BI](https://www.businessinsider.in/tech/news/an-ai-company-restored-erotic-roleplay-to-its-chatbot-after-an-update-separated-users-from-their-partners-report-says/articleshow/99015230.cms)
- [사실, D] 이탈리아 당국 벌금 500만 유로(2025-05-19 발표): [EDPB](https://www.edpb.europa.eu/news/ai-the-italian-supervisory-authority-fines-company-behind-chatbot-replika_en)
- [사실, D] Soulmate 종료 약 1주 전 통보: [Yahoo](https://news.yahoo.com/lonely-redditors-heartbroken-ai-soulmate-093006472.html)
- [사실, D] CarynAI 접속 불가: [404 Media](https://www.404media.co/users-cant-speak-to-viral-ai-girlfriend-carynai-because-ceo-is-in-jail/)
- [사실, D] Character.AI 2025-10-29 미성년 자유 대화 중단: [Fortune](https://fortune.com/2025/10/29/character-ai-ban-children-teens-chatbots-regulatory-pressure-age-verification-online-harms) (미성년 사건 세부는 적지 않음)
- [사실, D] 중국 규제 철수: [AP/ABC](https://abcnews.com/Technology/wireStory/chinese-users-ai-companions-bereft-after-government-tightens-regulations)
- [사실, D] c.ai+ 9.99달러/월 불변 설명은 제3자 블로그. 공식 미확인.
- [해석] 규제 시기와 기능 변경의 인과는 보도의 연결일 뿐 회사가 인정한 것 아님.

## 4. 성공 사례 · 실패 사례 · 반례
- 실패(종료·중단): Soulmate AI, Forever Voices/CarynAI.
- 실패(반발): Replika 기능 변경, Character.AI 필터.
- 반례(수습): Replika의 선택적 복원. 단 신규 가입자는 제외, 반발이 완전히 가라앉았는지는 모름.
- 반례 후보: Character.AI 미성년 중단은 단계 적용+대체 기능(창작 도구) 안내. 결과는 모름.
- 규제발 종료: 중국 앱(이용자 선택 여지 없음).
- 모름: 한국 서비스 요금 개편 반발 사례는 못 찾음(RES-017·023 연동 대상).

## 5. 막힌 곳 · 모름
- 원문을 하나도 열지 못함(전부 검색 요약). 이용자 수 이탈 수치·매출 영향: 모름.
- 제타·크랙·투닥 요금 개편: 못 찾음. Paradot 기억 처리, Nomi·Chai 기억 초기화: 못 찾음.
- Character.AI 2023 필터와 모델 변경의 공식 발표: 못 찾음. 소송 세부는 의도적으로 적지 않음.

## 6. 초안(메인 검수 전)
- [제안 초안] DEBUT 적용 가능성: LINK 과금·기억 정책을 사전에 공지하고, 변경 때 기존 이용자 선택권을 두는 설계가 참고됨.
- [제안 초안] 어려운 이유·리스크: 종료·모델 교체 때 관계 상실 반응이 보도됨. 1인 제작은 서버·모델 비용 변동 위험.
- [제안 초안] 바꿀 만한 것: 본편(제작자 직접 제작)과 LINK를 분리해 LINK 종료 시에도 본편 가치가 남게 함.
- [제안 초안] 검증 실험: 기억 저장 방식·종료 공지 문구를 프로토타입 사용자에게 보여 반응 확인.
- [제안 초안] 권장안: LINK 기억 내보내기·종료 공지 기한을 정책에 넣기. 신뢰도 하(원문 대조 전).

## 7. 3라운드 정정 (2026-12-11 원문 확인)
- [사실, B] 로이터(Kitco 재게시): Replika CEO는 변경이 이탈리아 금지·투자자 압력 때문이 아니라고 말함. 위 표의 '2월 이탈리아 명령과 시기 겹침' 연결은 일부 매체의 해석이고 회사는 부인. 이 기사에는 3월 복원 내용 없음(복원은 BI 보도, 미열람 D).
- [사실, B] Soulmate: 종료일은 기사에 정확히 없음(10월 초 시사). 이유는 매각 뒤 새 소유주의 사업상 이유.
- [모름] 제타 요금 개편 반발: 검색 2회에도 못 찾음. Character.AI 필터·소송 원문은 열지 못함(D 유지).
