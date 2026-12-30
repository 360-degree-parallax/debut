// 원본 자료의 한글 이름. 파일과 칸의 영어 이름은 게임이 찾는 열쇠라 바꾸지 않고, 화면에서만 한글을 앞에 둔다. 표에 없으면 영어 그대로 보인다.
const read = (t) => new Map(t.trim().split('\n').map((l) => { const i = l.indexOf(' '); return [l.slice(0, i), l.slice(i + 1)]; }));
/** 파일 이름 → 한글 이름 */
export const FILES = read(`
activity 활동기 일정과 글
activity-art 활동 카드 그림
activity-scenes 활동기 장면 글
after-broadcast 방송 다음 이야기
album-aim 앨범에서 보여 줄 장면
album-board 앨범 회의 고르기
album-spots 곡별 첫 소절과 후렴
alumni 떠난 멤버 근황
ambience 주변 소리(없앤 기능)
asks 주간 요청
bank-art 회사 통장 그림
bgm 배경음
big-stage 큰 무대와 위기
birthday 생일
bond-scenes 관계 장면
bonds 멤버 프로필 글
budget 컴백 제작 예산
buzz-threads 팬 게시판 글타래
call-cards 전화 카드
casting-followups 캐스팅 뒤 연락
casting-interventions 캐스팅 때 매니저 개입
casting-pairs 캐스팅 두 사람 장면
chat LINK 채팅
concepts 콘셉트 회의
conditional-276 데뷔 뒤 조건 이야기
costume-products 의상 상품
day-running 하루가 지나는 동안의 글
day-title 하루 제목 화면
day1-practice 1일째 연습
day2-practice 2일째 연습
day5 5일째
day6 6일째
day7 7일째
desk 기본 화면 글
dialogue-art 대화 그림
dorm 숙소와 팬 이벤트
duo 두 사람 이야기
duo-practice 둘씩 연습
edition-ui 유료판 화면
empty-preview 빈 화면 미리 보기
eval-art 월말 평가 그림
event-copy 날짜에 맞춘 이야기 말
event-days 이야기가 나오는 날
event-db 이벤트 맵에서 만든 것
exit-watch-ui 평소와 다른 멤버 알림
exit-art 이탈 화면 그림
expression-alias 표정 이름 짝
fan-archive 팬 글 모음
fan-life 팬 일상 글
fan-watch 팬이 본 영상
fandom-attitude 팬덤 태도 이야기
fandom-followup 팬덤 뒤 연락
fandom-memory 팬덤 기억
fandom-promise 팬덤 약속
fandom-repair 팬덤 수습
fandom-reply 팬덤 답
fandom-response 팬덤 대응
feed SNS와 팬 반응
feed-ui 브리핑 화면
finale 마무리 화면
first-cast 첫 담당 멤버
first-takes 첫 녹음
first-team-final 첫 팀 마지막 이야기
first-week-lights 첫 주 배우기
first-week08 첫 주 3일째 아침
firstweek 첫 주 대화
followups 사건 뒤 기록과 연락
friday-bye 금요일 퇴근 인사
fx-ui 연출 글
goal-art 일정과 보고 그림
hand 하루 업무 카드
hints 선택지 효과 한 줄
home-a 홈 글
home-day 회사 일정이 있는 날 홈
home-lines 홈에서 하는 말
home-night 밤 홈
home-sun 데뷔 전 홈
idol-types 아이돌 유형
incidents 사건과 연락
invite-talk 주말 약속
last-look 첫 방송 다시 보기
life 고민 상담·기사·연례 행사
team-care 고민 상담·연습 불참·실패 뒤 회복
world-story 개인 목표
world-memo 지난 약속과 비밀
world-ask 약속·비밀·데려다주기
world-invite 먼저 청하는 만남
world-place 만난 곳에서 생기는 일
weekend-own 네 사람이 따로 보내는 주말
world-rival 다른 회사 네 팀의 소식
world-work 되풀이되는 업무와 맡긴 일
world-pair 멤버 사이와 맞는 연습
album-take 녹음 · 안무에서 채택한 버전
link-care LINK 챙기는 말
link-casual LINK 일상 톡
link-casual-end LINK 일상 톡 마무리
link-daily LINK 하루 톡
link-daily-later LINK 하루 톡 뒤편
link-events LINK 관계 사건
link-life LINK 생활 이야기
link-voice LINK 화법 지시
me-room 나에게 방
meeting-room 회의실 화면
meeting-scene 회의·결재 장면
member-art 멤버 그림
member-colors 멤버 색
member-practice 멤버가 고른 연습
member-types 멤버 성격
member-work 공백기 프로듀싱
month-report 월말 결재 보고서
morning 아침 창
morning-card 아침 포토카드
name-phone 이름 짓기 휴대폰
naming 회사와 그룹 이름
newsong-live 신곡 공개 라이브
notebook 월말 노트북
notebook-notes 수첩 관찰 노트
notebook-pages 수첩 장
notebook-ui 수첩 화면
offer-card 들어온 일 카드
one-song 데뷔 2주년 콘서트
oneliners 상황별 한마디
open-up 마음 여는 장면
opening 창업 시작
pair-common 두 사람 공통 장면
pair-practice 둘이 정한 연습
personal-pulse 멤버 PULSE
post-ui POST 화면
poster 색이 차는 포스터
poster-photo 멤버가 보내는 사진
practice-lines 연습 중 한 줄
practice-live 연습실 라이브
practice-notes 연습 기록
pressure 돈 압박과 지루함
project-casting 개인 일 캐스팅
project-fandom 개인 일 팬 반응
project-field 개인 일 현장
project-release 개인 일 공개
pulse-aliases PULSE 별명
pulse-bonus PULSE 보너스 사진
pulse-follows PULSE 팔로우
pulse-ids PULSE 아이디
pulse-photos PULSE 사진
pulse-stories PULSE 이야기
pulse-ui PULSE 화면
raising 익숙함과 조합 보너스
recognition 인지도
record-shop 음반 가게
rel-fx-ui 관계 변화 연출
relmap 관계 지도
report-ui 대표에게 보고
return-loop 다시 들어올 때 글
review 첫 정산
review-sources 글 검수 근거
rival-week8 8주 경쟁 팀 이야기
road 데뷔까지 화면
roster-profile 24명 프로필
roster-seeds 24명 이름과 가능성
run-a2 첫 연습 자리 잡기
scene-map 업무별 배경
scene-stand 장면에 서는 멤버
scoop 게시판 소문
script-log-ui 대본 로그 화면
seen-moments 직접 본 장면
series-154 데뷔 뒤 이어지는 이야기
series-80 PULSE 이어지는 이야기
settlement-scenes 정산 장면
seungjae-events 승재 이벤트
sfx 효과음
shoot-partner 화보 제작팀
signpost 목표 미리 알기
songs 데뷔곡
sound-ui 소리 화면(없앤 기능)
speech-edits 말투 고침
stage-day 음악방송 날
start-ui 시작 화면
studio 주간표 글
studio-events 업무 뒤 이벤트
studio-map 장소 지도
studio-scenes 멤버별 업무 장면
studio-week-ui 주간표 화면
support 돈으로 하는 일
talk-rewards 톡 보상
talk-ui 톡 보상 화면
tasks 업무
team-pair 두 사람 상세
team-record 팀 기록
team-ui TEAM 화면
today 오늘 화면
track-names 콘셉트별 곡 이름
turn-ui 가로로 돌리기 안내
tutorial 첫 이틀 배우기
tutorial-scenes 첫 7일 대본
urgent-link 급한 일 LINK
vn-art 대화 배경
voice-clips 목소리
wardrobe 의상
week-art 하루 화면 그림
week-extra 주간 일정 더 보기
week-goals-ui 주간 목표 화면
week-lead-art 집중할 멤버 그림
week-swap-ui 요일 바꾸기
week-themes 월요일 목표 카드
week02-additions 2주 더한 이야기
week03-additions 3주 더한 이야기
week1-review 1주 돌아보기
week2-intros 2주 업무 소개
weekend-scenes 주말 장면
weekly-link 주간 LINK
weekly-missions 주간 목표
weekly-scripts 8~10주 대본
win-art 음악방송 1위 그림
rules 게임 규칙 값
studio-addresses 멤버끼리 호칭
`);
/** 칸 이름 → 한글 이름. 자료마다 뜻이 갈리는 짧은 이름은 넣지 않는다 */
const KEYS = read(`
_about 설명
_note 메모
_todo 남은 일
_hint 도움말
status 상태
source 근거
text 글
who 누구
lines 대사
label 이름표
title 제목
name 이름
options 선택지
choices 선택지
answers 답
answer 답
reply 답장
replies 답장
say 말
member 멤버
members 멤버
open 열림
opening 시작
when 때
from 보낸 사람
room 방
file 파일
topic 주제
category 갈래
handle 아이디
nick 별명
bio 소개
day 날
days 날
week 주차
weeks 주차
comments 댓글
delay 기다림
ask 물음
question 물음
phase 단계
stage 단계
success 성공
fail 실패
skill 실력
art 그림
photo 사진
image 그림
time 시각
minute 분
minutes 분
body 본문
code 번호
place 장소
effects 효과
effect 효과
bg 배경
backgrounds 배경
task 업무
tasks 업무
target 대상
face 얼굴
post 글
posts 글
result 결과
tone 말투
weight 비중
min 최소
max 최대
reason 까닭
note 메모
order 차례
team 팀
company 회사
vocal 보컬
dance 댄스
rap 랩
sender 보낸 사람
enabled 사용
morning 아침
evening 저녁
night 밤
scenes 장면
stories 이야기
events 이벤트
rules 규칙
version 버전
volume 소리 크기
price 가격
cost 비용
deadline 마감
chapter 장
pair 두 사람
screen 화면
entries 목록
items 목록
list 목록
dir 폴더
approach 방식
approaches 방식
kind 종류
type 종류
types 종류
channel 채널
`);
/** 화면에 쓰는 이름: [한글, 영어]. 한글이 없으면 [영어, ''] */
export const fileName = (id) => (FILES.has(id) ? [FILES.get(id), id] : [id, '']);
export const keyName = (k) => (KEYS.has(k) ? [KEYS.get(k), k] : [k, '']);
