# 캐릭터챗 기억 시스템 — 조사 초안 (RES 번호 미발급)
2026-12-11 · Claude 번호 관리 대상 · Codex 창작 기획 / Claude 구현
> 번호: **RES-067 후속**(2026-12-11 Claude 장부 등록, 새 번호 없음 — 주제가 [RES-067](res-067-memory-persona-eval.md)과 겹침). **원문 대조 끝**(2026-12-11, 주장 21개: 확인 20 · 수정 1 · 강등 0 · 미확인 0) · [대조 결과](res-067-ext-chat-memory-verification.md) · [CSV](data/res-067-ext-chat-memory.csv)
> 대조로 고칠 점(본문은 Codex 원문 그대로 둠): ① 케이브덕 — 장기기억은 꺼지고 유저노트(사용자가 직접 쓰는 칸, 500→1,500자)에 합쳐짐. 자동 요약·캐릭터 상태는 메모리 탭에서 '볼 수' 있음. 사용자가 고칠 수 있는지는 원문에 없음. ② Character.AI Facts는 유료(c.ai+) 전용. ③ 크랙 참조 3→5는 월 19,900원 메모리 PRO · 스토리 챗 전용(공지 2026-10-13). ④ SillyTavern 벡터 검색은 World Info가 아니라 Data Bank(파일) 기능이고 기본 꺼짐. ⑤ creator 저장소(2026-12-11 Claude 확인): 캐릭터챗 런타임 기억 코드 없음. `claude/agent-memory`는 개발 에이전트 작업 기록. 다시 쓸 만한 것은 설정집의 키워드 로어북(`rough/src/app-setbook.js` 세계관 항목, 이름·키워드가 나오면 적용) — CANON 층 데이터 형태 참고용.

## 창작 목표
프블 LINK는 장문 역할극이 아니라, 12주 서바이벌에서 함께 경험한 사건을 기억하는 연습생 메신저. 기억량보다 정확성·인물별 관점·적절한 타이밍을 우선한다.

## 공개 레퍼런스
| 서비스 | 공식적으로 확인한 기능 | 프블 적용 |
|---|---|---|
| Character.AI | Story Memory, Facts, 사용자 핀, 기억 사용량 | 관계상 중요 장면 고정, 유저가 기억 확인/수정 |
| Kindroid | 백스토리/장기 기억/키워드 저널, 개인·글로벌·그룹 구분 | 개인 비밀, 공동 사건, 단톡방 기억 분리 |
| SillyTavern | 키워드 기반 World Info, 벡터 검색으로 관련 자료 삽입 | 세계관/인물별 설정 호출, 과거 사건 검색 |
| 크랙 | 장기 기억 검색 범위 확대, 참조 개수 3→5 | 검색 수와 정확도 실험 |
| 케이브덕 | 자동 요약, 캐릭터 상태, 유저노트 확인 | 기억 열람 및 오류 정정 UX |
| 프론티아 | 소울 채팅이 에피소드 기억을 이어받음, 주인공 노트 | 직접 경쟁 레퍼런스: 본편→LINK 세션 상태 연동 |

출처:
- https://blog.character.ai/memory/
- https://support.character.ai/hc/en-us/articles/24327914463003-Pinned-Memories
- https://kindroid.ai/v2/docs/memory/
- https://github.com/SillyTavern/SillyTavern-Docs/blob/main/Usage/worldinfo.md
- https://github.com/SillyTavern/SillyTavern-Docs/blob/main/Usage/Characters/data-bank.md
- https://crack.wrtn.ai/announcement/6acdb10299d29e44418bc657
- https://caveduck.io/ko/notice/373
- https://caveduck.io/ko/notice/515
- https://apps.apple.com/kr/app/id6748804238
- https://help.frontia.ai/ko/help/play/choose-protagonist
- https://arxiv.org/abs/2304.03442 (Generative Agents: 경험 기록, 회고, 동적 검색)
- https://proceedings.iclr.cc/paper_files/paper/2025/hash/d813d324dbf0598bbdc9c8e79740ed01-Abstract-Conference.html (LongMemEval: 정보 추출/세션간 추론/시간/갱신/모름)

공개 기능은 확인했으나 비공개 알고리즘이나 경쟁사 실제 회상 정확도는 확인하지 못함.

## 프블 기억 창작 규칙 제안
1. 정사 CANON: 작가가 확정한 인물 성격, 소속, 세계관. 채팅으로 덮어쓰기 불가.
2. 플레이 상태 RUN: 유저별 세이브, 주차, 순위, 팀 구성, 탈락, 관계 단계, 선택 및 사건 결과. 게임 엔진만 확정.
3. 인물별 사건 기억 EPISODIC: 누가 무엇을 목격/전해 들었는지, 출처 scene_id, 시간, 공개 범위, 감정적 해석. 같은 사건도 사람마다 다르게 기억.
4. 개인 상호작용 PRIVATE: 대화 중 알게 된 취향, 약속, 호칭, 중요한 발언. 현재 세이브+연습생 단위. 비밀은 다른 NPC에게 자동 전달 금지.
5. 현재 맥락 RECENT: 최근 대화와 미해결 화제. 필요할 때 오래된 기억을 검색.
6. 감정의 잔향 RELATION: 관계 단계와 사건에 따른 태도, 말투 변화, 갈등 및 회복. AI가 임의 수치 변경하지 않음.

예시(가상): EP04 연습실에서 유저가 A의 실수를 대신 설명함. A는 직접 경험한 사실 및 고마움/자존심 상함을 기억. B는 사건을 목격하지 않았다면 모름. 이후 EP08에 A가 도움을 받으면 그때 일을 자연스럽게 연상할 수 있으나 매번 되풀이하지 않는다. 재플레이에서 해당 행동을 하지 않았다면 기억이 섞이면 안 됨. 이전 약속 변경 시 원본과 최신 상태를 함께 보존. 기억에 없는 사실은 모른다고 답함.

## Claude 구현 인계
- 세이브·인물·장면·시점별 격리, 정보 열람 권한 필터 후 검색.
- 원본 이벤트/채팅과 파생 요약 분리. 요약은 원본 근거 ID 보존.
- 최신 사실 우선, 취소·변경된 약속을 무효화. 인물별 관점/추측을 정사와 분리.
- 고정 설정 + 현재 게임 상태 + 최근 대화 + 관련 기억만 주입. 캐시와 토큰 상한 실측.
- 메모리 수정/삭제, 사용자 핀, 삭제 후 검색 색인 반영. 모델 등급별 기억 정확성 기본 보장, 기억 필수 기능 추가 과금 보류.
- 테스트: 10/50/100/300턴 후 회상, 시즌 전환, 다회차 격리, 인물별 비밀 누출, 사실 갱신, 거짓 기억 유도, 감정 연속성, 응답 원가. 정사 위반/비밀 누출 0건을 출시 게이트로 설정(테스트 범위 내).

## creator 레포 확인
360-degree-parallax/creator의 main README는 webtoon 러프/콘티 툴. 캐릭터·세계관 보관함, @이름 호출, 설정집을 회차마다 재사용하는 구조는 확인. claude/agent-memory는 main과 분기된 개발 에이전트 기억/결정 기록 관련 브랜치(비교에서 docs/index.md, tools/plan.py, AGENTS.md 등 확인). 현재 조회 범위에서 캐릭터챗 런타임 기억 코드를 특정하지 못했으므로 구현 재사용 여부는 미검증. Claude가 정확한 경로/브랜치 확인 후 기존 코드와 요구사항 대조 필요.
- https://github.com/360-degree-parallax/creator/blob/main/README.md
- https://github.com/360-degree-parallax/creator/tree/claude/agent-memory

신규 RES 번호는 Claude가 예약한다. 본 초안은 번호 없는 조사이며 기술 구현은 아직 하지 않음.
