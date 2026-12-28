# 캐릭터 목소리 (AI 음성)

음색과 속도는 이 폴더의 설정값을 사용한다. 녹음할 문장의 상대별 존대와 호칭은 [화법 기준](../../00-bible/02-character.md#voice-07)에서 결정한다.

[인물 바이블](../../00-bible/02-character.md) · [설정값](voices.json) · [DEC-257](../../06-decisions/decision-log.md)

바이블의 성격과 화법을 근거로 정한 목소리다. 글로 쓴 설명만으로 만들었고 실존 인물의 목소리를 참고하지 않았다. 게임에는 풀보이스가 아니라 **감정 보이스**만 쓴다([DEC-258](../../06-decisions/decision-log.md)). 대사 첫마디(「네.」 「괜찮아요.」 「아니에요.」)와 「음……」, 한숨, 웃음이다.

| 인물 | 상태 | 목소리 | 듣기 |
|---|---|---|---|
| 안준희 T20 | **방향 확정 「노래하는 준희」** (2026-12-24 사용자) | 맑고 울림이 있다. 모음이 열리고 솔직하게 들린다. ‘요’ 끝은 내려서 맺는다. 23개 확정 | [기준 음성](reference/T20_junhee_sing.wav) · 반려 [C-1](candidates/T20_junhee_C1.mp3) |
| 진태건 T02 | **확정 A** (2026-12-23 사용자) | 멤버 중 가장 낮고 따뜻함. 서두르지 않는다 | [A](candidates/T02_taegeon_A.mp3) · [B](candidates/T02_taegeon_B.mp3) |
| 표승재 T01 | **확정 A** (2026-12-23 사용자) | 중저음. 건조하고 억양이 평평하다 | [A](candidates/T01_seungjae_A.mp3) · [B](candidates/T01_seungjae_B.mp3) |
| 남도하 T03 | **확정 A** (2026-12-23 사용자) | 맑고 부드럽다. 말끝에 웃음기가 있다 | [A](candidates/T03_doha_A.mp3) · [B](candidates/T03_doha_B.mp3) |
| 대표 | **확정 A** (2026-12-23 사용자) | 굵고 거친 저음, 놀리는 듯한 반말. 바이블에 나이가 없어 40대 초반으로 가정 | [A](candidates/ceo_A.mp3) · [B](candidates/ceo_B.mp3) |

매니저는 플레이어 자신이므로 목소리를 두지 않는 안을 추천한다(미결정). 태건(부산)과 도하(제주)는 게임 대사가 표준어라 사투리를 넣지 않았다.

## 파일

- `reference/` 새 대사를 만들 때 쓰는 기준 음성(WAV). 확정된 인물은 이 파일을 바꾸지 않는다.
- `reference/T02_taegeon_plain.wav` 태건의 「죄송합니다 · 안녕하세요 · 매니저님」을 만든 기준 음성(「배고픈 태건」).
- `candidates/` 들어 보고 고르는 후보(MP3).
- `voices.json` 상태, 기준 대사, 목소리 설명(instruct), seed.
- `speak.py` 기준 음성의 음색으로 새 대사를 만드는 도구.
- [direction.json](direction.json) 소리마다의 연기 방향과 녹음 문장. 준희의 새 방향 세 가지도 여기에 있다.
- `make_clips.py` 감정 보이스 후보를 한꺼번에 만드는 도구. 녹음 목록은 [voice-clips.json](../../game/data/voice-clips.json) 하나로 관리하고 게임도 같은 파일을 읽는다.
- 게임에 들어간 소리는 `game/public/audio/voice/<인물>/`에 있다.

```bash
pip install qwen-tts torch torchaudio
python3 speak.py T20 "안녕하세요! 안준희입니다!" out.wav
```

## 만든 방법과 확인 범위

- 후보는 Qwen3-TTS 1.7B VoiceDesign, C-1과 새 대사는 같은 모델의 Base로 만들었다. 두 모델 모두 배포 페이지에 Apache-2.0으로 표시돼 있다(2026-12-23 확인).
- 확인한 것: 음 높이, 시작 지연, 문장 사이 잡음, 말끝 방향, 음성 인식으로 본 발음. 자연스러움과 연기는 사람이 들어 판단한다.
- C-1은 원본 C의 음색으로 다시 말하게 한 뒤 앞 공백과 문장 사이 쉼만 다듬었다.
- 같은 설정이어도 다른 컴퓨터에서는 결과가 조금 달라질 수 있다. 그래서 설명과 seed가 아니라 `reference/` 파일을 기준으로 삼는다.
