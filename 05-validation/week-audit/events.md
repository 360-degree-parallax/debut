# P1 · 첫 주 장면 이동 조사

공통 65건과 B판 5건은 경로가 다르다. 두 목록의 합을 한 번의 플레이에서 노출되는 장면 수로 쓰지 않는다.

[검증 결과](README.md) · [원자료](../../game/data/tutorial-scenes.json) · [B판](../../game/src/core/tutorial-b.ts) · [호출 조건](../../game/src/core/tutscene.ts)

원본 65건 중 선택 정의 17건. 대체·이전 판 포함. 표 아래 B판 발췌 5건은 별도다. D는 표시일(내부 day + 1). 기본은 main, #99의 D3 촬영 사전 질문은 시간표에서 처리한다. ‘만료’는 강제 재생 가능한 마지막 날로, 그날을 넘겨 자동으로 답하지 않는다. 선행은 대표 진입식과 선택지별 제약이다. 후속은 주요 소비처로, —는 별도 이동 근거 없음. 

- B 주말은 D6 오전 일정 뒤 방문, 오후 뒤 면담, D7 오전 일정 전 보고, 오전 뒤 대관·통화, 오후 뒤 퇴근 순이다. 일반 dayMax가 더 길어도 주말 전용 목록이 먼저다. 월요일은 D8 아침까지만 검사한다.
- s:는 완료 또는 진행 표시다. c:는 선택 결과다. 완료 표식만으로 열람이나 동의를 추정하지 않는다. 미결은 junhee.ans/done, d4.consent, d6.pick, miss:open과 별도의 appointment/closed 이력으로 판별한다. 종료된 사건은 제외하고 답만 남았다면 기존 답으로 후속만 검사한다.
- 게시 열의 팀 팬은 실제 공개 팀 신호와 게시 시각까지 검사한다. 보관만 한 경로에 새 팬 반응을 붙이지 않는다. 야간 한도는 주 3건, 그중 선택 2건, 사이 하루 비움(일반 사건). 방문 예외는 별도다.

|ID|현재 슬롯|목표 주|선행·선택 조건|만료|후속|재생 방지·선택 키|게시|이동 판단|
|---|---|---|---|---|---|---|---|---|
|d1.pro-a|D1 prologue|1|—|D1|d7.exit|s:d1.pro-a|—|유지|
|d1.pro-b|D1 prologue|1|—|D1|—|s:d1.pro-b · c:d1.pro-b.set2|—|유지|
|d1.door|D1 intro|1|—|D1|—|s:d1.door|—|유지|
|d1.call|D1 intro|1|—|D1|d7.rental|s:d1.call|—|유지|
|d1.call-b|D1 intro|1|—|D1|—|s:d1.call-b|—|유지|
|d1.meet|D1 intro|1|—|D1|b.drama → d2.doha|s:d1.meet|—|유지|
|d1.name|D1 intro|1|—|D1|d1.named|s:d1.name|—|유지|
|d1.named|D1 intro|1|—|D1|—|s:d1.named|—|유지|
|d1.greet|D3 촬영 결정|1|d3.files 완료|D3|d3.shoot · d3.files(이전 판)|s:d1.greet · c:d1.greet.greet|—|유지|
|d1.rehearsal|D1 원판 전용|1|B 직접 진입 차단|D1|—|s:d1.rehearsal|—|유지|
|d1.night|D1 night|1|j0|D1|—|s:d1.night|—|유지|
|d1.leave|D1 night|1|—|D1|d1.dm · d7.exit|s:d1.leave|—|유지|
|d1.dm|D1 night|1|—|D1|d1.group|s:d1.dm · c:d1.dm.heart|—|유지|
|d1.group|D1 night|1|—|D1|—|s:d1.group|—|유지|
|d2.morning|D2 morning|1|—|D2|—|s:d2.morning|—|유지|
|d2.office|D2 morning|1|—|D2|—|s:d2.office|—|유지|
|d2.practice|D2 오전|1|day2=junhee|D2|—|s:d2.practice|—|유지|
|d2.doha|D4 오전|1 (3 검토)|b.doha=yes, b.drama 뒤|D4|—|s:d2.doha · c:d2.doha.doha|—|아까 · 질문 연결|
|d2.junhee|D2 night|1|—|D2|d3.time/none/front → d4.junhee 계열 → d7.rental|s:d2.junhee · c:d2.junhee.junhee|—|유지|
|d3.time-a|D3 morning|1|ans:time&!done&roomok|D3|d4.junhee 계열 · d7.rental|s:d3.time-a|—|유지|
|d3.time-b|D3 morning|1|ans:time&!done&!roomok (B 제외)|D3|d4.junhee 계열 · d7.rental|s:d3.time-b|—|유지|
|d3.none|D3 morning|1|!ans:time&!ans:front|D3|—|s:d3.none|—|유지|
|d3.front|D3 night|1|ans:front&!done&jd|D4|d4.junhee 계열 · d7.rental|s:d3.front|—|유지|
|d3.shoot|D3 업무 중|1|촬영 업무 있음|D3|d3.reshoot · d3.night · d6.visit|s:d3.shoot · c:d3.shoot.shoot|—|유지|
|d3.reshoot|D3 재시도|1|day3=retry|D3|d3.night · 영상|s:d3.reshoot · c:d3.reshoot.again|—|유지|
|d3.files|D3 morning|1|—|D3|d1.greet · d3.night|s:d3.files · c:d3.files.solo|—|유지|
|d3.night|D3 night|1|seen:d3.files|D3|d6.pick|s:d3.night|—|유지|
|d4.morning|D4 morning|1|드라마는 자율 선택|D4|b.drama · d4.group|s:d4.morning|—|유지|
|d4.junhee|D4 night|1|ans:time&done&f:junhee.how=avail&tk:train_solo:T20@2|D4|—|s:d4.junhee|—|유지|
|d4.junhee-a|D4 night|1|ans:time&done&f:junhee.how=avail&!tk:train_solo:T20@2&f:junhee.in|D4|—|s:d4.junhee-a|—|유지|
|d4.junhee-a2|D4 night|1|ans:time&done&f:junhee.how=avail&!tk:train_solo:T20@2&!f:junhee.in|D4|—|s:d4.junhee-a2|—|유지|
|d4.junhee-b|D4 night|1|ans:time&done&f:junhee.how=full|D4|—|s:d4.junhee-b|—|유지|
|d4.junhee-c|D4 night|1|ans:front&done|D4|—|s:d4.junhee-c|—|유지|
|d4.junhee-d|D4 night|1|pend|D4|—|s:d4.junhee-d|—|유지|
|d4.junhee-e|D4 night|1|ans:read|D4|—|s:d4.junhee-e|—|유지|
|d4.first-T01|D4 night|1|f:d4.first=T01|D4|d6.visit|s:d4.first-T01 · c:d4.first-T01.sj|—|유지|
|d4.first-T03|D4 night|1|f:d4.first=T03|D4|d6.doha · d6.pick · d6.meet|s:d4.first-T03|—|유지|
|d4.first-T02|D4 night|1|f:d4.first=T02|D4|—|s:d4.first-T02|—|유지|
|d4.first-T20|D4 night|1|f:d4.first=T20&!ans:time&!ans:front|D4|—|s:d4.first-T20|—|유지|
|d4.group|D4 night|1|seen:d4.morning|D4|—|s:d4.group|—|유지|
|d5.office|D5 morning|1|!decision|D5|d5.held · d5.internal · 게시 판정|s:d5.office|검수|유지|
|d5.posted|D5 night|1|official:posted&f:d5.sched|D5|—|s:d5.posted|공개 후|유지|
|d5.held|D5 night|1|!official:posted&seen:d5.office|D5|—|s:d5.held|당일 미게시|유지|
|d5.react-tired|D5 night|1|react:tired · now→canask|D5|d6.fatigue|s:d5.react-tired · c:d5.react-tired.ask|공개 후|유지|
|d5.react-honest|D5 night|1|react:honest|D5|—|s:d5.react-honest · c:d5.react-honest.share|공개 후|유지|
|d5.react-good|D5 night|1|react:good|D5|—|s:d5.react-good|공개 후|유지|
|d5.fan|D5 night|1|fan:team|D5|—|s:d5.fan|팀 팬 있음|유지|
|d5.internal|D5 night|1|!fan:team&seen:d5.office|D5|—|s:d5.internal|팀 팬 없음|유지|
|d6.fatigue|D6 morning|1|f:d5.tired=next|D6|—|s:d6.fatigue · c:d6.fatigue.look|공개 후|유지|
|d6.visit|D6 morning|1 (5~6 검토)|—|D6|d6.doha → d6.pick|s:d6.visit|—|D7 보고·동의 보존|
|d6.doha|D6 morning|1 (5~6 검토)|dohaask|D6|d6.pick · d6.meet|s:d6.doha · c:d6.doha.doha|—|D7 보고·동의 보존|
|d6.pick|D6 morning|1 (5~6 검토)|— · team→seen:d3.night · history→f:d4.consent=1&seen:d3.night|D6|d6.ask/chair → d7.report|s:d6.pick · c:d6.pick.pick|전달 ≠ 게시|D7 보고·동의 보존|
|d6.chair|D6 night|1 (5~6 검토)|f:d6.pick=later|D6|—|s:d6.chair|—|D7 보고·동의 보존|
|d6.ask|D6 night|1 (5~6 검토)|f:d6.pick=history|D6|—|s:d6.ask|—|D7 보고·동의 보존|
|d6.meet-known|D6 night|1 (5~6 검토)|met:done&plannerKnows&f:d4.consent=1|D6|—|s:d6.meet-known|—|D7 보고·동의 보존|
|d6.meet-known-b|D6 night|1 (5~6 검토)|met:done&plannerKnows&!f:d4.consent=1|D6|—|s:d6.meet-known-b|—|D7 보고·동의 보존|
|d6.meet-unknown|D6 night|1 (5~6 검토)|met:done&!plannerKnows|D6|—|s:d6.meet-unknown|—|D7 보고·동의 보존|
|d7.report|D7 오전 전|1|토요일 자료 답 확인 필요|D7|d7.face|s:d7.report|—|유지|
|d7.rental|D7 night|1|ansA · 1→seen:d1.call|D7|—|s:d7.rental · c:d7.rental.rental|—|유지|
|d7.rental-pre|D7 night|1|!ansA|D7|—|s:d7.rental-pre · c:d7.rental-pre.rental|—|유지|
|d7.call|D7 night|1|callfree&!closed:t20 · ask→clue:junhee.worry|D7|d7.link/face 차단 · miss|s:d7.call · c:d7.call.last|—|유지|
|d7.link|D7 night|1|!callfree&!seen:d7.call&!miss:t20&!closed:t20|D7|d7.face 차단|s:d7.link|—|유지|
|d7.face|D8 morning|2|seen:d7.report&!seen:d7.call&!seen:d7.link&!miss:t20|D8|—|s:d7.face|—|유지|
|d7.miss|D8 morning|2|miss:open|D8|—|s:d7.miss|—|유지|
|d7.exit|D7 night|1|seen:d1.pro-a&seen:d1.leave|D7|정기권 · 월요일|s:d7.exit|—|유지|
|b.age|D1 자료|1|d1.meet 발췌|강제 없음|기록|s:b.age (장면 진입 시)|—|재독만|
|b.handover|D1 자료|1|d2.office 발췌|강제 없음|기록|s:b.handover (장면 진입 시)|—|재독만|
|b.ticket|D2 자료|1|d2.practice 발췌|강제 없음|기록|s:b.ticket (장면 진입 시)|—|재독만|
|b.mirror|D1 자료|1|d1.rehearsal 발췌|강제 없음|기록|s:b.mirror (장면 진입 시)|—|재독만|
|b.drama|D4 오전|1 (3 검토)|b.doha=yes|D4|d2.doha|s:b.drama|—|문답 함께 유지|
