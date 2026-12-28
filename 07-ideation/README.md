# 07 아이데이션 — 데이터 구조·라벨링 설계

**현행 대조**　[자유 대화 보류 DEC-243](../06-decisions/decision-log.md)

> 2026-12-11: 기본 시나리오·콘셉트 확정. 본편 기준은 [시나리오 v2 — 매니저판](../04-scenario/scenario-baseline-v2-manager.md)(DEC-076)을 우선하며, 세부 제품 기획은 별도.

작성: Claude, 2026-12-10. 상태: **적용 중(2026-12-10)** — 사용자가 제품 기획(아이데이션) 시작을 정함. §7은 기본값(OPP 둠 · 점수 5개 · 콘셉트 2~3개)으로 진행하고 바꿀 수 있음. 확정 골격은 [DEC-017](../06-decisions/decision-log.md), 순서는 DEC-018(시장조사 마무리 → 아이데이션).
목적: 시장조사(RES)처럼 아이데이션도 **번호·근거·상태가 붙은 데이터**로 쌓는다. 아이디어마다 "어떤 조사 근거에서 나왔고, 골격의 어느 칸을 풀며, 어떤 위험을 안고, 무엇으로 검증하나"를 따라갈 수 있게 한다.

## 1. 흐름 (근거 사슬)
```
RES 조사 ─▶ FND 근거 카드 ─▶ OPP 기회 ─▶ IDEA(PROD·GTM·SCN) ─▶ CON 콘셉트 안 ─▶ EXP 검증 ─▶ DEC 결정
```
- 모든 항목은 바로 위 단계 ID를 1개 이상 단다. 근거 없는 아이디어는 `근거: 없음(직관)`으로 표시하고 지우지 않는다.
- 위로 거슬러 올라가면 원문 URL까지 닿아야 한다(FND → RES → 출처).

## 2. ID 체계
| 접두 | 뜻 | 형식 | 예 | 파일 | 새로/기존 |
|---|---|---|---|---|---|
| RES | 시장조사 | RES-001 | RES-032 | 01-market-research/ | 기존 |
| **CST** | 설계 제약: 조사에서 나온 지켜야 할 조건(H 필수 · S 강한 신호) | CST-H01 | CST-H01 | constraints.md | **새로** |
| **FND** | 근거 카드: RES에서 뽑은 사실 1개 | FND-0001 | FND-0001 | data/findings.csv | **새로** |
| **OPP** | 기회·문제 정의("어떻게 하면 ~할까") | OPP-001 | OPP-001 | data/opportunities.csv | **새로** |
| PROD | 제품 아이디어(VN·타이쿤·채팅·상품) | PROD-001 | PROD-006 | data/ideas.csv | 기존 번호 이어 씀 |
| GTM | 마케팅·유입 아이디어 | GTM-001 | GTM-009 | data/ideas.csv | 기존 번호 이어 씀 |
| SCN | 시나리오 아이디어 — **2026-12-10 사용자 지시로 SCN-001~021 전부 삭제**(git 기록에만 남음). 확정 시나리오는 [04-scenario/bloom-archive/scenario-baseline.md](../04-scenario/bloom-archive/scenario-baseline.md) | — | — | — | 발급 중단 |
| **CON** | 콘셉트 안: 아이디어 묶음 하나 | CON-01 | CON-01 | data/concepts.csv + con-NN.md | **새로** |
| EXP | 검증 가설·실험 | EXP-001 | EXP-015 | 05-validation/hypothesis-backlog.md | 기존 |
| DEC | 결정 | DEC-001 | DEC-019 | 06-decisions/decision-log.md | 기존 |

- 번호 발급은 RES와 같이 Claude가 [장부](../05-validation/res-ledger.md)에서 한다(아래 「다음 번호」 표를 장부에 추가).
- 기존 PROD-001~005 · GTM-001~008 는 지우지 않고 ideas.csv로 옮기며 상태를 「후보(옛)」로 둔다.

## 3. 라벨 (분류 값)
값은 여기 적힌 것만 쓴다. 새 값이 필요하면 이 표에 먼저 추가한다.

**골격 칸 `skeleton`** — DEC-017을 6칸으로 쪼갬
| 값 | 뜻 |
|---|---|
| VIS | 2.5D 미형 조형(얼굴 일관성·스타일 정도·연출) |
| MKT | 숏드라마 형태 오가닉·페이드 마케팅 |
| IDOL | 아이돌 주제·세계관·그룹 |
| VN | 비주얼노벨(서사·선택·회차) |
| TYC | 타이쿤 요소(육성·경영·수치) |
| CHAT | AI 채팅 |
| BM | 상품·가격·결제(골격 밖이지만 모든 칸과 엮임) |

**퍼널 단계 `funnel`**: 발견 · 클릭 · 첫 경험 · 몰입 · 첫 결제 · 반복 결제 · 재방문 · 확산 · 이탈
**고객 동기 `motive`** (RES-032 코딩과 같음): 관계 · 서사 · 소유 · 성취
**위험 `risk`**: 원가(AI·제작) · 제작 부담(1인) · 권리·법(RES-015) · 반발(RES-011) · 결제 불만(RES-032) · 운영 지속(RES-031) · 일관성(얼굴·설정·상태값)
**근거 등급 `evidence_grade`**: A · B · C · D · U ([품질 기준](../05-validation/research-quality-standard.md) §2)
**숫자 종류 `value_type`**: 관측 · 보도 · 추정 · 계산 · 자기보고 · 회사주장
**방향 `direction`**: 지지 · 반대 · 중립(빈칸 알림)
**확정과의 관계 `fixed_link`**: DEC-017 · DEC-014(여성향) · DEC-010(독립 웹) · DEC-011(1인·생성 AI) · DEC-004(데못죽 레퍼런스) · 없음

**상태 `status`**
| 단계 | 값 |
|---|---|
| FND | 초안 → 대조됨(출처 RES가 원문 대조 완료) |
| OPP | 열림 · 합침 · 닫힘 |
| IDEA | 후보 · 후보(옛) · 검토 · 채택 · 보류 · 기각 |
| CON | 안 · 비교 중 · 선택 · 기각 |

## 4. 파일과 칸
모두 UTF-8 CSV, 헤더 1줄, 없는 값은 `NA`, 여러 값은 `;`로 잇는다.

### data/findings.csv (근거 카드)
`fnd_id,res_id,statement,metric,value,unit,denominator,evidence_grade,value_type,verified,direction,skeleton,funnel,motive,risk,source_url,note`
- `statement`: 한 문장 사실. 해석은 넣지 않는다.
- `verified`: 출처 RES의 원문 대조 결과(확인·수정 반영·미확인·대조 전).
- 한 RES에서 결정에 쓰일 만한 사실만 뽑는다(대략 RES당 3~8개).

### data/opportunities.csv (기회)
`opp_id,question,fnd_ids,skeleton,funnel,motive,priority,status,note`
- `priority`: 높음 · 중 · 낮음(Claude 판단, 근거 강도 × 골격 핵심 여부).
- `question`: "어떻게 하면 ~할까" 한 문장. 예: 육성(성취)은 결제 동기로 약하다(FND) → "어떻게 하면 타이쿤 요소가 관계·서사 결제로 이어질까".

### data/ideas.csv (아이디어)
`idea_id,title,summary,opp_ids,fnd_ids,skeleton,funnel,motive,risk,fixed_link,score_evidence,score_fit,score_solo,score_cost,score_diff,status,note`
점수(1~5, 주관 표시):
- `score_evidence` 근거 강도(FND 등급·개수)
- `score_fit` 확정 골격·여성향과 맞는 정도
- `score_solo` 1인·생성 AI로 만들 수 있는 정도
- `score_cost` 시작자당 AI·운영 원가 부담(5 = 낮음)
- `score_diff` 경쟁작(포니·유월·프론티아·LADS 등)과 다른 정도
합계는 정렬용일 뿐 결정이 아니다.

### data/concepts.csv + con-NN.md (콘셉트 안)
`con_id,name,one_liner,idea_ids,skeleton_cover,target,core_fantasy,player_role,core_loop,first_product,main_risks,exp_ids,status`
- `skeleton_cover`: 6칸(VIS·MKT·IDOL·VN·TYC·CHAT)을 각각 어떤 IDEA로 채웠는지. 빈칸이 있으면 콘셉트 아님.
- 설명 문서: 비교 단계에서는 concepts.md (지움 — git 기록) 한 장에 모아 비교하고, 고른 안만 con-NN.md로 나눈다(타깃 · 판타지 · 루프 · 첫 상품 · 숏드라마 훅 · 위험 · 검증 실험).

## 5. 진행 순서 (제안)
1. **FND 뽑기**: 원문 대조가 끝난 RES부터 근거 카드로 옮긴다(대조 전 RES는 `verified=대조 전`).
2. **OPP 만들기**: 골격 6칸 × 퍼널 단계별로 기회를 묶는다.
3. **IDEA 내기**: 칸마다 여러 안. 기존 PROD·GTM·SCN 옮겨 오기.
4. **CON 묶기**: 2~3개 콘셉트 안으로 조합해 비교. 먼저 [설계 제약](constraints.md)으로 거른다(필수 CST-H를 어기면 콘셉트 아님).
5. **고르기**: 사용자 선택 → DEC. 고른 안의 검증은 EXP로.

## 6. 예시 (형식 확인용, 실제 데이터 아님 — FND만 실제 조사에서 뽑음)
| fnd_id | res_id | statement | grade | value_type | verified | direction | skeleton | motive |
|---|---|---|---|---|---|---|---|---|
| FND-0001 | RES-032 | 결제 낱말이 든 App Store 리뷰 500건 중 성취(육성)를 결제 동기로 말한 리뷰는 19건 | C | 계산 | 확인(동기 코딩 일치 65%) | 반대 | TYC;BM | 성취 |
| FND-0002 | RES-032 | 숏드라마 앱 리뷰 100건 중 환불 불만 31건, 자동결제·해지 불만 29건 | C | 계산 | 확인(불만은 하한, 코딩 일치 27.5%) | 중립 | MKT;BM | NA |
| FND-0003 | RES-042 | 프론티아 글로벌판 실사 여성 인기 월간 1위는 아이돌물이고 남성 목록에는 없음 | A | 관측 | 대조 전 | 지지 | IDOL | 관계 |
| FND-0004 | RES-034 | 숏폼→외부 유료 전환 수치가 공개된 사례는 모두 유료 광고 주장이고, 자연 유입 전환 수치는 없음 | B | 회사주장 | 확인 | 중립 | MKT | NA |
| FND-0005 | RES-038 | 여성향 로맨스 게임 글로벌 매출 중 일본 비중 69%→34%는 중국 성장에 따른 희석이며 일본 금액은 거의 그대로 | B | 추정 | 확인 | 중립 | NA | NA |

```
OPP-001 (예시) 어떻게 하면 타이쿤(육성) 요소가 관계·서사 결제로 이어질까?  ← FND-0001
PROD-006 (예시) 육성 결과가 멤버와의 관계 장면을 여는 열쇠가 되고, 결제는 그 장면의 외전 단건  ← OPP-001 · skeleton TYC;VN;BM
```

## 7. 정할 것 (사용자) — 지금은 기본값으로 진행
- 이 구조로 갈지, 단계를 줄일지(예: OPP 없이 FND → IDEA).
- 점수 5개 기준을 그대로 쓸지.
- 콘셉트 안을 몇 개까지 비교할지(제안: 2~3개).
