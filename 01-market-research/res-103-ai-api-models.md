# RES-103 AI 채팅 API 모델 목록 — 근거표

[RES-103 전체 관측 185행 · 연결 페이지 발췌 184행](../02-reference/observation-audit.csv)

## 1. 조사 범위
- 번호: RES-103 (Claude 발급) · 기준일: 2026-12-13 · 상태: **부분 완료(원문 대조 전)**
- 근거 CSV: [data/res-103-ai-api-models.csv](data/res-103-ai-api-models.csv) (185줄: A 162 · D 2 · U 21)
- 접속: 미국 쪽 공개 접속. 공식 가격 · 약관 · 문서 페이지(웹 가져오기 도구) + 웹 검색 2건. 로그인 · 가입 · 결제 없음. 요청은 하나씩.
- 겹치는 기존 조사: RES-066(Claude · GPT · Gemini 일부 가격, 같은 값 확인) · RES-015(Gemini API 약관).
- 목적: 한국 웹게임에서 캐릭터 대화(짧은 한국어, 메신저 길이)에 쓸 수 있는 AI 채팅 API 후보의 값 · 연령 · 학습 사용 · 한국 사용 가능 여부.

## 2. 핵심 판단

Gemini API 이용자는 18세 이상이어야 한다. 18세 미만을 대상으로 하거나 이들이 접근할 가능성이 높은 서비스에도 사용을 제한한다. 서비스의 대상과 실제 접근 가능성을 함께 검토한다. [공식 약관](https://ai.google.dev/gemini-api/terms)

Google Cloud의 Generative AI Services에도 18세 미만 대상 또는 접근 가능성이 높은 서비스에 대한 제한이 있다. Cloud로 경로를 바꾸는 것만으로 연령 조건이 해결되지 않는다. [공식 약관](https://cloud.google.com/terms/service-terms?hl=en)

Anthropic은 기본 토큰과 캐시 쓰기·읽기 단가를 구분한다. 모델과 입력 길이, 캐시 적중률을 기록한 뒤 비교한다. [공식 가격표](https://platform.claude.com/docs/en/about-claude/pricing)

OpenAI 가격표는 토큰 100만 개 단위의 단가와 긴 입력에 별도 요금이 적용되는 경우를 안내한다. 한 턴 비용은 실제 대화 이력과 출력 길이를 반영한다. [공식 가격표](https://developers.openai.com/api/docs/pricing)

예산은 실제 요청별 입력·출력과 캐시 사용량을 합산해 계산한다. 아래 조사 당시의 단가로 현재 후보의 수익성이나 한국어 품질을 결정하지 않는다.

## 3. 질문 · 가설 · 반박 증거 · 관련 RES
- 질문: 한국 웹게임 캐릭터 채팅에 쓸 수 있는 AI API는 무엇이고, 값 · 나이 규칙 · 학습 사용 · 한국 사용은 어떤가.
- 가설 · 반박 증거: 메인이 정한다(이 문서는 관찰만).
- 관련: RES-066 · RES-015.
- 포함: 제공사 공식 가격 · 약관 페이지. 제외: 로그인 필요 페이지, 벤치마크, 품질 평가.

## 4. 방법 · 표본
- 대상 제공사 13곳 (Google · Anthropic · OpenAI · Mistral · DeepSeek · Alibaba · xAI · Groq · Together · Naver · Upstage · LG · Kakao) / 185줄 / 재사용 가리킴 0줄(RES-066 값은 다시 읽어 같은지 확인, 줄 비고에 표시).
- 가격은 표준 티어, 배치 제외. 모델 이름은 공식 페이지 표기 그대로.
- 등급: 공식 페이지 · 약관 A. 제3자 가격 집계 D. 값을 못 읽은 것 U.
- 한계: 웹 가져오기 도구가 페이지를 작은 모델로 요약해 읽음. 원문 대조 전. Gemini 가격 페이지는 10만 자 뒤가 잘려 뒤쪽 모델 못 봄. 컨텍스트 창은 몇 곳만 페이지에 있음.
- 막힌 곳 · 못 읽은 곳(우회 안 함, 직접 확인):
  - Upstage 약관 https://www.upstage.ai/terms — HTTP 404
  - 네이버클라우드 CLOVA 요금 https://api.ncloud-docs.com/docs/clovastudio-billing — HTTP 404. 상품 페이지 https://www.ncloud.com/product/aiService/clovaStudio에는 요금 값 없음 → 직접 확인(콘솔 요금 계산기)
  - Mistral 약관 https://legal.mistral.ai/terms — 목록만 있고 본문 못 읽음
  - OpenAI 서비스 약관 https://openai.com/policies/service-terms/ — 나이 · 학습 문구 없음(Services Agreement에서 읽음)
  - Together https://www.together.ai/pricing · https://www.together.ai/models — Llama 추론 가격 못 찾음
  - Vertex AI 약관 https://cloud.google.com/terms/service-terms — 읽지 않음
  - LG EXAONE · Kakao Kanana 공식 가격표 — 못 찾음(웹 검색 요약만)

## 5. 관측 — 모델 비교표
단위: 달러/100만 토큰, 표준 티어. 관측일 2026-12-13. 줄마다 URL은 CSV. 「모름」 = 이번에 확인 못 함.

| 제공사 | 모델(공식 표기) | 입력 | 출력 | 캐시 | 컨텍스트 | 등급 |
|---|---|---|---|---|---|---|
| Google | Gemini 3.8 Flash | 0.75(2027-01-01부터 1.50) | 3.75(7.50) | 0.075(0.15) | 모름 | A |
| Google | Gemini 4 Carbon | 4.00 | 20.00 | 0.20 | 모름 | A |
| Google | Gemini 4 Argon (deprecated) | 4.00 | 20.00 | 0.20 | 모름 | A |
| Google | Gemini 4 Neon | 3.00 | 15.00 | 0.15 | 모름 | A |
| Google | Gemini 4 Hydrogen | 1.50 | 7.50 | 0.075 | 모름 | A |
| Google | Gemini 3.6 Flash | 0.75(1.50) | 3.75(7.50) | 0.075(0.15) | 모름 | A |
| Google | Gemini 3.5 Flash-Lite | 0.30 | 2.50 | 0.03 | 모름 | A |
| Google | Gemini 3.1 Flash-Lite | 0.25 | 1.50 | 0.025 | 모름 | A |
| Google | Gemini 2.5 Flash-Lite | 0.10 | 0.40 | 0.01 | 모름 | A |
| Anthropic | Claude Haiku 5.5 (프롬프트 10만 이하) | 0.10 | 0.50 | 0.01 | 모름 | A |
| Anthropic | Claude Sonnet 5.5 | 2 | 10 | 0.10 | 1M(문서 문구) | A |
| Anthropic | Claude Opus 5.5 | 4 | 20 | 0.20 | 1M | A |
| Anthropic | Claude Fable 5.2 | 8 | 40 | 0.20 | 1M | A |
| OpenAI | gpt-6-luna | 0.10 | 0.50 | 0.01 | 모름 | A |
| OpenAI | gpt-5.4-nano | 0.20 | 1.25 | 0.02 | 모름 | A |
| OpenAI | gpt-5.4-mini | 0.75 | 4.50 | 0.075 | 모름 | A |
| OpenAI | gpt-6.2-sol | 2.00 | 10.00 | 0.10 | 모름 | A |
| Mistral | Mistral Small 4 | 0.15 | 0.6 | 모름 | 모름 | A |
| Mistral | Mistral Large 4 | 0.7 | 2.1 | 모름 | 모름 | A |
| Mistral | Ministral 3 (8B) | 0.15 | 0.15 | 모름 | 모름 | A |
| DeepSeek | deepseek-flash (DeepSeek-V4.1-Flash-1017), 오프피크 / 피크 | 0.15 / 0.30 | 0.6 / 1.2 | 0.003 / 0.006 | 1M | A |
| DeepSeek | deepseek-v4-pro (DeepSeek-V4-Pro-0813), 오프피크 / 피크 | 0.66 / 1.32 | 1.98 / 3.96 | 0.022 / 0.044 | 1M | A |
| Alibaba | qwen3.7-flash (0~32K 구간) | 0.03 | 0.13 | 모름 | 모름(입력 구간 최대 1M) | A |
| Alibaba | qwen3.8-flash | 0.15 | 0.47 | 모름 | 모름 | A |
| Alibaba | qwen3.7-plus (0~256K) | 0.4 | 1.6 | 모름 | 모름 | A |
| Alibaba | qwen4-max | 1.5 | 4.5 | 모름 | 모름 | A |
| xAI | grok-4.3 (20만 미만) | 1.25 | 2.50 | 0.20 | 1M | A |
| xAI | grok-4.7 (20만 미만) | 2.00 | 6.00 | 0.50 | 500k | A |
| Groq(호스트) | llama-3.1-8b-instant · llama-3.3-70b-versatile | ContactSales | ContactSales | 모름 | 131,072 | A |
| Together(호스트) | Llama | 모름 | 모름 | 모름 | 모름 | U |
| Naver | HCX-005 · HCX-DASH-002 | 모름 | 모름 | 모름 | 128,000 · 32,000 | U(값) / A(창) |
| Upstage | Solar Pro 4 | 0.30 | 1.20 | 0.06 | 모름 | A |
| Upstage | Solar Mini 4.5 | 0.10 | 0.40 | 0.01 | 모름 | A |
| LG | K-EXAONE-236B-A23B | 0.60 | 1.00 | 모름 | 32.8K | D(집계 사이트) |
| Kakao | Kanana | 모름 | 모름 | 모름 | 모름 | U |

### 5-2. 나이 · 학습 사용 · 한국 사용 · 한국어
| 제공사 | 최소 나이 · 미성년자 | 학습 사용 | 한국 사용 | 한국어 지원 문구 |
|---|---|---|---|---|
| Google Gemini API | 18세 이상만. 18세 미만이 쓸 가능성이 높은 서비스의 일부로 쓰는 것도 금지(약관 원문) | 무료: 제품 개선에 씀, 사람이 읽을 수 있음. 유료: 안 씀 | 가능(지역 목록에 South Korea) | 모름 |
| Google Vertex AI | 모름(직접 확인: cloud.google.com/terms/service-terms) | 모름 | 모름 | 모름 |
| Anthropic | 상용 약관에 최소 나이 없음. 이용 정책: 18세 미만 = 미성년자, 미성년자가 직접 쓰는 제품은 별도 안내 · 법 준수 | 상용 약관: 고객 콘텐츠로 학습하지 않을 수 있음(may not train). API 무료 티어 없음 | 가능(지원 국가 목록) | 모름 |
| OpenAI | 최소 나이 숫자 없음. 고객은 보호자 동의 없이 미성년자가 쓰게 할 수 없음(3.3 c) | API 데이터는 학습에 안 씀(동의한 경우만 예외) | 가능(지원 국가 목록) | 모름 |
| Mistral | 모름 | 모름 | 모름 | 모름 |
| DeepSeek | 최소 나이 없음. 머리말: 18세 미만은 보호자와 함께 읽음 | 모름(약관에 없음) | 모름 | 모름 |
| Alibaba | 모름 | 모름 | 모름 | 모름 |
| xAI | 모름 | 모름 | 모름 | 모름 |
| Naver CLOVA | 모름 | 모름 | 모름(네이버클라우드 한국 서비스) | 「한국의 문화와 맥락을 가장 잘 이해하는 네이버의 생성형 AI」(회사 문구) |
| Upstage | 모름(약관 404) | 모름 | 모름 | 모름 |
| LG · Kakao | 모름 | 모름 | 모름 | 모름 |

## 6. 해석 · 대안 해석 · 반례 · 교란
- [계산] 대화 한 번 원가(인물 · 상태 4,000 캐시 + 최근 1,500 + 답 300 토큰, ₩1,450/$, 캐시 값이 없는 곳은 입력 값으로 계산):

| 모델 | 한 번 원가 |
|---|---|
| Upstage Solar Mini 4.5 | ₩0.4~1.0 |
| Claude Haiku 5.5 · GPT-6 Luna | ₩0.5~1.0 |
| DeepSeek Flash(피크) | ₩1.2~2.9 |
| Qwen3.8 Flash · Mistral Small 4 | 약 ₩1.5 |
| Upstage Solar Pro 4 | ₩1.5~2.9 |
| GPT-5.6 Luna | 약 ₩2.1 |
| Gemini 3.8 Flash(지금) | ₩3.7~7.6 |
| Grok 4.3 | ₩5.0~11.1 |
| Gemini 3.8 Flash(2027-01부터) · Gemini 4 Hydrogen | ₩7~15 |
| Claude Sonnet 5.5 | ₩9.3~20.3 |
| GPT-6.1 Terra | 약 ₩10 |
| Gemini 4 Carbon | ₩18.6~40.6 |

- [해석] **원가 차이는 사업을 바꾸지 않는다.** 무료 246장(DEC-146)을 다 써도 한 사람 한 달 원가는 작은 모델 ₩250 안팎, Gemini 3.8 Flash ₩900~1,900, 2027년 값으로 ₩1,800~3,700이다. 고를 때는 품질 · 약관을 먼저 본다.
- [해석] **Gemini는 미성년 조건이 가장 세다.** K-POP 팬 게임은 18세 미만이 쓸 가능성이 크다. 그래서 Gemini API를 쓰려면 AI 자유 대화를 18세 이상 잠금으로 묶어야 한다. Vertex AI 약관이 다른지는 모름.
- [해석] **OpenAI · Anthropic은 「보호자 동의 · 미성년 안전 장치」가 조건이다.** 숫자로 된 최소 나이는 없다. 열려 있다는 뜻이지 그냥 써도 된다는 뜻은 아니다. 미성년이 쓰면 안전 장치(성적 대화 차단 · AI 고지 · 휴식 알림, RES-045)는 어느 회사를 쓰든 필요하다.
- [해석] 국내 모델(Solar · HyperCLOVA X · EXAONE · Kanana)은 한국어에 강하다고 스스로 말하지만(회사 주장), 약관 · 값을 공개 페이지에서 거의 못 읽었다. 후보로는 Solar만 값이 확인됐다.
- [교란] 웹 도구가 페이지를 요약해 읽었고 원문 대조 전이다. 값은 표준 티어 · 짧은 프롬프트 기준이다.

## 7. 3C · Fit · Why not yet
- 우리 대화는 짧은 LINK 말투라서 큰 모델이 꼭 필요하지 않을 수 있다. 다만 캐릭터가 흔들리지 않는지가 핵심이다(V5 대화권 표는 상위 모델 3장 차감을 이미 두고 있음).
- 중계 서버에서 모델 하나만 바꾸게 만들면, 값이 오르거나 모델이 내려가도(Argon처럼) 게임은 그대로 둔다.
- Why not yet: 말투 시험 전이다. 미성년 처리(18세 잠금이냐 보호자 동의 · 안전 장치냐)가 정해지지 않았다.

## 8. DEBUT 결정 제안
- 사용자에게 고르게 함(2026-12-13): ① 시험할 후보 ② 미성년 처리 방식(AI 대화만 18세 이상 잠금 / 보호자 동의 + 안전 장치) — 고른 뒤 DEC로.

## 9. 다음 검증
- 모름 칸 채우기: Mistral · Qwen · xAI · DeepSeek(학습) 약관, Vertex AI 약관, Together Llama 가격, CLOVA 요금표, Upstage 약관.
- 원문 대조(다른 조사자가 핵심 숫자 · 약관 문구와 맞춤).

## 10. 한계 · 미확인 · 출처 · 변경 이력
- [한계] 도구 요약으로 읽음. Gemini 가격 페이지 뒷부분 잘림. 컨텍스트 창은 일부만. 한국어 품질은 이 조사 범위 밖(지원 문구만 봄).
- [한계] 가격은 2026-12-13 관측값이며 Gemini Flash 계열은 2027-01-01에 바뀜.
- 출처: CSV 각 줄의 source_url.
- 변경 이력: 2026-12-13 작성(근거표).
