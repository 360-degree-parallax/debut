# 레퍼런스 DB 스키마 (2026-12-10, 사용자 확정)

[레퍼런스별 대조표](../02-reference/reference-audit.csv)의 REF로 대상을 찾고 [관측값 표](../02-reference/observation-audit.csv)의 관측 ID와 카드의 `ev`를 맞춘다. `g`는 수집 당시 등급이며 재열람 결과와 별개다.

목표: **레퍼런스 하나 = 한 행.** 그 레퍼런스에서 나온 요소를 칸으로 나눠, 작품·게임·쇼끼리 같은 칸을 나란히 비교한다(planning 사례 DB와 같은 방식). 숫자 한 줄(관측값)은 칸 아래 **근거**로 붙는다.

## 파일
| 파일 | 내용 | 누가 고침 |
|---|---|---|
| `research-db/refs/index.csv` | 레퍼런스 목록: ref_id · 표준 이름 · 다른 이름(관측값 entity와 정확히 같은 문자열) · 종류 · 주요 여부 | 원본 |
| `research-db/refs/cards/*.jsonl` | 레퍼런스 칸(한 줄 = 한 레퍼런스) | 원본 |
| `research-db/taxonomy.json` | 칸 값 목록. 여기 있는 값만 씀 | 원본 |
| `01-market-research/data/*.csv` | 관측값(근거) | 원본 |
| `research-db/research-db.json` | 위를 합친 것 | 생성(`build.py`) |

## 칸 (모든 칸을 둠. 모르면 "모름", 해당 없으면 "해당 없음")
칸 하나는 `{"v": 값, "g": 등급, "ev": [관측값 id…], "note": 한계}`. 값이 목록 칸이면 `v`가 배열. 근거 관측값이 없으면 `ev`는 빈 배열이고 `g`는 문서 근거 등급 또는 "U".

### A. 기본
| 칸 id | 이름 | 값 |
|---|---|---|
| `name` `aliases` `type` | 이름 · 다른 이름 · 종류 | index.csv |
| `genre` | 장르 | taxonomy.genre (여러 개) |
| `markets` `platforms` | 시장 · 플랫폼 | taxonomy.market / 글 |
| `released` `status` | 출시·방영 시기 · 상태 | YYYY(-MM) · taxonomy.status |
| `summary` | 한 줄 요약 | 글 |
| `why` | 왜 봤나(우리 질문) | 글 |

### B. 이야기·포맷 (작품·게임·쇼·AI 서비스)
| 칸 id | 이름 | 값 |
|---|---|---|
| `start_format` | 출발 포맷 | taxonomy.start_format (여러 개) |
| `protagonist_who` `protagonist_custom` `protagonist_gender` `pov` | 주인공 누구 · 고정/커스텀 · 성별 · 시점 | taxonomy |
| `goal` | 첫 목표 | 글 |
| `time_limit` | 시한 | 글(예: 12주, 6주, 없음) |
| `failure` | 실패 처리 | taxonomy.failure |
| `cast_size` `cast_shape` `cast_ages` | 주요 인물 수 · 모양 · 나이 | 숫자 · taxonomy.cast_shape · 글 |
| `relation` `intensity` | 관계 문법 · 수위 | taxonomy (relation 여러 개) |
| `loop` | 핵심 루프 | 글(턴 단위 · 능력치 · 일정) |
| `structure` | 이야기 구조 | 글(정사/개인 층 · 멀티 엔딩 · 외전 · 시즌) |
| `late_game` | 후반·데뷔 뒤 | taxonomy.late_game (여러 개) |
| `hook` | 첫 장면 훅 | 글 |

### C. 사업
| 칸 id | 이름 | 값 |
|---|---|---|
| `bm` | 과금 모델 | taxonomy.bm (여러 개) |
| `price` | 가격 | 글(첫 결제 · 한 이야기 값 · 통화) |
| `free_scope` | 무료 범위 | 글 |
| `ai_use` | AI 사용 | taxonomy.ai_use (여러 개) + note에 공개 여부 |
| `channels` | 채널 | taxonomy.channel (여러 개) |

### D. 성과·반응
| 칸 id | 이름 | 값 |
|---|---|---|
| `scale` | 규모 | 목록: `{metric, value, unit, date, g, ev}` |
| `likes` | 좋아하는 점 | 글 목록(리뷰·후기 주제, 개수 있으면 함께) |
| `complaints` | 불만 | 글 목록 |

### E. 판단 ([해석], 메인이 검수)
| 칸 id | 이름 | 값 |
|---|---|---|
| `take` | 가져올 것 | 글 목록 |
| `avoid` | 피할 것 | 글 목록 |
| `links` | 연결 | DEC · CST · SCN · CON · FND id 목록 |
| `gaps` | 빈칸(모르는 것) | 글 목록 |

## 규칙
- 칸은 관측값과 조사 문서에 있는 것만 채운다. 지어내지 않는다. 일반 지식으로 채운 칸은 `g`를 "D", `note`에 "일반 지식, 출처 미확인".
- 법·제도·통계·플랫폼은 B칸을 "해당 없음"으로 둔다.
- 주요 레퍼런스(index.csv main=Y)만 칸을 다 채우고, 나머지는 A칸(기본)만 둔다. 나머지는 사용자가 요청할 때 채운다.

## 재조사한 원문을 수정할 때

[원문 관측표](../01-market-research/data/source-current.csv)의 관측 ID로 [카드](refs/cards/current.jsonl)와 [대조표](../02-reference/reference-audit.csv)를 연결한다. 예전 수치가 공개 소개에서 사라졌다면 남아 있는 문구로 뒷받침할 수 있는 설명만 쓴다. 작품이나 서비스가 다른 경우 새 대상 이름과 자료의 적용 범위를 명시한다.

관측표와 카드를 수정한 뒤 `python3 research-db/build.py`와 `python3 check_docs.py`를 차례로 실행한다. 검사는 파일 간 일치 여부를 확인한다. 원문이 바뀌었는지는 링크의 해당 단락에서 확인한다.
