# DEBUT 첫 7일 플레이 경험 설계 — Claude 구현 인계
2026-12-12 KST | Codex 제안, 미확정 | 기준 main f7d36755a8c1918b8ac3c11d30cf4249f8d7d7ac
선행: 05-validation/codex-playtest-ux-code-improvements-2026-12-12.md
목표: 신규 시스템을 늘리지 않고 실제 선택→판정→반응→후속 선택→성장 기록을 첫 7일에 체험. DAY 1~3 직접 플레이 근거, DAY 4~7은 코드 검토 후 재설계 제안(실측 아님). 개인 고정 관계 보류, 잠재력·기질·화법·관계 원수치 비공개, 8→5 선발/질문 3회/오전·오후 2슬롯 유지.

## 1. 현행 해금과 변경 범위
rules.opening.unlocks: 0=DAY1 선발, 1=DAY2 queue, 2=DAY3 approach, 3=DAY4 reroll/incident(정식 LINK), 4=DAY5 social(그룹/관계/SNS), 5=DAY6 street/audition/released(빈자리만). 6=DAY7 report. skipTips 유지. DAY7 아침 buildWeekReport는 DAY1~6 범위이며 신임 공식 유지. 첫 평가 day27(DAY28), 기준 본업 평균 41(가안), 데뷔 day83.
현재 opening.json days의 DAY4 단톡 문장은 정식 social 해금보다 하루 이르고 DAY7 '내일은 첫 주 보고' 문장도 실제 보고일과 어긋남. 표시 문구 수정 후보. 날짜가 아닌 실제 unlock/phase/report 기준으로 표시.
튜토리얼 해금으로 결과 사건 저장·관찰을 막지 않는다. 정식 LINK/SNS 해금 전은 사내 기록/업무 결과로만 보여준다. 미해금 기간의 사건을 실제로 공개되지 않은 팬 게시물로 소급 생성하지 않는다.

## 2. 날짜별 경험 계약
| DAY | 핵심 | 아침/선택 | 그날 결과 | 다음 날 기대 |
|---|---|---|---|---|
| 1 | 소유욕 | 프롤로그/회사명, 8명 카드, 면접 3회, 5명 확정 | 5인 단체 카드, 첫 인사, 선발 결과와 프로필 | 첫 연습에서 능력 확인 |
| 2 | 발견 | 실제 현재 능력/상태, 첫 카드/고정 연습/휴식 선택(기본 방식만) | 실제 결과와 상위 성장 1~2개, 위험이면 사내 기록 | 자신의 팀 강점·약점 |
| 3 | 전략 | 접근 방식 비교(확률/공개 비용/기대 효과/정성적 관계 영향) | 방식 차이에 따른 결과 | 새로운 방식 해금 목표 |
| 4 | 애착 | 정식 LINK, reroll, 대응 기능 해금; 결과 기반 답변 가능 메시지 우선 | 대화 선택→기존 효과/실제 약속 기록 | 약속/후속 카드 또는 새로운 기회 |
| 5 | 조합 | social 및 관계 탭; 실제 조합 기록 비교 | 관계 변화 및 단체/개인 반응 | 특정 조합 성장 또는 위기 관리 |
| 6 | 외부 반응 | 실제 공개 활동이 있을 때 PULSE/BUZZ, 없으면 업계 소식/연습 기록; 보충 캐스팅은 빈자리만 | 팬 반응/성과/정산 또는 사내 기록 | 첫 주 보고 |
| 7 | 성취 | 기존 대표 보고(아침, DAY1~6), 실제 성장/훈련/상태/잔고/성과 | 대표 기존 반응과 신임, 월말 기준과 남은 기간 | 월말 평가까지 육성 목표 |
날짜별 고정 성공, 특정 멤버의 문제/팬/관계 유형/보상 강제 발생 금지. 같은 사용자 선택에 같은 seed는 재현 가능해야 함. 안내 건너뛰기는 UI 안내와 기존 해금만 변화시켜야 하며 추가 보상 금지.

## 3. 화면/정보 설계
DAY1 Selection (ui/Opening.tsx, opening.css): ID 기반 캐릭터 이미지 manifest 검증, 8인 목록에서 선발/해제 독립 CTA, 선택된 5인 트레이, 면접 질문 전체 잔여 3회 고정. 현재 실력/포텐 노출 금지. 확정 후 실제 선택 5인의 카드/첫날 인사, 중복 확정 방지. DAY2 이후 실제 공개 능력을 보여주되 hidden ceiling 절대 노출 금지.
오늘(DayHand.tsx, StatusBar.tsx): 상단 평가명·D-day/공개 본업 평균과 기준·잔고/기력, 인물 5명의 상태 스트립, 실제 업무 결과 기반 최우선 경고 최대 2개, 오전/오후 슬롯 독립, 카드 정보→비교→확정. 실행 중 타임라인·인물·관찰 문구, 밤 결과 전후치/사건 링크; 불필요한 클릭 감소. 기존 내부 스크롤/하단 5탭 유지, 320~1363px 검수.
LINK(Chat.tsx): 첫 정식 응답 가능 연락은 실제 결과 우선. 메시지에는 원인/발신자/시점을 일치시켜야 하며, 답변 없으면 무조건 실패로 처리하지 말고 기존 기대 유형과 기한 준수.
수첩(App.tsx/Profile.tsx): 멤버 카드, 공개 능력 7개, 주간 성장, 현행 타입 분류, 관찰 사실. 관계 3그룹 분리 및 10쌍 비교. 임계 미달 유형을 튜토리얼 보상으로 지급 금지.
보고(Opening.tsx WeekBook, opening.ts buildWeekReport): 실제 weekCounts와 상태, 신임 계산 유지. 선택 시점의 공개 스킬 baseline 저장 또는 복구 가능한 실제 기록 사용; baseline 없는 이전 세이브는 '기록 없음', 현재치로 전후 변화 조작 금지. DAY7 목표 기준과 D-day는 checkpoint에서 읽을 것. 기존 날짜와 보고를 변경하지 않음.

## 4. 실제 선택 차별화(현행 데이터에 기반)
taskChance / resolveTask / checkSpec 공용, previewTask는 읽기 전용. 다음 값은 data/tasks.json 가안이며 새로운 밸런스가 아님.
- train_joint order: mod+5, grow dance, always m.guard+0.5. free: mod-5, grow dance, always pair.combi+0.5. pairing: mod+15, coach2 필요, weakest. 화면: 순서 지정=성공 가능성 높음/일방적 지시 부담, 자율=낮은 확률/협업 촉진. 가드/콤비 원수치 숨김.
- sched_coord notify +10 always guard+1; consult 0 minutes+30, rapport/chemi +0.5; backup +15 coord2, motivation+3. hand.ts 고정 240분 슬롯에서는 원본 task minutes가 실제 슬롯 길이에 반영되지 않을 수 있으므로 실제 소모가 아닌 +30분을 UI에 확정적으로 표시 금지. 일반 모드와 슬롯 모드 preview를 분리 검증.
- pr_fan live 0; qna +10 scale .8/추가 기력 -2; letter +15 scale .6; concept +5 plan1 scale1.4. 성공 확률만 아니라 기대 보상 폭/기력/잠금 효과 표시(숨김 지표 영향은 정성).
- train_solo vocal/dance/rap은 각 축 지정, weak coach2 mod+10 scale1.3 weakest. 고정 practice는 팀 성장/피로, 개인 휴식은 회복/다른 멤버 불만 위험. 실제 effects에서 계산.
확률 정확도: 판정 직전에 조건 변화로 값이 달라질 수 있음 안내. 기본 방식 자동 선택도 사전 예측. UI 반복 미리보기는 상태·RNG 소비 금지. hidden-derived 성장 예상은 실제 숨김 포텐 역산 불가능한 정성 띠 또는 공개 효과만.

## 5. 이벤트 인과관계 최소 구현 계약
기존 ResultCard, GameEvent.id, FeedSignal, memory, ChatThread 재사용 우선. 공통 이벤트 참조 sourceEventId, day, members, task, actualGrade, publicOutcomeTag, eligibleChannel, resolved/expiry 필요시만 별도 타입. 원인 데이터는 onTask에서 결과가 확정된 후 기록(현재 chatAfterSlot은 pushCard 이전이므로 호출 순서/인자 설계 검토). UI에서 원인 추측으로 추가 이벤트 생성 금지.
우선 3개 연결 트랙: A 연습 성공/실패, B 공개 활동 대실패/성공, C 합동 연습 성공/마찰. 아래는 예시 문구이며 실제 인물 설정/결과가 아니다.
A train_solo/train_variety 실패: 사내 기록 '막힌 부분을 다시 확인할 필요가 있다'; 정식 LINK 활성 시 대상 DM '아까 연습 때 제가 좀 못했죠?' → 위로/원인 질문/재연습 약속(실제 약속 기록과 일정 카드 가능할 때만). 성공은 감사/성장 관찰. 실패마다 새로운 위기 만들지 않는다.
B pr_fan 대실패: 말이 잘려 돈 실제 결과에만 사내 모니터링 → 해금된 경우 기존 feedOnTask/press 시스템 → LINK에서 멤버 심정 또는 업무 대응 → pr_monitor/pr_statement 가능 조건 확인. P0에서는 후속 카드가 실제 존재하는 경우만 링크; 없다면 후보 가안. 미해금 기간은 실제 사내 리스크만 저장, 해금 뒤 관련성이 남은 경우 후속 업무. 공개 활동 성공은 실제 썸네일/피드 반응이 생성된 때만 보여줌.
C train_joint 성공: 실제 호흡 언급 → 관계 스냅샷/두 멤버 단톡(해금 시); 실패: 실제 파트 갈등/언성 등 대응, crack/guard 원수치 노출 금지. 원인이 해결되어 있으면 갈등 카드 중복 생성 금지.
후속 규칙 후보: 첫 주 하루 최소 1개 응답 가능한 연락 후보를 실제 결과/관찰에서 우선, 기존 quota/답변 상한과 중복되지 않게. DAY4 이후만. 실패가 없으면 성공/관찰/일상 고민으로 대체. 1 이벤트당 각 채널 최대 한 번, 해금/세이브/탭 방문으로 중복 금지. 후속 배정은 기존 손패 최대 5/일 2장(첫 3장), 마감/우선순위 준수; 즉시 필수 대응은 기존 incident 슬롯 로직. 단순 메시지 응답에 행동 보상 이중 지급 금지.

## 6. 화면별 길이/연출
- 기본 루틴: 한 줄 관찰, 실제 판정과 상위 성장 1~2개, 자세히 펼침. 결과 놓치지 않게.
- 첫 선발/첫 업무/첫 DM/첫 외부 반응/첫 보고: 각 최초 1회만 강조 연출. 해당 사건 없으면 강제 연출 없음.
- 진행 중 현재 멤버/활동/관찰, 빠르게 넘김은 기존 시간 정책과 조정 필요; 플레이어가 애니메이션을 스킵해도 엔진 판정/효과는 동일.
- 첫 주 보고는 유저가 본업 평균/기준을 확인하고 목표를 이해하게 한다. 새 퀘스트, 업적 재화, 강제 목표 또는 새 스탯을 추가하지 않는다.

## 7. 코드 작업 순서 / 검수
P0a UI/preview: opening.ts/Opening.tsx, tasks.ts, hand.ts, DayHand.tsx, StatusBar.tsx. 8→5, 질문 3, hidden allowlist, preview purity/동일 checkSpec/actual slot time, 선택 취소 및 복귀.
P0b 인과관계: game.ts onTask, chat.ts, feed.ts, memory.ts, hand.ts. 이벤트 ID 유지, 중복 방지, 소셜 미해금 기록, 실패 경로/성공 경로 각각 검증. 저장·로드, skipTips, DAY6 빈자리 없음/있음, 선택 중 탭 변경, 업무 중 시각화 스킵.
P0c 보고/시각화: opening.ts WeekReport, WeekBook, Profile.tsx, App.tsx. 기존 신임 점수 동일, DAY7 정확히 한 번, baseline 없는 기존 세이브 호환, 성장 0의 거짓 연출 없음. 최초/반복 구분. DAY1~7 2개 이상의 시드로 실제 플레이, 이후 sim 비교.
구체 수용 기준: (1) 선발 카드에서 실제 5명 기억 가능하도록 각 인물 이미지/이름 일관; (2) DAY2 첫 선택 전 확률 및 비용 인지; (3) 서로 다른 방식의 실제 효과를 설명 가능; (4) DAY4~6 실제 사건 하나가 최소 다른 한 화면의 관련 반응과 연결(해금 상태 준수); (5) DAY7 실제 전후 성장/대표 반응/다음 목표; (6) 숨김 수치 노출 없음·기존 sim 회귀. 체감 목표이며 유저 검증 필요. 매 코드 커밋 전 npm run check. 이번 문서만 저장하며 코드 수정/테스트 실행 없음. main/Claude 브랜치 변경 없음.
