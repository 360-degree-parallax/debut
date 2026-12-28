# DEBUT 오리지널 배경음

## 98년식 FM 음원 (2026-12-24, DEC-260) — 지금 소리
배경음 21곡 · 장면용 편곡 16개 · 징글 14개 · 효과음 52개는 모두 [retro.py](../../../07-ideation/bgm-renewal/retro.py)로 다시 뽑은 FM 합성음이다. 아래 목록의 **악보 · BPM · 길이 · 표본 수 · 음량 · 파일 이름은 그대로**이고 악기 이름만 옛것이다. 옛 PC 사운드 칩의 4연산자 FM과 사각파, 잡음을 흉내 냈고 녹음 음원은 쓰지 않는다. 관객 소리와 감정 보이스는 바꾸지 않았다.

- 다시 뽑기: `BGM_WORK=작업폴더 python3 retro.py song`(곡) · `jingle` · `sfx` · `install`(게임에 넣기). 악보를 고치려면 tracks*.py · jingles.py · sfx*.py를 고친 뒤 다시 뽑는다.
- 권리: 배경음 · 징글 · 효과음에 외부 음원 없음. 표기할 것은 관객 소리(CC0)뿐이다.

## 목록과 악보 (2026-12-24, DEC-245 · 250 · 251)
배경음 21곡(졸업곡 1 · 생일곡 4 포함) + 장면용 편곡 16개 + 징글 14개 + 효과음 52개 + 관객 소리 7개. 아래의 옛 기록과 다르면 이 절이 맞다. 옛 배경음 30곡과 옛 징글 14개는 모두 바뀌거나 빠졌다.

악보 · 연주 · 믹싱 원본은 1차 6곡 [tracks.py](../../../07-ideation/bgm-renewal/tracks.py)(타이틀 악보는 같은 폴더 render.py), 2차 10곡 [tracks2.py](../../../07-ideation/bgm-renewal/tracks2.py). 까닭은 [기획](../../../07-ideation/bgm-renewal/README.md). 모두 −17.2 LUFS, ogg Opus 96 kbps + mp3 128 kbps, 전체 구간 반복. 원본과 ogg는 44.1 kHz 표본 수가 같다.

| 파일 | 악기 | BPM | 초 | 표본 수 | LRA |
|---|---|---:|---:|---:|---:|
| title | Salamander V3 + VSCO 2 CE 바이올린 · 비올라 · 첼로 | 70 | 126.09 | 5560374 | 8.5 |
| home | Upright Piano KW + 콘트라베이스 피치카토 + 기타(가운데만) | 96 | 100.94 | 4451312 | 5.5 |
| rest | Upright Piano KW + 콘트라베이스 피치카토 + 기타 | 88 | 87.91 | 3876676 | 5.0 |
| night | Upright Piano KW | 60 | 114.85 | 5064936 | 6.6 |
| call | Upright Piano KW | 72 | 95.45 | 4209365 | 5.8 |
| report | Upright Piano KW + 콘트라베이스 · 바이올린 피치카토 | 108 | 89.34 | 3939698 | 5.5 |
| practice | Upright Piano KW + 일렉 베이스 + 전자 드럼 | 112 | 103.02 | 4543352 | 5.7 |
| stage | Salamander V3 + VSCO 2 CE 현악 + 일렉 기타 · 베이스 + 전자 드럼 | 124 | 116.24 | 5126265 | 4.3 |
| meeting | Upright Piano KW + 일렉 베이스 + 마림바 + 셰이커 · 스네어 | 100 | 96.23 | 4243588 | 5.3 |
| field | Upright Piano KW + 나일론 기타 + 일렉 베이스 + 셰이커 · 스네어 | 104 | 92.53 | 4080373 | 5.5 |
| tense | Salamander V3 + 현악, 선율 없음 | 66 | 117.60 | 5186324 | 8.4 |
| evaluation | Salamander V3 + 현악 | 72 | 108.87 | 4801341 | 8.2 |
| theme-seungjae | Upright Piano KW + 마림바 + 일렉 베이스 | 104 | 92.68 | 4086994 | 6.6 |
| theme-taegeon | Upright Piano KW + 나일론 기타 | 78 | 99.99 | 4409387 | 6.6 |
| theme-doha | Upright Piano KW + 클라리넷 | 72 | 108.87 | 4801341 | 5.9 |
| theme-junhee | Upright Piano KW + 일렉 기타 · 베이스 + 셰이커 · 스네어 | 116 | 82.95 | 3658265 | 5.5 |
| graduation | Salamander V3 + 현악 + 마림바 · 나일론 기타 · 클라리넷 · 일렉 기타 · 베이스 + 약한 드럼 | 80 | 170.09 | 7501013 | 8.1 |
| birthday-seungjae · taegeon · doha · junhee | 업라이트 + 나일론 기타 · 베이스 · 가벼운 드럼, 가운데 네 마디는 멤버 악기(마림바 · 나일론 기타 · 클라리넷 · 일렉 기타) | 100 | 77.10 | 3400019 | 6.0 |

### 장면용 편곡 16개 (`mood/`, 2026-12-24)
생일곡 네 곡의 `-thin`은 자정, `-warm`은 저녁에 쓴다([`src/ui/birthday-sound.ts`](../../src/ui/birthday-sound.ts)). 멤버 테마 네 곡의 `-thin`(피아노만, 고백과 다툼)과 `-warm`(현악을 더함, 화해). 악보와 연주 시각이 원곡과 같아 길이가 표본까지 같고, 게임은 듣던 자리에서 갈아탄다([`src/ui/bgm.ts`](../../src/ui/bgm.ts) `tintBgm`, 언제 바뀌는지는 `scene-tint.ts`). ogg 64 kbps · mp3 96 kbps. 원본 [tracks3.py](../../../07-ideation/bgm-renewal/tracks3.py)(졸업곡 포함).

### 관객 소리 7개 (`crowd/`, 2026-12-24)
small · mid · big(공연장 크기) · win(1위 순간) · call(앙코르 박수) · warm(인사) · few(빈자리). 실제 군중 녹음만 겹쳐 만들었고 합성음은 없다. 모두 −16 LUFS, 자리마다의 크기 차이는 [`src/ui/crowd-map.ts`](../../src/ui/crowd-map.ts). 원본 [crowd.py](../../../07-ideation/bgm-renewal/crowd.py).
재료: [Red Library: Crowds](https://archive.org/details/Red_Library_Crowds_Applause)(USC 영화학교 · Sunset Editorial Collection, archive.org 표기 CC0 1.0). 쓴 녹음: R02-05 · 08 · 09 · 10 · 14, R05-16, R07-07 · 29 · 42, R08-26 · 28 · 38 · 54, R21-35.

### 징글 14개
원본은 [jingles.py](../../../07-ideation/bgm-renewal/jingles.py). −16 LUFS, ogg Opus 64 kbps + mp3 96 kbps. 이름과 울리는 순간은 예전 그대로이고([`src/ui/jingle-map.ts`](../../src/ui/jingle-map.ts)), 길이는 예전과 거의 같거나 짧다(첫 무대 연출이 징글 시각을 초로 맞춰 둠).

- 그랜드 + 현(필요하면 밴드): debut-fanfare 4.8초 · first-place 5.3 · comeback 4.4 · eval-reveal 4.9 · chapter 4.9 · memory 5.5 · suspense 4.6
- 업라이트(기타 · 피치카토 · 마림바 조금): day-start 4.0 · day-end 6.1 · week-start 4.4 · contract 4.2 · small-win 2.9 · soft-fail 3.7 · news 3.2

### 효과음 52개
묶음 파일 `sfx/s-sfx`(좌우 소리, ogg Opus 96 kbps · mp3 128 kbps, 55초)를 [`data/sfx.json`](../../data/sfx.json) 자리표대로 잘라 재생한다([`src/ui/sfx.ts`](../../src/ui/sfx.ts)). 원본은 SNS 4종(수신 셋과 보냄)이 [sfx.py](../../../07-ideation/bgm-renewal/sfx.py), 나머지 44종이 [sfx2.py](../../../07-ideation/bgm-renewal/sfx2.py): 소리를 고친 뒤 `sfx2.py 이름`, 이어서 `sfx2.py sprite`. 재료는 Upright Piano KW, VSCO 2 CE의 마림바 · 타악, Kenney의 Interface Sounds · UI SFX Set(모두 CC0)과 직접 합성한 소리.

- 길게 남는 높은 종소리 없음(반짝임은 0.04초짜리 작은 음). 묶음을 못 받으면 예전 합성음이 대신 난다. 박수 · 환호 합성음은 부르는 곳이 없고, 관객 소리가 그 자리를 맡는다. 멤버 소리 표식 4개(signT01 · T02 · T03 · T20)는 멤버 테마의 첫 두세 음.
- 크기: 틱 −36 · 조작 −31 · 결과 −26 · 사건 −23.5 · 큰 순간 −20 LUFS(400ms 최대, 배경음 −17.2와 같은 자). 좌우로 넓힌 25종은 좌우를 합쳐 폰으로 낼 때의 크기로 맞춘다(`sfx2.py`의 `PH`: 결과 −25.5 · 사건 −23.5 · 성공과 돈 −22.5 · 대성공과 1위 −18). 폰 스피커를 흉내 낸 띠별 비교에서 HOME이 큰 순간에도 10dB 이상 위로 나온다.

### 장면마다 어느 곡인가
기본 상황은 [`src/ui/bgm.ts`](../../src/ui/bgm.ts) `situationOf`, 전체 화면 장면은 [`data/bgm.json`](../../data/bgm.json) `scenes`(자리표). 까닭은 [기획 §6-1](../../../07-ideation/bgm-renewal/README.md).

권리(DEC-260 전까지의 소리, 지금은 해당 없음): Salamander V3 = CC BY 3.0(Alexander Holm, 표기 필수). [Upright Piano KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html) · [Spanish Classical Guitar](http://freepats.zenvoid.org/Guitar/acoustic-guitar.html) · [VSCO 2 CE](https://versilian-studios.com/vsco-community/) · [Finger Bass YR](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-bass.html) · [Electric Guitar FSBS](https://freepats.zenvoid.org/ElectricGuitar/clean-electric-guitar.html) · [Synthesizer Percussion](https://freepats.zenvoid.org/Percussion/electric-percussion.html) = CC0. 

뺀 곡 14개: rival-stage · busking · cafe-jazz · strategy · empty-hall · encore · morning-studio · bench-bossa · stair-comedy · deadline · late-message · rainy-dorm · rooftop-sunset · first-audition(git 기록에 있음).

---

# 옛 기록

2026-12-13 · 전곡 신규 작곡 · 44.1 kHz 스테레오 MP3 · 전체 구간 반복

| # | 파일 | 곡명 | BPM | 초 |
|---|---|---|---:|---:|
| 01 | title.mp3 | 아직 이름이 없던 날 | 82 | 93.66 |
| 02 | home.mp3 | 일신기획의 아침 | 103 | 111.84 |
| 03 | practice.mp3 | 다섯 여섯 일곱 여덟 | 124 | 92.90 |
| 04 | rest.mp3 | 아이스 네 잔 | 87 | 99.31 |
| 05 | field.mp3 | 창가 쪽 한 자리 | 113 | 101.95 |
| 06 | meeting.mp3 | 지금 손 든 사람 | 122 | 94.43 |
| 07 | report.mp3 | 영수증 뒷면 | 96 | 80.00 |
| 08 | night.mp3 | 막차가 끊긴 다음 | 66 | 87.27 |
| 09 | call.mp3 | 끊지 말고 잠깐만 | 74 | 103.78 |
| 10 | tense.mp3 | 삭제된 게시물 | 113 | 101.95 |
| 11 | evaluation.mp3 | 문 너머의 카운트 | 92 | 93.91 |
| 12 | stage.mp3 | 네 이름을 부르는 밤 | 132 | 87.27 |

옛 12곡(지금은 모두 바뀜)의 피아노 음원은 Alexander Holm의 [Salamander Grand Piano](https://tonejs.github.io/audio/salamander/) 샘플을 리샘플링하고 믹싱했다. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). 합주에는 Frank Wen과 기여자들의 FluidR3 GM을 사용했다.

타이틀 첫 네 마디의 선율은 리허설과 무대에서 같은 조성으로 다시 나온다. 전환은 700ms, 기본 음량은 25%다. 게임에는 레퍼런스 OST 녹음이 들어가지 않는다.

## ogg (2026-12-13 추가)
- 곡마다 `.ogg`(Opus 64 kbps 스테레오)를 mp3에서 만들어 둠. ogg를 재생할 수 있는 브라우저는 ogg를 먼저 받음(한 곡 약 0.9 MB, mp3의 약 절반) — 못 하면 mp3.
- 이음새 없는 반복 지점: [`data/bgm.json`](../../data/bgm.json) `loops`에 곡 길이(표본 수, 44.1 kHz)를 적어 둠. mp3를 디코드한 길이와 같음.

## 추가 14곡 (2026-12-14)
- 규칙 작곡기로 새로 만든 곡. 악기는 FluidR3 GM(피아노 포함). 44.1 kHz 스테레오, MP3 128 kbps + ogg(Opus 64 kbps), 음량은 기존 곡과 같은 -17.2 LUFS, 전체 구간 반복.
- 분위기 · 편성 · 빠르기만 일상 비주얼 노벨 게임 음악(2005년 작품 OST 등)을 참고했고, 선율 · 화음 진행은 모두 새로 씀. 레퍼런스 녹음은 들어가지 않음.
- 쓰는 법: [`data/bgm.json`](../../data/bgm.json) `map`에서 상황마다 맨 앞 곡이 기본, 날짜마다 다음 후보로 돌려 씀(하루 안에서는 같은 곡).

| 파일 | 곡명 | 상황 | BPM | 초 |
|---|---|---|---:|---:|
| morning-studio.mp3 | 연습실 불 켜는 시간 | home | 104 | 110.77 |
| bench-bossa.mp3 | 편의점 앞 벤치 | rest | 90 | 85.33 |
| stair-comedy.mp3 | 소동은 늘 계단에서 | rest | 132 | 116.36 |
| rooftop-sunset.mp3 | 노을 진 옥상 | night | 72 | 106.67 |
| empty-hall.mp3 | 아무도 없는 복도 | tense | 80 | 96.00 |
| rainy-dorm.mp3 | 비 오는 숙소 | night | 66 | 116.36 |
| rival-stage.mp3 | 라이벌의 무대 | practice | 144 | 106.67 |
| deadline.mp3 | 마감 세 시간 전 | report | 120 | 96.00 |
| cafe-jazz.mp3 | 단골 카페의 오후 | field | 96 | 80.00 |
| first-audition.mp3 | 기억 속 첫 오디션 | call | 76 | 101.05 |
| strategy.mp3 | 작전 회의 | meeting | 110 | 104.73 |
| encore.mp3 | 앵콜 | stage | 128 | 120.00 |
| late-message.mp3 | 새벽 두 시의 메시지 | night | 64 | 120.00 |
| busking.mp3 | 거리 공연 | field | 112 | 102.86 |

## 용량 줄임 (2026-12-14)
- 전 곡을 ogg(Opus 48 kbps 스테레오)와 mp3(96 kbps, ogg를 못 트는 브라우저용)로 다시 만듦. 추가 14곡은 원본 wav에서, 기존 12곡은 기존 mp3에서. 오디오 폴더 66MB → 약 48MB.
- 조용한 곡 7개(night · rainy-dorm · late-message · rooftop-sunset · empty-hall · first-audition · call)는 ogg 32 kbps · mp3 80 kbps(잔잔해서 차이가 잘 안 들림). 오디오 폴더 약 44MB.
- 반복 지점(`loops` 표본 수)은 다시 만든 ogg · mp3를 디코드한 길이와 같음을 확인함.

## 멤버 테마 · 징글 (2026-12-14)
- 사용자가 들어 보고 고른 것만 넣음(`debut-demo`는 넣지 않음). 모두 규칙 작곡기로 새로 만든 곡, 레퍼런스 녹음 없음. 44.1 kHz 스테레오 원본 wav → ogg(Opus) + mp3.
- 폴더로 나눔: 멤버 테마는 `audio/` 바로 아래(다른 곡과 같은 방식, [`data/bgm.json`](../../data/bgm.json) `map`의 `member-*` 상황), 징글은 `audio/jingle/`에 둔다. 징글은 `jingle.ts`가 재생한다.
- 반복 지점: 멤버 테마는 원본 표본 수와 ogg · mp3를 44.1 kHz로 디코드한 표본 수가 ±1 안에서 같음을 확인함(아래 표). 재생은 `<audio loop>` 스트리밍이라 `loops`는 곡 목록 확인용.

### 멤버 테마 4곡 (반복 · ogg Opus 48 kbps + mp3 96 kbps · -17.2 LUFS)
| 파일 | 곡명 | 멤버(id) | BPM | 초 | 표본 수 원본 / ogg / mp3 |
|---|---|---|---:|---:|---|
| theme-seungjae | 렌즈 너머 | 표승재 T01 | 88 | 87.27 | 3848727 / 3848728 / 3848727 |
| theme-taegeon | 여덟 박자 앞에서 | 진태건 T02 | 96 | 80.00 | 3528000 / 3528000 / 3528000 |
| theme-doha | 컷 소리 다음 | 남도하 T03 | 84 | 91.43 | 4032000 / 4032001 / 4032000 |
| theme-junhee | 첫 소절은 제가요 | 안준희 T20 | 126 | 91.43 | 4032000 / 4032001 / 4032000 |
- 어디서 나나: 그 멤버 프로필 카드(`Profile.tsx`)와, 줄에 나오는 멤버가 그 한 명뿐인 대본 장면(`TutScene.tsx`, 첫날 정해 둔 곡이 있는 장면은 그대로). 닫으면 앞 곡으로 돌아감(`enterIntroMusic`이 겹쳐 들어가도 되도록 쌓아 둠).

### 징글 14개 (한 번 · ogg 48 kbps + mp3 96 kbps · -16 LUFS · `audio/jingle/j-이름`)
- 나오는 동안 배경음을 약 -8 dB 낮춤([`config/rules.json`](../../config/rules.json) `sound`, 모두 가안). 효과음 켜기 · 크기를 따름. 어느 순간에 어느 징글인지는 [`src/ui/jingle-map.ts`](../../src/ui/jingle-map.ts) 맨 위 설명과 [`tests/jingle.test.ts`](../../tests/jingle.test.ts).

## 감정 보이스 (2026-12-23, DEC-258)
- `voice/<인물>/<소리>.ogg · .mp3`. 목록과 녹음 대본은 [`data/voice-clips.json`](../../data/voice-clips.json), 고르는 규칙은 [`src/ui/voice-map.ts`](../../src/ui/voice-map.ts).
- 목소리는 [캐릭터 목소리](../../../04-scenario/character-voice/README.md)의 기준 음성으로 만든 AI 음성(Qwen3-TTS, Apache-2.0). 실존 인물의 목소리를 참고하지 않음.
- 모노 48 kHz, ogg(Opus 48 kbps) + mp3(64 kbps). 말소리 크기를 -20 dBFS로 맞춤.
