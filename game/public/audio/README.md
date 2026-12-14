# DEBUT 오리지널 배경음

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

피아노 음원은 Alexander Holm의 [Salamander Grand Piano](https://tonejs.github.io/audio/salamander/) 샘플을 리샘플링하고 믹싱했다. [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). 합주에는 Frank Wen과 기여자들의 FluidR3 GM을 사용했다.

타이틀 첫 네 마디의 선율은 리허설과 무대에서 같은 조성으로 다시 나온다. 전환은 700ms, 기본 음량은 25%다. 게임에는 레퍼런스 OST 녹음이 들어가지 않는다.

## ogg (2026-12-13 추가)
- 곡마다 `.ogg`(Opus 64 kbps 스테레오)를 mp3에서 만들어 둠. ogg를 재생할 수 있는 브라우저는 ogg를 먼저 받음(한 곡 약 0.9 MB, mp3의 약 절반) — 못 하면 mp3.
- 이음새 없는 반복 지점: `data/bgm.json` `loops`에 곡 길이(표본 수, 44.1 kHz)를 적어 둠. mp3를 디코드한 길이와 같음.

## 추가 14곡 (2026-12-14)
- 규칙 작곡기로 새로 만든 곡. 악기는 FluidR3 GM(피아노 포함). 44.1 kHz 스테레오, MP3 128 kbps + ogg(Opus 64 kbps), 음량은 기존 곡과 같은 -17.2 LUFS, 전체 구간 반복.
- 분위기 · 편성 · 빠르기만 일상 비주얼 노벨 게임 음악(2005년 작품 OST 등)을 참고했고, 선율 · 화음 진행은 모두 새로 씀. 레퍼런스 녹음은 들어가지 않음.
- 쓰는 법: `data/bgm.json` `map`에서 상황마다 맨 앞 곡이 기본, 날짜마다 다음 후보로 돌려 씀(하루 안에서는 같은 곡).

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
