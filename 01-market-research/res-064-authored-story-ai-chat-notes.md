# RES-064 작가 집필형 스토리와 AI 채팅의 혼합 상품 구조와 소비자 반응 — 탐색 초안

[관측표](data/res-064-authored-story-ai-chat.csv) · [RES-064 전체 관측 24행 · 연결 페이지 발췌 16행](../02-reference/observation-audit.csv)

2026-12-11 탐색 기록 · 원문 대조 전
> **메인 결론과 원문 대조가 나왔습니다(2026-12-11): [결론](res-064-authored-story-ai-chat.md) · [대조](res-064-verification.md).** 아래는 수집 당시 노트이며 일부 값은 대조에서 고쳐졌습니다(CSV가 기준).

## 1. 핵심 질문과 가설
- 질문: 작가가 쓴 본편 + AI 채팅을 한 상품에 섞은 사례는 무엇이고, 소비자는 어떻게 반응했나.
- [가설] 본편은 고정하고 AI는 본편 뒤·옆(대화)에만 붙이는 구조가 가장 흔할 것.
- [가설] 반응은 "캐릭터와 더 말하고 싶다"(호평)와 "AI 글이 영혼 없다·제작진 가치 하락"(불만)으로 갈릴 것.
- 기존 연동(다시 모으지 않음): RES-023(직접 경쟁 UX) · RES-029(크랙·제타 포지셔닝·설치) · RES-051 · RES-017.

## 2. 레퍼런스 비교표
| 상품 | 본편(작가) | AI 부분 | 혼합 방식 | 반응 요약 | 근거 |
|---|---|---|---|---|---|
| 러브앤딥스페이스(CN) | 작가 스토리·가챠 | 4.0(2025-07-03) 뒤 남주가 이름을 부르는 음성 AI. 자유 채팅은 아직 없음(2025-12 말 기준 팬이 기다림) | 본편 안 이벤트·동반 모드에 AI 한 조각 | 일부 의미 있다고 말함. 팬이 외부 AI 앱으로 따로 채팅 | data CSV 참고 |
| Character.AI c.ai Series(US) | 인간 작가 대본·스토리 바이블, 10화 세로 영상 | 화마다 끝난 뒤 출연진과 채팅(성인만), 화면에 나온 것만 쓰는 전용 모델 | 본편 → 채팅(스포일러 제한) | 초기 인상: 표정 뻣뻣·대사 어색. 수치 없음 | data CSV 참고 |
| Where Winds Meet(CN/글로벌) | 작가 퀘스트·액션 | 일부 NPC가 AI 챗봇(게임 안 표시) | 본편 월드 안 NPC 대화 | 호평·혹평·남용 모두 있음 | data CSV 참고 |
| Hidden Door(US) | 라이선스 받은 세계관(IP) | AI 내레이터가 즉흥 진행 | 세계관·규칙 고정, 진행은 AI | 리뷰는 "레일이 있어서 매력", 출시 때 AI 반감 | data CSV 참고 |
| AI Dungeon(US) | 시작 설정(시드)만 사람 | 전부 AI | 혼합 아님(반례 성격) | 검열·운영 반발 | data CSV 참고 |
| 크랙·제타(KR) | 크랙: 작가 각본 대신 내가 비튼다 | 전부 AI | 혼합 아님 | RES-029 참고 | RES-029 |
| 포니(KR) | 작가 연재(주 1화) | 채팅형 | RES-016 참고 | RES-016 | RES-016 |
| Episode(US) | 작가 선택지 이야기 | AI 채팅 추가는 못 찾음 | — | — | data CSV 참고 |

## 3. 관측과 출처
- 러브앤딥스페이스 4.0(2025-07-03) 뒤 남주가 이름을 부르는 음성 AI. 자유 채팅 기능은 2025-12 말에도 대기 중이라는 팬 발언. 보도(kr-asia). 등급 C(WebFetch 요약본, 원문 대조 전). https://kr-asia.com/the-women-falling-in-love-with-ai-and-how-otome-game-makers-profit-from-it
- 같은 기사: 4.0 뒤 제작사가 퍼블리셔 수입 7위, 월 매출 33% 상승(AI 때문인지는 불명). 인과 아님.
- 다른 오토메 게임이 AI 채팅을 넣었다는 보도는 이 기사에 없음 [모름].
- Character.AI c.ai Series: 2026-07-09 보도, 3편, 편당 10화·2분 미만, 앞 8화 무료·뒤 2화 유료, 화 뒤 채팅(성인만). Digital Trends. 조회·구독·매출 수치 없음. https://www.digitaltrends.com/movies/character-ai-now-lets-you-watch-ai-microdrama-and-even-talk-to-the-cast/
- Where Winds Meet: 2025-11 Steam 출시 주, 사전 등록 1천만, 평가는 12시간 뒤 '복합적'에서 '대체로 긍정적'으로. AI NPC는 게임 안 표시, 피할 수 있음, Steam 소개엔 안 적힘. https://www.pcgamesn.com/where-winds-meet/reception-ai-chatbots
- 호평: 일부 플레이어가 AI 대화를 "가장 재미있었다"고 말함(전투는 별로라 함). 혹평: 필자는 "영혼 없다", 작가·미술가 가치 하락 우려, 미리보기에서 "구체적인데 공허한 말투". 평점 상승의 이유는 월드·전투 쪽이라고 기사가 적음(AI 효과 아님).
- 남용: PC Gamer·Kotaku 제목 수준 — 플레이어가 AI NPC에 성적·장난 입력을 넣고, 퀘스트 조건 우회도 보도됨. 스니펫 수준(D). https://www.pcgamer.com/games/rpg/wuxia-mmo-where-winds-meet-is-full-of-ai-chatbot-npcs-and-people-are-doing-all-the-standard-obscene-stuff-to-them-i-made-him-think-that-my-character-was-pregnant-with-his-child
- Hidden Door: 라이선스 받은 IP만 사용, 오래된 작품은 허가 없이. 내레이터가 마음대로 못 하게 하는 점이 매력이라는 평(The Verge 스니펫), 출시 때 반응이 차가웠고 CEO는 가치 문제라고 말함(Game Developer 스니펫). D. https://gamedeveloper.com/programming/hidden-door-ceo-ai-controversy-is-about-value-not-tech
- AI Dungeon: 2021 검열·운영자 열람 반발, Explore 삭제 불만. 시작 설정은 사람이 씀. 스니펫 D. https://www.vice.com/en/article/text-adventure-game-community-in-chaos-over-moderators-reading-their-erotica
- Episode: AI 채팅 추가 사례는 검색에서 못 찾음.

## 4. 성공 사례 · 실패 사례 · 반례
- 성공(조건부): 러브앤딥스페이스 — 본편이 이미 크고, AI는 음성 한 조각. AI 단독 효과는 분리 불가.
- 성공 신호(약함): Where Winds Meet 일부 호평. 단 평점 상승 원인은 AI가 아님(기사 자체 서술).
- 반례/불만: "영혼 없음", 제작자 가치 하락, 남용(성적·우회). 호평과 혹평이 한 게임에서 동시에 나옴.
- 반례(AI만 있는 구조): AI Dungeon 운영 반발 — 혼합 아님, 참고만.
- 실패 사례(AI 채팅을 붙였다가 접은 것): 못 찾음.
- 정량(전환·결제·리텐션)은 이 조사에서 못 얻음.

## 5. 막힌 곳 · 모름
- The Verge 원문은 WebFetch 거부 → 스니펫만. 러브앤딥스페이스 AI 채팅 공식 여부, Chapters·Replika 스토리·연애 게임 AI 추가 사례는 시간 부족으로 못 봄.
- 모든 소비자 반응이 기사 속 발언·스니펫이라 대표성 모름. 실제 상품 체험 안 함.
- 수치(결제 전환·채팅 이용률) 전부 [모름].

## 6. 초안(메인 검수 전)
- [제안 초안] 적용 가능성: 본편 고정 + 화 뒤·일상 대화에만 AI(Character.AI c.ai Series, 러브앤딥스페이스 음성 구조)가 DEBUT 전제와 같은 방향.
- [제안 초안] 리스크: AI 문장이 "영혼 없다"는 반응, 남용·검열 문제. 24명 전원에게 일관된 말투 유지가 부담.
- [제안 초안] 바꿀 만한 것: 채팅이 본편 스포일러를 말하지 않게 "본 것만 아는" 범위 제한(c.ai Series 방식)을 기획에 넣을지 검토.
- [제안 초안] 검증 실험: 본편 한 화 뒤 채팅 유무 A/B로 다음 화 진입·결제 비교, 이탈 사유 인터뷰.
- [제안 초안] 권장안: 본편 우선·채팅 후속, 신뢰도 하(수치 없음, 스니펫 위주).

## 7. 2라운드 추가(2026-12-11)
- 네이버웹툰 캐릭터챗(KR, 원작 웹툰 + AI 채팅): 2024-06 시작, 1년 뒤 누적 메시지 1억 건·접속자 약 350만, 2025-05 기준 메시지의 41%가 유료(디지털데일리 원문 확인, B). 불만은 기사에 없음 [모름]. 카카오페이지 AI 채팅 반응은 못 찾음.
- Character.AI c.ai Series: 원문 확인(날짜·편수·유무료 구조 B). 스포일러 제한은 기사도 reportedly라 C 유지.
- 못 연 것: 러브앤딥스페이스(kr-asia)·Where Winds Meet(PCGamesN) 2차 확인, Hidden Door·AI Dungeon 원문은 이번엔 안 열어 등급 그대로.
- 접은 실패 사례: 연애·스토리 게임은 못 찾음. 가까운 것은 GTA5 NPC 대화 모드 삭제·JWE3 AI 초상화 철회(혼합 상품 아님, D).
- 3라운드(2026-12-11): 러브앤딥스페이스 음성 AI·팬 대기(36Kr 2025-12-24)·Where Winds Meet(PCGamesN)·AI Dungeon(Vice 2021-04-30) 원문 확인 → B. Hidden Door 공식 페이지는 안 열어 D 유지. 네이버웹툰 추가 보도는 못 찾음.
