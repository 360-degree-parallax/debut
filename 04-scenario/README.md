# 04-scenario 문서 지도

[첫 팀 108주 제작 예정 바이블](../04-scenario/first-team-108.md) · [주차별 제작 DB](../04-scenario/first-team-108.json) · 1~12주 배포 기준, 13~108주 제작 예정 144건

[집필 절차](../AGENT-WORKFLOWS.md#writing) · [원문 목록](../02-reference/README.md#집필할-때-읽는-순서) · [DAY 4 비교안](scenario-writing-bible.md)

DAY 4 아침은 [대본](../game/data/tutorial-scenes.json)의 `d4.morning`에서 시작한다. 목격담 B안은 이 경로의 기억에서 제외한다.

[DAY 7 검토 원고 · 다음 주에도 나오세요?](day7-draft.md) · [준희의 연습실 정기권](day7-ticket.svg)

[DAY 6 검토 원고 · 매니저님도 오세요?](day6-draft.md) · [DAY 5 검토 원고 · 태건아 너 벌써 팬 생겼다](day5-draft.md) · [DAY 2 확정 원고](day2-approved.md) · [미채택 시나리오 검수 기록](unused/README.md) · [소재별 판정 49건](unused/scenes.csv) · [채택 이력](unused/history.csv)

**2026-12-16** · 매니저 본편과 [출시 예정 사이드 기능 PROJECT : BLOOM](bloom-archive/side-content.md)을 구분한다. 블룸 폴더의 31개 원본은 삭제 대상에서 제외한다. 아래 표의 DEC 번호와 승인 표시는 해당 원안 작성 시점의 이력이다.

## 1. 매니저 본편 · 먼저 읽기
| 문서 | 무엇 | 근거 |
|---|---|---|
| [scenario-baseline-v2-manager](scenario-baseline-v2-manager.md) | **본편 기본 시나리오 v2 — 매니저판(신생 기획사 창업기)** | DEC-076 |
| [첫 담당 팀](first-team-character-bible.md) | 얼굴·체형·연습생 이력·개인별 서바이벌 경험 | 본편 캐릭터 기준 |
| [세계관과 고유명사](world-baseline.md) | 반타 그룹, SNS와 프로그램 팬덤의 구분 | 본편과 블룸의 공유 범위 |
| [season-continuity-baseline](season-continuity-baseline.md) | 시즌제 연속성 · 유저 플로우(S1은 v2로 바뀜) | 사용자 승인 2026-12-11 · DEC-076 |

### PROJECT : BLOOM · 사이드 기능 기획 원전

| 문서 | 당시 내용 | 근거 |
|---|---|---|
| [시나리오 원안](bloom-archive/scenario-baseline.md) | 연습생 시점과 서바이벌 구조 | [현재 적용 범위](bloom-archive/side-content.md) |
| [bloom-cast-v5-names-appearance-claude](bloom-archive/bloom-cast-v5-names-appearance-claude.md) | 24인 이름 · 외형 원칙 | DEC-035 · 036 |
| [bloom-class-uniform-system-v1](bloom-archive/bloom-class-uniform-system-v1.md) | 레벨 L1~L4 · 모노크롬 연습복 · 실버 견장 | 사용자 재픽스 · DEC-038 |
| [bloom-cast-uniform-styling-claude](bloom-archive/bloom-cast-uniform-styling-claude.md) | 연습복 착용 규칙 · 24인 조합 | DEC-038 |
| [bloom-first-assessment-ep1-claude](bloom-archive/bloom-first-assessment-ep1-claude.md) | EP1 첫 평가 · 24인 초기 레벨 | DEC-039 |
| [bloom-relationship-map-claude](bloom-archive/bloom-relationship-map-claude.md) §5 | 숙소 = 레벨방 | DEC-040(추첨방은 DEC-037, 입소 첫날만) |

## 2. PROJECT : BLOOM · 상세 설계와 가안
| 문서 | 무엇 | 상태 |
|---|---|---|
| [bloom-cast-v5-appearance-detail-claude](bloom-archive/bloom-cast-v5-appearance-detail-claude.md) · [feature-schema](bloom-archive/bloom-cast-v5-feature-schema-claude.md) | 24인 외형 상세 · 특징 스키마 | DEC-036 기준 상세 |
| [bloom-cast-19-sheets-claude](bloom-archive/bloom-cast-19-sheets-claude.md) | 추가 19인 인물 시트 | 가안 |
| [bloom-relationship-map-claude](bloom-archive/bloom-relationship-map-claude.md) | 관계도(핵심 5 · 19인 18쌍 · 나이 · 미스터리) | §5 외 가안 |
| [bloom-core5-review-claude-2026-12-11](bloom-archive/bloom-core5-review-claude-2026-12-11.md) | 핵심 5인 검토 | DEC-033 |
| [bloom-cast-fashion-taste-schema-claude](bloom-archive/bloom-cast-fashion-taste-schema-claude.md) | 24인 패션 · 취향(RES-077) | 가안 |
| [bloom-cast-uniform-signature-coordi-claude](bloom-archive/bloom-cast-uniform-signature-coordi-claude.md) | 24인 연습복 시그니처 코디 | 가안 |
| [bloom-class-uniform-review-claude](bloom-archive/bloom-class-uniform-review-claude.md) | 레벨 시스템 검토 의견 | 의견(원문 안 고침) |
| [bloom-survival-production-rules-v1](bloom-archive/bloom-survival-production-rules-v1.md) | 방송 · 경연 운영 v1(회차별 경연 · 탈락) | 상세 기획안, 탈락 주차 3·6·9 / 4·7·9 미정 |
| [bloom-survival-format-v02](bloom-archive/bloom-survival-format-v02.md) | 서바이벌 구조 v0.2 | 운영 v1의 바탕 |
| [bloom-growth-relationship-balance-v1](bloom-archive/bloom-growth-relationship-balance-v1.md) · [bloom-balance-simulation-v1.py](bloom-archive/bloom-balance-simulation-v1.py) | 성장 · 관계 밸런스와 시뮬레이션 | 가안 |
| [bloom-core-relationships-schema-v2](bloom-archive/bloom-core-relationships-schema-v2.md) | 관계 · 기억 데이터 스키마 | 가안 |
| [bloom-variable-roster-link-gameplay-draft](bloom-archive/bloom-variable-roster-link-gameplay-draft.md) | 변동 로스터 · LINK 게임플레이 | 초안 |
| [bloom-relationship-first-design-draft](bloom-archive/bloom-relationship-first-design-draft.md) | 관계 우선 설계 원칙 | 초안 |
| [bloom-playtest-and-ux-v1](bloom-archive/bloom-playtest-and-ux-v1.md) · [bloom-visual-ux-reference-draft](bloom-archive/bloom-visual-ux-reference-draft.md) | 플레이테스트 · 화면 UX · 시각 레퍼런스 | 초안 |
| [bloom-fandom-ecosystem-v1](bloom-archive/bloom-fandom-ecosystem-v1.md) · [bloom-format-and-fandom-terms-draft](bloom-archive/bloom-format-and-fandom-terms-draft.md) | 팬군 · 팬덤 용어 | 가안 |
| [bloom-training-wear-sdf-reference-draft](bloom-archive/bloom-training-wear-sdf-reference-draft.md) | 연습복 레퍼런스(SDF) | 참고 |

## 3. 통합 기준본 · 지운 옛 버전
- **[통합 기준본](../00-overview/current-baseline-2026-12-11.md)**: 전면 수정 전 스냅샷. 24인 통합표(이름 · 나이 · 시드 · 첫 평가 레벨 · 능력치) · 레벨 · 지급복 5종.
- 지운 옛 버전(2026-12-11, git 기록에 있음): 24인 V1 · 핵심 5인 V3 · V4 · 이름 아이데이션 · 시나리오 3C · 레퍼런스 이미지 전부(`visual-references/`).

## 4. 인계서 · 참고 자료
- 인계서: [패션 · 라이프스타일](bloom-archive/bloom-fashion-lifestyle-claude-handoff.md) · [주인공 미스터리](bloom-archive/bloom-protagonist-mystery-claude-handoff.md)(Codex → Claude, 미스터리 12화 구조는 아직 안 함)
- [kpop-fandom-naming-reference](kpop-fandom-naming-reference.md): 팬덤명 229행
- `data/`: 원자료

## 열린 결정
- 탈락 주차 3·6·9 / 4·7·9 · 이름 겹침(혁 셋 · 준 셋) · 주인공 원래 몸 이력(DEC-029)
