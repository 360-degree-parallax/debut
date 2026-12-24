# 멤버 새 그림 넣는 곳 (DEC-253)

여기 둔 파일은 게임에 배포되지 않습니다. 다 그린 뒤 한 번에 바꿉니다.

- `half/{T01}-{base|practice|home}-{A0..C3}.png`　반신 원본. 투명 배경, 그 멤버의 A0와 같은 크기 · 같은 얼굴 위치.
- `scenes/<game/public 아래 경로 그대로>`　장면 그림. 예: `scenes/art/story/bday-T01.webp`.
- 그릴 목록 · 파일 이름: [지도](../../../game/docs/assets/member-art-map.md)

```bash
cd game
python3 tools/member-art.py --check   # 빠진 것 · 잘못된 것
python3 tools/member-art.py --map     # 지도 다시 만들기
python3 tools/member-art.py --apply   # 바꾸기 (--off로 되돌림)
python3 tools/member-art.py --screens home,team,week   # 새 그림이 있는 옷만 그 화면에 먼저 (DEC-266)
```

## 대표

원본은 `next/ceo/A0.png`(1024×1536, 투명 배경). 바꾼 뒤 `cd game && python3 tools/ceo-art.py`를 돌리면 게임용 반신과 작은 얼굴이 만들어짐(DEC-304). 자르는 자리는 `game/src/ui/ceo-art.ts`.
