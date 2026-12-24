# 멤버 새 그림 넣는 곳 (DEC-253)

주연 연습복 A0 네 장은 기본 반신 원본으로도 씁니다. 나머지 교체 그림은 일괄 전환 전까지 대기합니다. 기본 얼굴과 상반신은 게임 실행·빌드 때 `game/cast-crops.mjs`가 반신 원본에서 만듭니다. PNG 원본을 바꿨다면 개발 서버를 다시 시작하세요.

- `half/{T01}-{base|practice|home}-{A0..C3}.png`　반신 원본. 투명 배경, 그 멤버의 A0와 같은 크기 · 같은 얼굴 위치.
- `scenes/<game/public 아래 경로 그대로>`　장면 그림. 예: `scenes/art/story/bday-T01.webp`.
- 그릴 목록 · 파일 이름: [지도](../../../game/docs/assets/member-art-map.md)

```bash
cd game
python3 tools/member-art.py --check   # 빠진 것 · 잘못된 것
python3 tools/member-art.py --map     # 지도 다시 만들기
python3 tools/member-art.py --apply   # 바꾸기 (--off로 되돌림)
```
