# 확인 필요 — 관계 사양 이관
근거 범위: DEC-053~056 · 060 (관련 근거이며 신규 세부사항의 DEC 확정을 뜻하지 않음)
마지막 반영: 2026-12-11

이 문서는 개발 기준이 아닌 Claude 인계 목록이다. 이번 사용자 요청 범위는 Codex 관계 작업에서 확정된 내용을 옮기는 것에 한정된다. 전체 spec 지시서의 나머지 영역과 DEC-001~040 충돌 검토는 별도 작업으로 남긴다.

## 사용자 직접 승인 — DEC 등록 필요
| 항목 | 승인 내용 | 근거/처리 |
|---|---|---|
| 8축 상세 정의 | 멤버-매니저 4축, 멤버-멤버 3축, 로열 상세 정의 사용자 승인 | DEC-056의 축 정의와 일치. 상세 게임 효과는 별도 DEC 등록 필요. [원본](https://github.com/360-degree-parallax/debut/blob/codex/con05-relations/07-ideation/con-05-relations-axis-definitions.md), [로열 승인](https://github.com/360-degree-parallax/debut/blob/codex/con05-relations/07-ideation/con-05-relations-triggers.md) |
| 골든 듀오 | 콤비 높음 · 배틀 높음 = 골든 듀오. 나머지 아이돌 팬덤형: 라이벌(낮음·높음), 소울메이트(높음·낮음), 비즈니스(낮음·낮음) | 관련 DEC-056. 기존 §14-3 관계 유형명과 다름. [원본](https://github.com/360-degree-parallax/debut/blob/codex/con05-relations/07-ideation/con-05-relations-bands.md) |
| 로열 명칭 | 이탈 · 고민 · 유보 · 잔류 · 정착 | 관련 DEC-056. 5단계 직관형 선택. 수치 경계 별도 미정. |
| 부가 상태 | 기본 관계 유형에 가드/크랙 상태 결합 | 관련 DEC-056. 결합 방식 선호 확인; 개별 문구와 수치 경계는 가안. |
| 자연 변동률 | 아래 표 참조 | 사용자 “변동률 은 픽스”. DEC-056·059 관련, 아직 DEC 번호 없음. [승인 원본](https://github.com/360-degree-parallax/debut/blob/codex/con05-relations/07-ideation/con-05-relations-decay.md) |

## 자연 변동률 — 사용자 승인값 보존(DEC 등록 대기)
| 축 | 무접점 시작 기준 | 일당 변화(%p) | 자연 감소 하한 |
|---|---:|---:|---:|
| 라포 | 30일 | -0.10 | 50 |
| 케미 | 14일 | -0.20 | 30 |
| 가드 | 없음 | 0 | — |
| 하트 | 없음 | 0 | — |
| 콤비 | 21일 | -0.15 | 40 |
| 배틀 | 14일 | -0.30 | 0 |
| 크랙 | 없음 | 0 | — |
| 로열 | 없음 | 0 | — |
하한 이상에서만 자연 감소하고 하한 아래 값은 자동 상승하지 않는다. 게임 경과 일수 기준(공백기 포함), 내부 소수점 보존. 관련 DEC-056 · 059.

## 미정 / 가안 — 개발 사양 제외
| 항목 | 관련 DEC | 진행 원본 |
|---|---|---|
| 매니저 감정형 세부 명칭(유대·존중·애착·무관심) | 056 | 관계 bands |
| 관계 유형 50% 및 완충 45/55, 가드·크랙 30/70, 로열 20 단위 및 관계 단계 경계 | 056 | 관계 bands |
| 사건별 상승·하락량, 반복·극단 보정, 상호작용 수치 | 056 | 관계 triggers/interactions 및 대화 초안 |
| 관계 꼬리표 문턱·해제, 기억 태그 상세, 공통 초기값, 한줄평, 시뮬레이션 | 056 · 060 | 관계 지시서 및 후속 작업 |
| 하트 대상·개인 스토리 | 045 · 056 | 사용자 결정 대기 |
| 활동기·공백기 상세 | 059 | [공백기 지시서](../05-validation/codex-instruction-dec059-offseason-2026-12-11.md) |

관계 규칙 출처: [관계 지시서](../05-validation/codex-instruction-con05-2026-12-11.md), [인계](../05-validation/codex-handoff-con05-2026-12-11.md), [결정 기록](../06-decisions/decision-log.md). Claude가 DEC를 확정한 뒤 해당 항목을 05-relations.md에 반영한다.
