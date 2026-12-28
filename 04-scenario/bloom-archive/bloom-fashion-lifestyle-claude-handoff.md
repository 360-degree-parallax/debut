# Claude 인계 — 24인 실제 아이돌 패션 기반 취향·라이프스타일 스키마

[블룸 사이드 기능](side-content.md) · 이 자료의 경연 규칙과 수치는 서바이벌 원안에만 적용한다.

2026-12-11 | 사용자 요청. 신규 RES 번호는 Claude 장부에서만 부여. 본 문서는 작업 지시 및 후보 매칭이며 정사 확정 아님.
## 목적
표승재 사복 시안이 평범하게 나온 문제 해결. 기존 V5는 얼굴·체형·머리·소품·습관을 상세화했지만 패션 취향은 일반적인 연습복 중심. 실제 아이돌의 공개 패션을 연구해 24인의 사복/일상/숙소/공항/화보 스타일을 각자 독립적으로 설계하고 취향을 LINK, PULSE, BUZZ, 선물 이벤트에도 활용.
## 먼저 읽을 것
Claude 브랜치 최신 bloom-cast-v5-appearance-detail-claude.md, bloom-cast-v5-names-appearance-claude.md, bloom-cast-v5-feature-schema-claude.md, bloom-cast-19-sheets-claude.md, bloom-relationship-map-claude.md 및 DEC-033~036. main bloom-core-relationships-schema-v2.md, visual-references/README.md. 기존 V4 영어 예명 폐기 및 새 한국 이름 우선. 181~192cm 기준, EP01 현실적 단색 머리→EP08 콘셉트 변신 원칙 유지. T01 표승재(이름 커스텀), 이전 정체성 편집팀 출신과 몸 주인의 취향 분리.
## 참고 데이터 (수집 시작점)
- NCT 127 멤버가 서로의 스타일을 설명한 인터뷰: https://www.teenvogue.com/story/nct-127-neo-city-the-link-world-tour-style-interview — 재현 편안한 스트리트, 태용 실험적 스타일링, 도영 깔끔하고 단정한 기본복, 마크 스포츠 스타일. 다른 멤버 세부는 원문 확인.
- NCT 127 같은 재킷의 공항 스타일링 차이: https://www.teenvogue.com/story/nct-127-matching-stay-together-jackets — 태용 후드/검정 버뮤다, 쟈니 베이지 팬츠/흰 스니커즈. 특정 공개 룩 관찰로만 기록.
- Stray Kids 인터뷰: https://www.teenvogue.com/story/stray-kids-world-tour-dominate-2025-snapshot-style-interview — 한 너디, 리노 단정한 베이식, 아이엔 하이패션 스트리트, 승민 프레피/스포츠, 창빈 운동복, 현진 액세서리.
- 현진 데님 인터뷰: https://people.com/stray-kids-hyunjin-style-influences-exclusive-11992597 — 반복 착용 가능한 기본 데님을 선호한다고 직접 언급.
- 민규 공식 화보 현장: https://www.vogue.com/slideshow/seventeen-mingyu-dior-fall-2024-show-diary — 협찬/화보는 사복 취향과 분리.
- NCT DREAM 공개 공항 룩: https://en.kapanlagi.com/korea/portrait-of-nct-dream-departing-for-hangzhou-haechan-looks-like-he-wants-to-cod-a-civet.html — 재민 워시드 데님/흰 탱크/검정 데님, 제노 네이비 보머/흰 티/검정 팬츠. 단일 관찰.
## 조사 요청
NCT 127/DREAM/WayV, 세븐틴, 스트레이 키즈, ATEEZ, TXT, ENHYPEN, RIIZE, CORTIS 등의 공개 패션 중 실제 의복을 확인할 수 있는 인터뷰/공식 영상/공항 사진/패션 매체를 수집. 24인 각각 1~2명 또는 2개 공개 룩 매칭(동일 인물 반복 가능하나 결과 옷장은 구분). 출처 URL·공개 시기·촬영 맥락·관찰 의복·근거 등급 저장. 인터뷰 자술과 협찬·화보·공항 착장 구분. 사적인 취향/성격 추정 금지. 실제 아이돌 얼굴, 고유 문신, 개인 식별 표식, 의상 전체·사진 구도 그대로 복제하지 않고 구성 원리만 재조합. 상업 일러스트 프롬프트에는 실존 인물 이름 없이 의복 디테일을 사용.
## 후보 매칭 (가안)
|ID|인물|참고 공개 스타일|프블 적용 후보|
|---|---|---|---|
|T01|표승재|NCT 재현의 편한 스트리트 + SKZ 한의 너디 레이어|잉크 네이비/차콜 후드, 긴 소매, 낡은 흰 티, 와이드 검정 팬츠, 유선 이어폰, 폰 스톱워치. 테크웨어는 빙의 이후 선택형 확장|
|T02|진태건|NCT 쟈니의 베이지 바지/흰 스니커즈 + 제노의 보머 룩|검정 낡은 소속사 바람막이, 헤리티지 워크웨어, 두꺼운 코튼, 손목시계|
|T03|남도하|NCT 도영의 단정한 기본복 + 리노의 정돈된 룩|크림 니트, 슬림한 셔츠, 테일러드 팬츠, 깨끗한 흰 운동화|
|T04|탁이현|SKZ 한의 너디 레이어 + 현진의 기본 데님|검정 큰 후드, 늘어진 워시드 데님, 둥근 은테, 한쪽 유선 이어폰|
|T05|지강우|NCT 마크의 스포츠 스타일 + SKZ 승민 스포츠 레이어|레트로 트랙 재킷, 원색 티, 반바지, 손목 머리끈|
위는 공개 자료에서 출발한 창작 후보. 실제 개인의 사복 취향 전체를 대변하지 않으며 사용자 확인 전 가안. 나머지 19인은 위 조사 기준으로 새로 매칭.
## 스키마 (24인 동일)
- identity: char_id, name, baseline_version; appearance는 V5 참조로 중복 관리 금지.
- fashion: style_keywords(3~5), real_reference_ids, silhouette, preferred_fit, layering, material, palette, footwear, accessory, signature_item, avoid, budget_band, spending_priority, sourcing_habit, wardrobe_repeat.
- wardrobe_by_context: practice, dorm, off_duty, outing, airport, official_profile, stage(EP08 별도). 각 착장 head-to-toe, 날씨/활동/경제력, 동일 의복 재사용 및 변형.
- lifestyle: music_genres, playlist_mood, film/book/game/art, food/drink, scent, room, phone_case/wallpaper, social_post_habits, spending, sensory_preference, habits, dislikes, gift_preferences, relationship_reaction.
- visual_prompt: identity_lock, clothing_prompt, pose, scene_context, lighting, palette, exclusions. 분리형, 실존 인물 이름 금지.
- source_refs: source_id, URL, date, person, context, observed_items, self_report_or_observation, evidence_level. 실제 인물 사실과 fictional creative assignment 구분.
- T01: pre_possession_wardrobe, editor_persona_preferences, player_selected_preferences. 플레이어 현재 취향 강제 금지.
## 납품 기준
1) 출처별 공개 룩 DB(최소 24개 확인된 사례), 2) 24인 매칭 표, 3) 24인 상세 취향 시트 및 최소 연습복/사복/외출복 3착장 후보, 4) 프롬프트 생성용 JSON, 5) 핵심5 일러스트 테스트용 의복/포즈/환경만 분리한 텍스트 프롬프트. 6) LINK와 PULSE에서 취향이 실제로 드러나는 사례 각 캐릭터 한 개 이상.
기획 품질: 같은 검정 후드라도 소재·핏·레이어·구매 경위로 차별. 무조건 명품 금지; 연습생 경제력과 이력 반영. 인물마다 사복에서 드러나는 관심사 1개, 반복 착용 아이템 1개, 돈을 쓰는 부분/아끼는 부분. 팬덤 과장과 본인 취향 분리. 이미지/자료 권리 별도, 이전 허락이 새로운 공항 사진에 자동 적용된다고 간주하지 않음. 기존 사용자 확정 정사 덮어쓰지 말고 초안으로 저장해 리뷰 요청. 
