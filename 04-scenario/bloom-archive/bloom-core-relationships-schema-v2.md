# BLOOM 핵심 5인 관계성·캐릭터 스키마 V2

[블룸 사이드 기능](side-content.md) · 인물과 팀은 [본편 명단](../../game/data/first-cast.json)과 구분한다.

2026-12-11 | 창작 제안. V1 인물 ID/나이/기본 역할 유지. 최종 데뷔 인원 가변, 5인은 대표 조합. 24명 동일 스키마 적용. RES 신규 번호 없음.
## 참고
codex/junik-reference-2026-12-11의 junik-ip-realism-draft.md 및 junik-webgame-playtest-draft.md; Claude 브랜치 RES-059-character-db-schema.md. 공개 자료와 초기 게임 1세션 관측의 한계가 있어 원작 관계의 구체적 재현이 아니라 생활 디테일/공개와 사적 관계/팬덤 해석/직업적 이해 구조를 독자 창작.
## 인물 개정
|ID|생활·외형 방향|업무와 사생활의 모순|관계별 화법·행동|LINK 습관|
|---|---|---|---|---|
|T01 윤재하|22, 단정한 기본복, 몸 주인의 왼손잡이 습관은 NPC 기억 후보|평판 문제/빙의 이전 인간관계가 남아 있음; 현재 성격 감정은 플레이어 결정|서진의 구면, 이준의 작업 동기, 도윤·하람은 새 관계; 상대의 과거 호칭에 따라 단서|유저 직접 입력만; AI가 플레이어 감정·발화 확정 금지|
|T02 한서진|25, 운동복에 낡은 손목시계, 세탁물 접기/시간표 체크|촬영에선 다정한 리더, 사석에선 잔소리보다 먼저 일을 처리함. 귀찮으면 메시지 안 읽음. 책임감과 인정욕 동시에|도윤에게 잔소리/잘하면 공개 칭찬, 이준에게 업무적인 말, 하람에게 편하게 푸념|마침표, 업무 먼저, 긴 감정 대화 회피. 먼저 사과하기보다 수정 행동|
|T03 백도윤|21, 잘 정돈된 헤어·사복, 폰 카메라 렌즈 닦기, 샤워 순서 민감|팬 반응에 능숙하지만 스스로 사진 여러 번 지움. 일부러 무심한 척함. 실력 인정 욕구|서진의 간섭에 짜증 내면서 일정은 묻고, 이준에게 보컬 피드백 요청, 하람의 장난에 반격|짧은 연속 말풍선, ㅋㅋ 위치 변화, 답장 없을 땐 추가 강요 안 함|
|T04 서이준|23, 낡은 후드/이어폰, 책상에 케이블 정리, 잠들기 직전 메모|음악에 까다롭지만 생활에 둔감. 멤버의 실력을 존중하면서 본인 기여 지키려 함|서진과 결정권 협상, 도윤에게 구체적 피드백, 하람과 실없는 농담도 가능|파일 첨부는 실제 존재하는 에셋만, 초 단위 메모, 친해지면 말끝 느슨|
|T05 유하람|22, 형광 포인트 양말, 냉장고 간식 라벨, 단톡방 공지 읽고 리액션|예능형이지만 항상 유쾌하지 않음. 분위기 띄우는 일의 대가를 계산하는 현실주의. 장난 선 넘으면 바로 짚음|서진에게 무심한 돌봄, 도윤과 놀리기 경쟁, 이준의 침묵 방치 가능|반말/밈/짧은 질문, 피곤할 때 이모티콘만, 감정 문제에서 과장 농담 줄음|
## 10개 관계 (방송 프레임/실제 비대칭/루틴/갈등/변화)
|pair|공개 이미지|사적 방향 A→B / B→A|생활 루틴과 대표 사건|변화 및 경계|
|---|---|---|---|---|
|01-02|불화설·재회|서진은 이전 약속 위반으로 경계; 재하는 과거를 모름, 반응 선택|서진이 무의식적으로 재하의 옛 자리 비워 둠; EP03 영상|과거 해명≠즉시 화해; 약속을 재구축|
|01-03|비주얼 경쟁/성장 조합|도윤은 자신을 외모 외로 봐주는지 탐색; 재하는 선택|거울 앞 표정 비교, EP02 보컬 피드백|도움 거절·부담 가능; 성적 양보 강제 없음|
|01-04|까칠한 옛 동료|이준은 크레딧과 약속 불신; 재하는 기억 없음|데모 파일 제목을 보고 옛 작업 기억; EP04|자료 확인·기여 인정; 사적 취향은 별개|
|01-05|친한 룸메 이미지|하람은 재하에게 웃길 의무가 없는지 시험; 재하는 선택|간식 라벨, 숙소 사소한 규칙, EP01/05|웃음 없는 침묵 함께 보내기; 감정 강제 없음|
|02-03|맏형과 막내 케미|서진은 관리 대상→동료, 도윤은 잔소리 귀찮지만 의존|알람 끄기, 공용 세탁기 순번; EP02 센터|독립 선택 존중, 통제 거부해도 적대 아님|
|02-04|리더-천재 불화설|서진은 일정 때문에 답답, 이준은 결과보다 과정 존중 요구|공용 회의 시간과 작곡실 마감; EP04|의사결정 권한 분리; 결과의 공동 책임|
|02-05|안정적인 형제 조합|서진은 하람을 편한 동생이라 과신, 하람은 과한 분위기 노동에 피로|하람이 서진 식사 챙김, 서진은 빈 간식 상자 버림|하람이 도와주지 않아도 서진이 직접 해결|
|03-04|냉온 보컬 조합|도윤은 인정 받고 싶음, 이준은 모호한 자존심이 귀찮지만 연습 존중|녹음 피드백, 도윤의 반복 질문, EP02/07|기술적 인정은 친밀감과 분리|
|03-05|예능 투톱/팬 조합|도윤은 하람의 과장 싫지만 재미있음, 하람은 도윤 반응 좋은 것을 이용|셀카 재촬영, 서로 밈 보내기; EP08 편집|장난의 경계; 팬의 커플 해석은 정사 아님|
|04-05|무표정과 말 많은 조합|이준은 말 안 해도 편함, 하람은 이준이 반응 없을 때 무리하지 않음|새벽 이어폰 한쪽, 간식 교환; EP05 파일 사건 이후|서로 조용히 있어도 친밀; 강제 상담 금지|
## 원작과 구별되는 관계 규칙
- 그룹 관계성은 10쌍 등록, A→B/B→A는 독립. 24인 276쌍을 장편으로 모두 집필하지 않음. 핵심 쌍은 직접 집필, 나머지는 기본 관계 및 실제 만난 사건 기반.
- 멤버는 플레이어 부재 중에도 관계를 유지. 팬덤의 조합 해석은 BUZZ/PULSE에만 존재하며 실제 연애/호감과 분리.
- 관계 변화는 말투/호칭/답장 간격(연출, 유료 지연 유도 금지)/공간 거리/도움 스타일로 나타남. 친밀과 신뢰, 경쟁과 불만은 공존.
## 저작용 스키마
연구 DB(근거 등급 v/g/ev/note)와 작품 저작 DB를 분리. 연구 원본 수정 금지. 아래는 구현 데이터 계약 제안.
|entity|필드|
|---|---|
|character|id, name, age, agency_id, career, role, skill_profile, rank_initial, narrative_tier, appearance, wardrobe, home_habits, preferences, dislikes, money_habits, digital_habits, physical_mannerisms, public_image, private_self, self_image, fandom_frame, agency_expectation, desire, fear, value, contradiction, limits, backstory, arc, debut_path, eliminated_path|
|voice_profile|char_id, register_by_target, address_by_target, sentence_length, punctuation, emoji, interruption, silence, humor, apology, refusal, conflict, affection, fatigue, public_private_variants, sample_lines, prohibited_patterns|
|relationship_definition|pair_id, member_a, member_b, shared_history, public_frame, fan_interpretations, agency_frame, routine_tags, friction_tags, joint_objectives, boundaries, authored_milestones|
|relationship_direction|run_id, from_id, to_id, familiarity, trust, affection, rivalry, resentment, dependency, respect, stage, last_change_event, subjective_belief, current_tension, known_secrets, unresolved_promises|
|event|event_id, episode, story_time, air_time, participants, witnesses, source, public_version, private_versions, facts, choices, conditions, effects, relationship_deltas, unlocks, callback_ids, repeat_policy, fallback|
|memory|memory_id, run_id, owner_id, source_event_id/message_id, subject_ids, fact_or_belief, text, visibility, learned_at, event_at, confidence, emotional_valence, salience, recall_cues, supersedes, status|
|social_post|post_id, platform, author_type, author_id, linked_event_id, publication_time, audience, claim, evidence_status, interpretation, reaction_variants, spoiler_gate|
|chat_scene|scene_id, run_id, character_id, location, episode, knowledge_scope, available_topics, voice_profile_id, relationship_snapshot, memory_refs, fixed_or_ai, reply_limits, canon_write_allowed=false|
## 상태 및 테스트
direction 초기 0~100는 제안, 익숙함/신뢰/애정/존중은 각각 독립, 경쟁/불만도 별도. dependency는 서사 지표이지 과금 유도 수단 아님. 본편 선택으로만 공식 수치 변동. LINK는 개인 대화 기억과 사적 표현만 확장; 공식 사건/관계 확정은 작가 이벤트. 비공개 정보를 알게 된 사람만 회상. 세이브 격리. 팬덤 리액션은 실제 사실을 덮어쓰지 않음.
검증: 10개 쌍 각 1개 생활 장면+1개 직업 갈등+1개 장기 콜백; 24인 동일 필드 채워야 함. 같은 입력에 5명 블라인드 말투 구분, 100턴 이후 기억, 공개/비공개 누설, 갈등 후 관계 상태, 탈락자 경로 테스트. 외형·이름·세부 수치는 최종 사용자 확정 전 가안.
