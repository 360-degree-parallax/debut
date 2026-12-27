# 게임이 전과 같은지 견주기

`game/`에서 실행. `W`는 저장소 밖의 빈 작업 폴더, `f2e7e647`(PR 458에 main을 합친 커밋)는 기준, `T=tools/event-compare`.

```sh
mkdir -p $W/base && git archive f2e7e647 . | tar -x -C $W/base && ln -s "$PWD/node_modules" $W/base/node_modules
for n in base:$W/base new:.; do node $T/golden/bundle.mjs ${n#*:} $W/${n%:*}.mjs && node $T/golden/gold.mjs $W/${n%:*}.mjs $W/g-${n%:*}; done; node $T/golden/diff.mjs $W/g-base $W/g-new
node $T/long/run.mjs $W/base $W/l-base && node $T/long/run.mjs . $W/l-new && node $T/long/compare.mjs $W/l-base $W/l-new && node $T/long/old-saves.mjs $W/base . $W/old
node $T/moved/run.mjs . $W/moved && node $T/moved/table.mjs $W/moved/result.json
```

걸리는 시간(4코어): golden 1~2분, 168일 6판 두 번 5분, 옛 저장 5분, 옮긴 판 3분. 옮긴 판은 `WIDE=13`을 앞에 붙이면 기간 14일로 돌고 `result-wide.json`이 나온다.

늦는 까닭 보기: `node $T/moved/trace.mjs <game 폴더> <기록 폴더> CALL/phone03 101:first` — 정한 날에 못 온 옮긴 이벤트를 그날 무엇이 막았는지 적는다.
