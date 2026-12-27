"""기존 게임 원본 → 편성 색인. python3 04-scenario/event-map.py [--check | --record "바꾼 내용" [--pr 번호] [--base origin/main]]"""
import json, re, sys
from pathlib import Path

base = Path(__file__).resolve().parent
game = base.parent / 'game'
def read(f):
    return json.loads((game / (f'data/{f}.json' if '/' not in f else f)).read_text(encoding='utf8'))

def dump(v):
    return json.dumps(v,ensure_ascii=False,separators=(',',':'))

def subset(obj,keys):
    return {k:obj[k] for k in keys.split() if k in obj}

def options(items):
    return [subset(a,'id label when need check delay role') for a in items]

rules=read('config/rules.json')
rows=[]
def add(group,code,title,src,engine,condition,period='조건 발생',cast=None,paths=None,refs=None,**extra):
    assert title and (game/src).is_file() and (game/engine).is_file(),(code,src,engine)
    entry=dict(id=code,title=title,group=group,period=period,condition=condition,cast=cast or [],paths=paths or [],refs=refs or [],src=src,engine=engine)
    entry.update(extra)
    rows.append(entry)
    return entry

def data(f):return f'data/{f}.json'
def core(f):return f'src/core/{f}.ts'
def day(n):return 'DAY '+str(n+1)
def span(a,b):
    return day(a)+(' 이후' if b is None else ' ~ '+day(b) if a!=b else '')
def edges(text):
    return list(dict.fromkeys(re.findall(r'seen:([\w.-]+)',text)))

tut=read('tutorial-scenes')['scenes']
tids={x['id'] for x in tut}
weekly=read('weekly-prologue')
slots={k:(int(d),slot) for slot in ('morning','night') for d,ids in weekly[slot].items() for k in ids}
beats=read('week2-8-day') # DEC-395 하루 중간에 끼는 장면
slots.update({k:(int(d),slot) for slot in ('start','noon','end') for d,ids in beats[slot].items() for k in ids})
# 새 첫 팀 저장의 순서. 같은 날 선택에 따라 갈리는 줄은 같은 묶음으로 표시한다.
first=read('week1-day')
guests={x['id']:x for x in read('rival-week8')}
added={x['id']:x for x in read('event-edits')['scenes']} # 이벤트 관리자에서 넣은 장면
vnCalendar={}
def place(k,d,slot,until=None):
    if k in vnCalendar:return # 첫 주에 본 회상, 낮에 본 장면의 밤 재진입 제외
    if d>=56:return
    table=first if d<7 else beats
    title,clock=table['titles'].get(k, ['', ''])
    nightKey='d4.first' if k.startswith('d4.first-') else 'd4.junhee' if k.startswith('d4.junhee') else k
    if not clock:clock=beats['nights'].get(nightKey,'')
    group=next((v for suffix,v in [('d3.time','준희 약속'),('d3.none','준희 약속'),('d4.junhee','준희 답장'),('d4.first-','먼저 연락한 멤버'),('d5.react-','공개 반응'),('d6.meet-','담당자와 만남'),('d7.rental','대관 답변')] if k.startswith(suffix)),'')
    if k in ['d5.posted','d5.held']:group='공개 여부'
    if k in ['d5.fan','d5.internal']:group='공개 범위'
    if k in ['d6.ask','d6.chair']:group='방문 뒤 선택'
    channel='LINK' if k in ['d1.dm','d1.group','d5.posted','d5.held','d5.react-good','d5.fan','d5.internal','w08.link'] else '메일' if k=='d7.report' else '장면'
    vnCalendar[k]=dict(order=len(vnCalendar)+1,day=[d,d if until is None else until],slot=slot,time=clock,title=title,branch=group,channel=channel)
for k in ['d1.pro-a','d1.pro-b']:place(k,0,'프롤로그')
for k in ['d1.door','d1.call','d1.call-b','d1.meet']:place(k,0,'첫 출근')
for d in range(56):
    for key,tag in [('morning','아침'),('start','연습 전'),('noon','낮'),('end','연습 끝'),('night','밤')]:
        table=first if d<4 else weekly if key in weekly else beats
        for k in table[key].get(str(d),[]):place(k,d,tag)
    for k,x in guests.items():
        if x.get('day',x.get('dayMin'))==d:place(k,d,'조건부',x.get('dayMax'))
    if d in (27,55):place('final.month' if d==27 else 'final.preview',d,'월말 정산 후')
slots.update({k:(v['day'][0],v['slot']) for k,v in vnCalendar.items()})
# 원고 색인에 없는 장면의 이름
for k,x in guests.items():
    if not vnCalendar[k]['title']:vnCalendar[k]['title']=x['chapter']
for k,t in {'w02.link':'2주차 단톡','w08.link':'8주차 단톡','final.month':'첫 달 정산','final.preview':'둘째 달 정산'}.items():vnCalendar[k]['title']=t

for x in tut:
    k=x['id']
    a=x.get('dayMin',x.get('day'))
    b=x.get('dayMax',x.get('day'))
    cond=x.get('when','')
    paths=options(x.get('choice',{}).get('options',[]))
    flags=list(dict.fromkeys(z['when'] for z in x.get('after',[]) if 'when' in z))
    chapter=x.get('chapter') or k
    slot=x['slot']
    group='이전 도입'
    if k in slots or k.startswith('d1.'):
        a,slot=slots.get(k,(0,slot))
        b=a
        group='주간 프롤로그'
        chapter=re.sub(r'^DAY [0-9]+',f'WEEK {a//7+1:02}',chapter)
        if k=='d7.exit':cond='대관 답변 후 · 미납으로 연습실 입장 거절 회상'
        if k=='d2.doha':cond=''
        if k=='d3.front':cond='ans:front'
    if k in vnCalendar:
        c=vnCalendar[k]
        if a<4:cond=''
        chapter=c['title'] or chapter
        c['title']=c['title'] or re.sub(r'^WEEK [0-9]+ · ','',chapter)
        slot=' · '.join(filter(None,[slot,c['time'],c['channel'],c['branch']]))
    add(group,'TUT/'+k,chapter,data('tutorial-scenes'),core('tutscene'),
        slot+' · '+(cond or '해당 순서 도달'),span(a,b),paths=paths,refs=['TUT/'+v for v in edges(cond) if v in tids],
        day=[a,b],flags=flags,action=x.get('end'),choice=x.get('choice',{}).get('id'))

for k,x in added.items():
    c=vnCalendar[k]
    add('이벤트 관리자','TUT/'+k,c['title'],data('event-edits'),core('event-edits'),' · '.join(filter(None,[c['slot'],c['time'],c['channel']])),span(*c['day']),
        paths=options(x.get('choice',{}).get('options',[])),day=list(c['day']),choice=x.get('choice',{}).get('id'))

for x in read('firstweek')['scenes']:
    add('기존 선발 흐름','OLD/'+x['id'],x['id'],data('firstweek'),core('firstweek'),'선발 흐름의 단계별 원고 · 고정 팀과 구분',day(x['day']),
        paths=[dict(step=v['id'],phase=v.get('phase'),options=options(v.get('actions',[]))) for v in x['variants']],day=[x['day']]*2)
for n in [1,2]:
    f=f'day{n}-practice'
    for key,v in read(f).items():
        if isinstance(v,list):
            add('연습 진행','PRACTICE/'+f+'/'+key,f'{n}일차 연습 · '+key,data(f),core(f),'연습 단계별 대사 묶음',day(n-1),day=[n-1]*2,steps=[x['at'] for x in v])

# 데뷔 전후를 따로 판정하는 unlocked()와 동일한 ID 표를 읽는다.
calendar=(game/core('career-scenes')).read_text()
offsets={k:int(v) for k,v in re.findall(r'([승태도준WH]\d+):([0-9]+)',calendar)}
endDay=int(re.search(r'day-debut<(\d+)',calendar)[1])
tasks={x['id']:x['name'] for f in ('tasks','activity') for x in read(f)['tasks']}
context={'practice':'연습','photo':'촬영','drive':'이동','field':'현장','edit':'편집 또는 연습','out':'외출'}
for f in ['duo','studio-events']:
    for x in read(f):
        k=x['id']
        d=offsets.get(k)
        period='데뷔 전' if d is None else f'데뷔 +{d}일 ~ +{endDay-1}일'
        meta=dict(offset=d,until=endDay-1 if d is not None else None,calendar=core('career-scenes'))
        if f=='duo':
            gate=day(rules['duo']['value']['startDay'])+' 이후 평일 · '+context.get(x['context'],x['context'])+' · 참여·결원·당일 기록 확인'
            if x['rewards']:gate+=' · 두 사람의 체력 확인'
            if k=='태05':gate+=' · 도07과 같은 현장에 이어서 편성'
            add('조합극',k,x['title'],data(f),core(f),gate,period,x['pair'],refs=[x['after']] if x['after'] else [],**meta,**subset(x,'place context tag'))
        else:
            limit=rules['studioEvents']['value']
            gate=' · '.join(tasks.get(t,t) for t in x['tasks'])
            if d is not None:
                gate+=' / 활동 중 완료 업무'
                if k!='W15':gate+=' 또는 공백기 주간 기록'
            else:gate+=f" / {limit['firstWeek']}주차 이후 준비기 조건"
            add('야간',k,x['title'],data(f),core(f),gate,period,x.get('cast'),options(x['options']),
                ['TASK/'+t for t in x['tasks'] if t in tasks],**meta,**subset(x,'tasks lead approach trust'),
                follow=f"답변·참여자 및 선택별 지연 확인 · 원 사건 후 {limit['followDays']}일 이내",followDays=limit['followDays'])

liveIds='ceo_fansign_more ceo_prerec_streak ceo_overseas_add act_sasaeng_cam act_schedule_cancel act_fan_obsess'.split()
for x in read('incidents')['incidents']:
    k=x['id'];t=x.get('t',{})
    p={'pre':'데뷔 전','post':'데뷔 후'}.get(t.get('period'),'조건 발생')
    if k in liveIds:p='활동기'
    if k=='ceo_diet_order':p='준비·활동기'
    if k=='birthday':p='생일 아침'
    start=t.get('day') if k!='birthday' else None
    cond=' · '.join(filter(None,[x.get('family'),x.get('side'),x['channel'],day(start)+' 이후' if start!=None else '',
        '생일 당일 별도 호출' if k=='birthday' else '조건 판정 및 추첨' if t else '관련 사건에서 직접 호출']))
    add('돌발·요청','INC/'+k,x['title'],data('incidents'),core('incidents'),cond,p,paths=options(x['options']),day=[start,None] if start!=None else None,
        follow=f"응답 기한 {x['deadline']}분 · 재발 대기 {x['cooldown']}일",**subset(x,'default blocking channel press pair t'))

link=rules['link']
for x in read('link-events')['events']:
    gates=x['gate']
    a=max([int(s[4:]) for s in gates if s.startswith('day:')],default=None)
    b=min([int(s[5:])-1 for s in gates if s.startswith('!day:')],default=None)
    refs=[]
    for s in gates:
        if s.startswith(('done:','pick:','seen:')):refs.append('LINK/'+s.split(':')[1].split('/')[0])
        if s.startswith(('task:','tasks:')):refs+=['TASK/'+k for k in s.split(':')[1].split('>=')[0].split('|') if k in tasks]
        if s.startswith('sjrole:'):refs.append('SJ/seungjae_shoot_role')
    phases=[]
    for i,z in enumerate(x['beats']):
        h=subset(z,'id ch who if req night room')
        if i:h['delay']=z.get('delay',link['gap']['value'])
        if z.get('opts'):
            h.update(options=options(z['opts']),expire=z.get('expire',link['expire']['value']))
        if z.get('missed'):h['missed']=True
        if z.get('unread'):h['unread']=True
        phases.append(h)
    add('LINK 연속','LINK/'+x['id'],x['title'],data('link-events'),core('link-events'),' & '.join(gates),span(a,b) if a!=None else '조건 발생',
        x['members'],phases,list(dict.fromkeys(refs)),day=[a,b] if a!=None else None,gate=gates,follow='새 사건 시작 간격 '+str(link['startGap']['value'])+'일 · 진행 중인 장면 우선')
for i,x in enumerate(read('seungjae-events')['events']):
    r=rules['seungjae']['shoot']['value']
    add('LINK 개인','SJ/'+x['id'],x['title'],data('seungjae-events'),core('seungjae'),'고정 팀 촬영 카드 배치' if not i else '센터 테이크 호출 시 · 재촬영 시간과 도하 참여 확인',
        span(r['minDay'],None) if not i else '조건 발생',r['members'] if not i else ['T01'],options(x['options']),['TASK/'+r['task']] if not i else [],day=[r['minDay'],None] if not i else None)

chat=read('chat')
def excerpt(z):
    if isinstance(z,dict):return excerpt(next(iter(z.values()),''))
    if isinstance(z,list):return excerpt(z[0]) if z else ''
    return str(z)[:36]
for part,group in [('templates','개인톡'),('outsiders','외부 연락'),('group','단톡'),('calls','통화'),('arcs','연속 대화')]:
    for x in chat[part]:
        c=x.get('when') or x.get('start') or {}
        a=c.get('minDay')
        p={'pre':'데뷔 전','post':'데뷔 후'}.get(c.get('period'),'조건 발생')
        title=excerpt(x.get('open') or (x['lines'][0][1] if part=='group' else x.get('lines') or x.get('parts',[{}])[0].get('open')))
        paths=options(x.get('choices',[]))
        for turn in x.get('turns',[]):
            paths.extend(options(turn.get('replies',[])))
        for z in x.get('parts',[]):
            paths.append(subset(z,'id trig topic when'))
        gate=' · '.join(str(x[k]) for k in ['trig','topic','role','time','phase'] if k in x)
        add(group,'CHAT/'+part+'/'+x['id'],title or x['id'],data('chat'),core('chat'),gate or '대화 양식 · 실제 호출 조건은 원본 확인',p,
            paths=paths,day=[a,None] if a!=None else None,when=c,count=x.get('cast'),missed=bool(x.get('missed')),unit='양식')
for x in chat['memberArcs']['list']:
    add('멤버 상태','STATUS/'+x['id'],x['title'],data('chat'),core('link-status'),'상태 메시지·프로필 연동',cast=[x['member']],
        paths=[{'step':str(i+1),'label':excerpt(z['status'])} for i,z in enumerate(x['stages'])],keys=x.get('keys'))
for x in read('weekly-missions'):
    add('주간 미션','WEEK/'+x['id'],x['name'],data('weekly-missions'),core('weekly-missions'),x['category']+' · '+str(x.get('gate') or '선정 조건 확인'),'주간',follow=x['condition'],unit='미션')
# 주간 블록 카드(week-blocks.ts ACTS · DEC-178)가 열리는 시기. 모르는 show 식은 맵을 멈춰 고치게 한다.
wb=rules['weekBlocks']
offer_acts=wb['offers']['value']['acts']
blocks={}
acts=(game/core('week-blocks')).read_text().split('export const ACTS')[1].split('\n];')[0]
acts=acts.replace('name:MW_TEXT.card.name', "name:'"+read('member-work')['card']['name']+"'")
for act,name,body in (re.match(r"(\w+)',cat:\d,(?:care:\d,)?name:'([^']+)',art:'[^']+',(.*)",x,re.S).groups() for x in re.split(r"\n\s*\{id:'",acts)[1:]):
    show=re.search(r"show:(.*?),(?:lock|\n|build)",body)
    if not show:continue
    show=show.group(1).strip()
    care=re.fullmatch(r"careShow\('(\w+)'\)",show)
    if care and act=='mediate':when='중재 제안이 들어왔을 때'
    elif care:when='일정이 열린 뒤'
    elif m:=re.fullmatch(r"fromDay\('(\w+)'\)",show):when=day(wb['fromDay']['value'][m.group(1)])+'부터'
    elif show=='workCardShown':when='공백기 · 작업 중인 곡이 있을 때'
    elif show=='()=>false':when='목록에서 숨김'
    elif show=='s=>videoPairs(s).length>0':when='둘이 호흡이 처음 가득 찬 뒤'
    elif show=="(s,R)=>debutedNow(s)&&tierAtLeast(s,R,'mid')":when='데뷔 후 · 중견 이상'
    else:raise ValueError('주간 블록 show 식 확인 '+act+' '+show)
    jobs=re.findall(r"'(\w+)','(\w+)'\)|task:'(\w+)',approach:'(\w+)'",body)
    jobs=[(a or c,b or d) for a,b,c,d in jobs]
    if act=='studio' and show=='workCardShown':
        jobs=[('prod_session',a['id']) for a in next(t for t in read('tasks')['tasks'] if t['id']=='prod_session')['approaches']]
    if care:jobs=[re.search(r"\n  "+care.group(1)+r":\{task:'(\w+)',approach:'(\w+)'",(game/core('care')).read_text()).groups()]
    if act in offer_acts:jobs=[(offer_acts[act],'')]
    for task,approach in jobs:
        text='주간 블록 '+name+(f'({approach})' if approach else '')+' · '+when+(' · 들어온 제안으로 열림' if act in offer_acts else '')
        blocks.setdefault(task,[]).append(text)
assert set(offer_acts.values())<=set(blocks) and 'train_open' in blocks,blocks
activity=read('activity')
prep={t:(p['weeks'],kind) for p in activity['prepWeeks'] for kind in ['fixed','cards'] for t in p[kind]}
for f in ['tasks','activity']:
    for x in read(f)['tasks']:
        k=x['id'];gate=x['area'];p='조건 발생'
        if k in prep:
            weeks,kind=prep[k];p='컴백 준비'
            gate+=f" · 준비 {min(weeks)+1}~{max(weeks)+1}주차 "+('고정' if kind=='fixed' else '카드')
        elif f=='activity':p='활동기'
        elif k=='ext_fee':p='데뷔 후'
        if k in blocks:gate+=' · '+' / '.join(blocks[k])
        add('업무','TASK/'+k,x['name'],data(f),core('activity' if f=='activity' else 'tasks'),gate,p,paths=options(x.get('approaches',[])),unit='업무',**subset(x,'minutes arity skill apt nocheck'))
for x in read('studio-scenes'):
    add('개인 연습','STUDIO/'+x['id'],x['mode']+' · 개인 연습',data('studio-scenes'),core('studio-scenes'),'개인 연습 및 재회 원고',cast=[x['id']],paths=[k for k in ['ask','lesson','talk','later','returnScene'] if x.get(k)])
market=rules['notebook']['personalSettlement']['value']['casting']
release=market['release'];fan=release['fandom']
for k,name in zip(['advert','acting','editing','lyrics','music'],['광고','연기','편집','작사','작곡']):
    f=read('project-field')[k]
    root='JOB/'+k+'/'
    add('개인 활동',root+'cast',name+' · 섭외',data('project-casting'),core('project-casting'),'제안 및 후보 확인',paths=['지원','추천','결과'])
    add('개인 활동',root+'field',name+' · '+f['title'],data('project-field'),core('project-field'),'예약 당일 · 출석·미정산 · 재촬영은 체력 확인',paths=[dict(id=u,label=v) for u,v in f['choices'].items()],refs=[root+'cast'])
    add('개인 활동',root+'release',name+' · 공개',data('project-release'),core('project-release'),'현장 판정 후 '+str(release['delay'][k])+'일 · 성과 등급 고정',paths=list(read('project-release')[k]),refs=[root+'field'],delay=release['delay'][k])
    add('팬덤',root+'fan',name+' · 공개 후 반응',data('project-fandom'),core('project-fandom'),f"공개 후 {fan['delay']}일 · 2명 이상 · 인지도와 최근 {fan['recentDays']}일 연속 공개 여부",paths=list(read('project-fandom')[k]),refs=[root+'release'],delay=fan['delay'])
    add('팬덤',root+'reply',name+' · 대응',data('fandom-response'),core('fandom-response'),'해당 팬덤 대응 안건 확인',paths=list(read('fandom-response')['actions']),refs=[root+'fan'])
for k,v in read('casting-interventions').items():
    assert k in read('casting-followups')
    add('섭외 조합','CAST/'+k,'개인 섭외 · 두 멤버의 조율',data('casting-interventions'),core('project-casting'),'해당 조합과 순서 확인',cast=k.split(':'),paths=options(v),follow='선택별 후일담',related=data('casting-followups'))
config=market['response']['promise']
for k,v in read('fandom-promise').items():
    days=config['nextDays'] if v['when']=='tomorrow' else 0
    add('약속','PROMISE/'+k,v['title'],data('fandom-promise'),core('fandom-promise'),f"후속 답장과 당사자 일치 · 예약 +{days}일",cast=[v['member']],paths=['이행','한 차례 연기','취소'],delay=days,follow='취소한 경우에만 회복 예약')
    z=read('fandom-repair')[k]
    add('관계 회복','REPAIR/'+k,v['title']+' · 회복',data('fandom-repair'),core('fandom-repair'),f"약속 취소 후 {config['repair']['days']}일 경과",cast=[v['member']],paths=['사과',z['action'],'중단'],refs=['PROMISE/'+k],delay=config['repair']['days'])

def system(k,title,file,gate,choices=(),period='조건 발생',refs=None,group='주요 사건',src=None,cast=None):
    path=core(file) if '/' not in file else file
    add(group,k,title,src or path,path,gate,period,cast,list(choices),refs)
system('PHOTO/record:T01','첫 녹음','first-takes','승재가 팀에 있는 상태로 녹음 완료 · 최초 해금',['하트','LINK 사진첩'],'컴백 준비',['TASK/act_prep_record'],'CG',cast=['T01'])
system('SHOW/meeting','콘셉트 회의','concept','컴백 준비 회의 진입',['센터·파트','예산','콘셉트','타이틀'],'컴백 준비')
system('SHOW/shift','컴백 일정 조정','activity','일정 변경 제안 가능 시',['앞당기기','미루기'])
system('SHOW/ending','방송 엔딩 준비','ending','예정된 생방송·사전 녹화',['개인','조합'],'활동기')
for x in activity['awards']:
    system('PRIZE/'+x['id'],x['name'],'activity','시상 판정 · 해당 회차의 성적 및 자격 확인',read('life')['awards']['kinds'],'데뷔 후',src=data('activity'))
system('SHOW/plan','콘서트 예약','shows','공연장·일정·공연안 판정')
system('SHOW/rescue','공연 흥행 부진','shows','공연일 이내 · 부진 판정 · 구제책 미사용',['할인','초대','취소'],refs=['SHOW/plan'])
system('LIFE/exit','탈퇴 면담','exit','위기 누적 후 야간 판정',['대화','금전 협상','잔류·이탈'],src=data('life'))
system('LIFE/press','기사 대응','press','기사 유형이 지정된 사건',['덮기','밝히기','기다리기'],refs=['INC/'+x['id'] for x in read('incidents')['incidents'] if x.get('press')],src=data('life'))
for k,title,choices in [('sports','운동대회',['참가','거절','부상']),('masked','복면 예능',['섭외','라운드','정체 공개'])]:
    system('LIFE/'+k,title,'life','방송 제안 도착 후',choices,src=data('life'))
for k,title,gate,refs in [('fans','팬 1만 돌파','코어와 라이트 팬 합계 첫 상향 돌파',[]),('rookie','신인상','미열람 V 어워즈 결과에 신인상 포함',['PRIZE/v_awards']),('deposit','첫 입금','월말 정산서 전부 처리 · 첫 양수 지급 멤버 존재',[])]:
    system('MILE/'+k,title,'src/ui/milestones.ts',gate,refs=refs)
system('MONTH/grade','월말 유형 공개','src/ui/reveal-flow.ts','이전 유형에 없던 배지 획득 · 월말 보고서 닫기',period='월말')
song=read('one-song')
system('END/one-song',song['title'],'one-song','기념 공연일 도달·첫 팀 전원 · 공연장 및 첫날 기록별 분기',options(song['routes']),'졸업',src=data('one-song'))

for member,topics in read('fandom-reply')['answers'].items():
    delay=market['response']['followupDays'][member]
    for topic,opts in topics.items():
        job=topic in release['delay']
        code='REPLY/'+member+'/'+topic
        gate=f"대응 +{delay}일 아침 · 마지막 메시지 도착·미답변·멤버 재적 확인"
        if member=='T01' and job:gate+=' · 관망 시 당일 먼저 연락 가능'
        refs=['JOB/'+k+'/reply' for k in release['delay'] if not job or topic==k]
        add('팬덤 후속',code,member+' · '+topic+' 후일담',data('fandom-reply'),core('fandom-reply'),gate,cast=[member],
            paths=[dict(label=o['text'],**subset(o,'effect appointment')) for o in opts],refs=refs,delay=delay,related=data('fandom-followup'))
        for o in opts:
            if 'appointment' in o:
                target=next(v for v in rows if v['id']=='PROMISE/'+o['appointment'])
                assert target['cast']==[member]
                target['refs'].append(code)
for k,v in read('fandom-promise').items():
    add('관계 변화','HISTORY/'+k,v['title']+' · 다음 반응',data('fandom-attitude'),core('fandom-attitude'),
        f"해당 멤버가 실제로 마친 약속 최근 {config['historySize']}건 · 마지막 이행과 회복 행동 확인",cast=[v['member']],
        paths=['연속 이행','재이행 또는 회복 행동','경계'],refs=['PROMISE/'+k,'REPAIR/'+k])
for i,x in enumerate(read('feed')['buzz']):
    add('PULSE 반응','BUZZ/'+str(i+1),x['title'],data('feed'),core('feed'),x['on']+' · '+x['tag'],unit='양식',signal=x['on'])
# 첫 팀 8주 PULSE. 원고의 발행 창과 선행 공개 자료를 그대로 읽는다.
early=(game/core('early-pulse')).read_text(encoding='utf8')
early_rows=re.findall(r"\{key:'([^']+)',day:(\d+),source:'([^']+)',topic:'[^']+',(?:tag|author):'[^']+',\s*text:'([^']+)'",early)
assert len(early_rows)==early.count("{key:'"), 'early-pulse 원고의 필드 순서를 확인하세요'
sources={'lineup':'명단 기사','intro':'첫 인사 공개','profile':'프로필 4장 공개','film':'단체 연습 영상 공개',
         'held':'첫 인사 보관 중','nova':'NHF 데뷔 기사','rain':'출연분 정리','vote':'예전 문자 투표',
         'school':'학교 축제 영상','birthday':'생일 글','call':'모닝콜 계정 공지'}
for key,d,source,title in early_rows:
    a=int(d)
    add('PULSE 대화','EARLY/'+key,title.split(r'\n')[0],core('early-pulse'),core('feed'),sources[source]+' · 한 번',
        span(a,a+2) if a else '첫 주 명단 공개 시',day=[a,a+2 if a else 6],unit='양식')
add('LINK 개인','EARLY/saved-intro','어제 읽어 준 인사말',core('story-channels'),core('story-channels'),
    '첫 인사를 보관한 상태 · 승재와 준희 재적',day(33),['T01','T20'],day=[33,33])
for k,lines in read('pulse-stories')['threads'].items():
    add('PULSE 대화','PULSE/'+k,lines[0][1],data('pulse-stories'),core('pulseStories'),f'스레드 {k} · {len(lines)}개 발화',unit='양식')
for k,v in read('first-takes').items():
    system('TAKE/'+k,v[0],'src/ui/MemberTakes.tsx','첫 기록·성장 화면용 멤버별 원고',group='성장 기록',src=data('first-takes'),cast=[k])
for n,title,gate in [(5,'금요일 댓글 확인','WEEK 05 · 첫 인사 게시와 댓글 두 개 확인'),(6,'토요일 점심 투표','WEEK 06 · 토요일 개인 일정 전'),(7,'일요일 저녁 답장','WEEK 07 · 일요일 개인 일정 후')]:
    f='day'+str(n)
    start,end={5:(32,33),6:(40,40),7:(48,48)}[n]
    system('FIRST/'+f,title,f,gate,options(read(f).get('options',read(f).get('answers',[]))),span(start,end),group='첫 주 연락',src=data(f))
    rows[-1]['day']=[start,end]
schedule=rules['opening']['fixed4Schedule']['value']
nova=schedule['novaDebutDay']
system('RIVAL/nova','라이벌 선데뷔','rival','고정 팀 진행 · 우리 데뷔일과 독립',period=day(nova),group='라이벌',src=data('first-cast'))
rows[-1]['day']=[nova,nova]
system('FIRST/offer','첫 고정 제안','fixed-offer','고정 팀 손패 배부 후 · firstWeek08이면 DAY 8, 그 외 '+day(schedule['offerDay']),refs=['TASK/'+schedule['offerTask']],group='첫 주 연락')
system('LINK/vocal-request','승재의 금요일 보컬 요청','weekly-link','고정 팀 · 월~목 · 금요일 편성 변경 가능 · 승재 미응답 대화 없음',period='DAY 8 이후',group='LINK 개인',src=data('weekly-link'),cast=['T01'])
rows[-1]['day']=[7,None]
system('SONG/demo','데뷔곡 제작','song','데뷔곡 회의 진입 조건 충족',['데모','편곡','파트','테이크','공개'],'데뷔 전',group='프로듀싱')
system('ALBUM/tracks','앨범 제작','album-producing','제작안과 팀 역할 확인',['트랙','파트 배분','발매 확정'],'컴백 준비',['SHOW/meeting'],'프로듀싱')
system('ALBUM/teaser','공개 일정','teaser-plan','공개일 도래 · 이미 공개된 단계 제외',['콘셉트 포토','트랙리스트','영상 티저','선택 MV'],'컴백 준비',['SHOW/meeting','SHOW/shift'],'프로듀싱')
system('COMPANY/tier','체급 승급 제안','company','월 마감 시 승급 조건 충족',['수락','보류'],'월말',group='회사 운영')
system('COMPANY/cut','구조조정','company','비용 절감 안건 발생',period='월말',group='회사 운영')
system('COMPANY/invest','투자 제안','company','재무 제안 생성 시',['투자','거절'],group='회사 운영')
system('CAREER/promotion','매니저 승진 심사','manager-career','승진 자격 검토 및 미처리 심사 확인',period='월말',group='회사 운영')
system('CAREER/pay','연봉 협상','manager-career','협상 가능 조건 확인',group='회사 운영')
system('SOLO/conflict','개인 일정과 팀 일정 중복','solo-career','멤버 일정 중복 시 가능한 조정안 조회',group='개인 활동')
system('WEEKEND/invite','주말 약속','weekend','약속 제안과 응답 확인',period='주말',group='주말')
system('WEEKEND/action','주말 일정','weekend','주말 행동과 예약 상태 확인',['자기계발','약속','조사','휴식'],'주말',group='주말')
system('POST/offer','제안 검토','post','미처리 제안·기한·일정 확인',['일정 조정','답장'],group='POST')
system('POST/check','게시 전 검수','wordReview','원고·검수 대상과 단서 확인',group='POST')
ann=rules['idol']['monthDays']['value']*rules['groupLevel']['value']['months']
system('END/show','졸업 공연','group-level','기념일 도달 · 공연 미확정 · 최고 레벨이면 대형',['소형','대형'],f'데뷔 +{ann}일 이후',group='졸업')
rows[-1]['offset']=ann
# 관계 장면 B01~B18(DEC-176 단계 · 원화 25장). 그날 그 멤버가 함께한 업무 뒤 다음 아침, 하루 한 장면.
bond=read('bond-scenes')
names={'practice':'연습','record':'녹음','outside':'외부 일정','shoot':'촬영','broadcast':'방송','meeting':'미팅'}
NAMES={'T01':'승재','T02':'태건','T03':'도하','T20':'준희'}
def bond_when(w,member,cg=True):
    out=[' 또는 '.join(names[t[1:]] if t.startswith('@') else t for t in w.get('tasks',[]))+' 업무에 '+NAMES[member]+(' · '+'·'.join(NAMES[x] for x in w['with']) if w.get('with') else '')+' 참여']
    if w.get('stage'):out.append(f"관계 {w['stage']}단계 이상")
    if w.get('debut'):out.append('데뷔 후')
    if w.get('minDays'):out.append(f"주문 {w['minDays']}일 뒤")
    out.append(f"DAY {bond['rules']['firstDay']+1} 이후")
    if cg:out.append(f"원화 장면 사이 {bond['rules']['cgGap']}일")
    return ' · '.join(out)
for x in bond['scenes']:
    add('관계 장면','BOND/'+x['id'],NAMES[x['member']]+' · '+x['title'],data('bond-scenes'),core('bond-scenes'),bond_when(x['when'],x['member'],'cut' in x)+('' if 'cut' in x else ' · 원화 없음(편성표대로)'),
        cast=[x['member']],paths=[c['label'] for c in x.get('choices',[])],refs=['BOND/'+a for a in x['when'].get('after',[])],cut=x.get('cut',''),draft=x['status'])
o=bond['order'];k=bond['drink']
add('관계 장면','BOND/B16-P',NAMES[o['member']]+' · '+o['title'],data('bond-scenes'),core('bond-scenes'),bond_when(o['when'],o['member'],False)+' · 원화 없음',
    cast=[o['member']],paths=[c['label'] for c in o['choices']],draft=o['status'])
add('관계 장면','BOND/B16',NAMES[k['member']]+' · '+k['title'],data('bond-scenes'),core('bond-scenes'),bond_when(k['when'],k['member'])+' · B16-P에서 고른 음료로 분기',
    cast=[k['member']],paths=[c['label']+' → '+k['branches'][c['id']]['cut'] for c in o['choices']],refs=['BOND/B16-P'],cut='B16-drinks B16-water',draft='확정·초안')
for m in NAMES:
    c=bond['chains'][m]
    gate=' · '.join(c['gate'])
    add('관계 장면','BOND/B17-'+m,NAMES[m]+' · '+c['topic']+' · 거리감',data('bond-scenes'),core('bond-scenes'),
        f"LINK {c['from']} 약속 뒤({gate}) · 약속이 꼬이는 날 미루는 답 → 재확인에서 또 미룸 → {bond['rules']['stepGap']}일 뒤 B17",
        cast=[m],paths=[y['label'] for y in c['start']['choices']],refs=['LINK/'+c['from']],cut='B17-'+m,draft='초안')
    add('관계 장면','BOND/B18-'+m,NAMES[m]+' · '+c['topic']+' · 회복',data('bond-scenes'),core('bond-scenes'),
        f"B17에서 수습 행동을 고른 뒤 원화 간격 지나 같은 업무",cast=[m],refs=['BOND/B17-'+m],cut='B18-'+m,draft='초안')
# First-team series: source IDs are scoped to keep old LINK and PULSE keys independent.
series_names={'표승재':'T01','진태건':'T02','남도하':'T03','안준희':'T20'}
series_groups={'A':'앨범 비하인드','L':'LINK 개인','H':'공백기 생활','F':'팬덤','E':'재평가','R':'관계 장면','G':'성장 기록','C':'회사 운영','Z':'공연 후일담'}
for story in read('series-154'):
    sid=story['id']
    part=sid[0]
    cast=[v for k,v in series_names.items() if k in dump(story)]
    refs=['END/one-song'] if part=='Z' else ['SERIES/L13'] if sid=='L18' else ['SERIES/L02'] if sid=='E05' else ['SERIES/F%02d'%(int(sid[1:])-1)] if part=='F' and int(sid[1:])%2==0 else []
    add(series_groups[part],'SERIES/'+sid,story['title'],data('series-154'),core('series'),story['gate'],cast=cast,paths=options(story['options']),refs=refs)
for item in read('series-80'):
    sid=item['id']
    add('POST' if item['review'] else 'PULSE 대화','SERIES/'+sid,sid+' · '+item['text'].splitlines()[0],data('series-80'),core('personal-pulse'),item['gate'],'데뷔 후',[item['member']],refs=['SERIES/'+item['parent']] if item['parent'] else [])
conditional=read('conditional-276')
for story in conditional['episodes']+conditional['posts']:
    sid=story['id']
    part=sid[0]
    if part=='P':
        group='POST' if story['review'] else 'PULSE 대화'
        cast=[story['member']]
    else:
        group='공연 준비' if part=='Z' else series_groups[part]
        cast=[v for k,v in series_names.items() if k in dump(story)]
    refs=['SERIES/'+story['ref']] if story.get('ref') else []
    add(group,'SERIES/'+sid,story['title'],data('conditional-276'),core('conditional'),story['gate'],'데뷔 후',cast=cast,paths=options(story.get('options',[])),refs=refs,offset=story['after'])
index={r['id']:r for r in rows}
assert len(index)==len(rows)
index['END/one-song']['refs']=['END/show']
index['END/one-song']['offset']=ann
for k,period,cond in [('sports','데뷔 후','대회 전 초대 · 최소 팀 인원 충족'),('masked','공백기','데뷔 후 공백기 · 기존 섭외 없음 · 최소 간격과 추첨')]:
    index['LIFE/'+k].update(engine=core('annual'),period=period,condition=cond)
for x in read('studio-events'):
    k=x['id'];r=index[k]
    if k not in offsets:continue
    reason={'W05':'광고·연기 현장 완료','W14':'약속 이행','W15':'실제 라이브 필요'}.get(k,'전원 루틴과 휴식 기록' if x.get('approach')=='dorm' else '산책 또는 관계 대화')
    r['condition']=r['condition'].split(' / ')[0]+' · 활동 업무 성공 / '+('공백기 주간 결산 · ' if k!='W15' else '')+reason
# 관련 기록은 탐색 경로다. OR 조건이나 취소 경로를 필수 선행으로 바꾸지 않는다.
for x in read('weekly-missions'):
    r=index['WEEK/'+x['id']]
    r['condition']=('2주차 고정 · 3주차부터 후보' if 'legacy' in x else '3주차부터 후보')+' · '+r['condition']
    r['day']=[7 if 'legacy' in x else 14,None]
for r in rows:
    k=r['id']
    if r['group']=='PULSE 반응':
        s=r['signal']
        if 'INC/'+s in index:r['refs'].append('INC/'+s)
        if s.startswith('award_'):r['refs']+=['PRIZE/'+x['id'] for x in activity['awards']]
        for prefix,target in [('sports_','LIFE/sports'),('masked_','LIFE/masked'),('exit_','LIFE/exit'),('rival_debut','RIVAL/nova'),('press_','LIFE/press'),('draft_','POST/check')]:
            if s.startswith(prefix):r['refs'].append(target)
    if k.startswith('LINK/') and any(g.startswith(('song','changedVerse')) for g in r.get('gate',[])):r['refs'].append('SONG/demo')
    if k.startswith('SJ/') and not r['refs']:r['refs'].append('SONG/demo')
    if k=='LIFE/exit':r['refs'].append('INC/exit_after')
    if k=='INC/sports_injury':r['refs'].append('LIFE/sports')
    if r['group']=='조합극' and k=='도07' and '태05' not in r['refs']:r['refs'].append('태05')
    if k.startswith('TASK/act_prep_'):r['refs'].append('SHOW/meeting')
    if k.startswith('TUT/'):
        r['cast']=sorted(set(z.get('who') for z in next(x['lines'] for x in tut+list(added.values()) if x['id']==k[4:]) if z.get('who') in ('T01','T02','T03','T20')))
    if r.get('lead') in ['T01','T02','T03','T20'] and r['lead'] not in r['cast']:r['cast'].append(r['lead'])
    if r['group']=='LINK 연속':
        for g in r['gate']:
            if g.startswith('has:'):r['cast']=list(dict.fromkeys(r['cast']+g[4:].split('+')))
    if r['group']=='야간' and r['offset'] is None:r['day']=[(rules['studioEvents']['value']['firstWeek']-1)*7,None]
    if r['group']=='조합극':r['day']=[rules['duo']['value']['startDay'],None]
    if r['group']=='돌발·요청' and k!='INC/birthday' and r.get('t'):
        lines=(game/r['engine']).read_text().splitlines()
        pos=next((i for i,s in enumerate(lines) if s.startswith('  '+k[4:]+': (st,')),None)
        if pos!=None:r['line']=pos+1
    r['refs']=list(dict.fromkeys(r['refs']))
    if r.get('offset')!=None:assert r['offset']>=0
    if k[4:] in vnCalendar and k.startswith('TUT/') and r['day'][0]>=7:r['route']='주간 본편'
    elif r['group'] in ['주간 프롤로그','이전 도입']:r['route']='도입·첫 주'
    elif r['group'] in ['개인 활동','섭외 조합','팬덤','팬덤 후속','약속','관계 회복','관계 변화']:r['route']='개인 활동·후속'
    elif r['group'] in ['단톡','외부 연락','연속 대화','통화','개인톡','멤버 상태','LINK 연속','LINK 개인']:r['route']='LINK·전화'
    elif r['group'] in ['공연 후일담','공연 준비']:r['route']='결산·수상·졸업'
    elif r['group'] in ['공백기 생활','재평가','야간','조합극','개인 연습','주간 미션','성장 기록','관계 장면']:r['route']='육성·일상'
    elif r['group'] in ['돌발·요청','회사 운영'] or k in ['LIFE/exit','LIFE/press']:r['route']='회사·돌발 대응'
    elif r['group'] in ['PULSE 반응','PULSE 대화','POST']:r['route']='PULSE·POST'
    elif r['group'] in ['첫 주 연락','연습 진행','기존 선발 흐름','이벤트 관리자']:r['route']='도입·첫 주'
    elif k.startswith(('END/','MILE/','MONTH/','PRIZE/')):r['route']='결산·수상·졸업'
    elif r['group']=='주말':r['route']='주말'
    elif r['group']=='업무' and not k.startswith('TASK/act_'):r['route']='일반 업무'
    else:r['route']='제작·활동'

for r in rows:
    for ref in r['refs']:assert ref in index and ref!=r['id'],(r['id'],ref)
    if r.get('day'):
        a,b=r['day']
        assert a is not None and (b is None or a<=b)
    if r.get('related'):assert (game/r['related']).is_file()
    if 'unit' not in r:r['unit']='시스템' if r['src'].startswith('src/') else '사건·장면'
assert all(index[k]['offset']==v for k,v in offsets.items())
assert {r['id'] for r in rows if r['group'] in ('야간','조합극')}=={x['id'] for f in ('duo','studio-events') for x in read(f)}
assert not any(r['id'].startswith('OTR-') for r in rows)
# 한 항목당 대표 유형 하나. 미분류·중복·삭제된 ID를 기본값으로 덮지 않는다.
def unique_keys(pairs):
    obj={}
    for k,v in pairs:
        if k in obj:raise ValueError('중복된 분류 키 '+k)
        obj[k]=v
    return obj

catalog=json.loads((base/'event-types.json').read_text(encoding='utf8'),object_pairs_hook=unique_keys)
types=catalog['types']
if set(types)!=set('MAIN PERSONAL UNIT BOND PROMISE TRAINING CAREER MANAGEMENT CRISIS DAILY CALENDAR MILESTONE'.split()):
    raise ValueError('확정된 12개 유형을 확인하세요')
by_id=catalog['byId']|{'TUT/'+k:'MAIN-COMMON' for k in added}
if set(index)!=set(by_id):
    raise ValueError(f'미분류 {sorted(index.keys()-by_id.keys())} · 원본 없음 {sorted(by_id.keys()-index.keys())}')
for r in rows:
    code=by_id[r['id']]
    primary,_,sub=code.partition('-')
    if primary not in types or sub not in types[primary]['subtypes']:
        raise ValueError(f"유형 오류 {r['id']} {code}")
    r.update(type=primary,subtype=code)
# 배치 문법(event-layout-rules.mjs)이 읽는 제약. lock = 게임 코드가 그 날이나 앞뒤 장면에 묶어 둔 이유
def lock_of(k,c):
    d=c['day'][0]
    if k in added:return ''
    if c['slot'] in ('프롤로그','첫 출근'):return '게임을 시작하는 장면이에요.'
    if c['slot']=='월말 정산 후':return '월말 정산 화면이에요.'
    if c['channel']!='장면':return 'LINK와 메일은 앞 장면을 따라 보내져요.'
    if c['day'][0]!=c['day'][1]:return '조건이 맞는 날에 나와요.'
    if d==0:return '팀 이름 짓기와 첫 연습에 이어져 있어요.'
    if d in (32,40,48):return {32:'첫 공식 글',40:'토요일 점심 약속',48:'일요일 대관 답변'}[d]+' 화면이 이 날에 맞춰 있어요.'
    if k.startswith(('d3.time','d3.none','d3.front')):return '준희와 약속한 다음 날이에요.'
    if k in ('w02.office','w02.link','d3.night','d4.group'):return '같은 날 LINK 대화가 이어져요.'
    if k=='w04.open' or k.startswith(('d4.junhee','d4.first')):return '먼저 연락할 멤버를 고르는 밤이에요.'
    if k=='d2.junhee':return '다음 날 아침 약속에 이어져 있어요.'
    if k in ('w8.pay','w08','w8.again'):return '한 장면을 셋으로 나눈 날이에요.'
    return ''
chain={'w02.lesson':['w2.brow'],'d3.files':['w3.files'],'w3.retake':['d3.files'],'d3.time-a':['d2.junhee'],'w03.side-cover':['w3.files'],'w4.intro':['d4.morning'],'d2.office':['d2.morning'],'w02.office':['w02.monitor']}
raw_when={x['id']:x.get('when','') for x in tut}|{k:x.get('when','') for k,x in guests.items()}
stage={x['id']:x.get('art','') for x in tut}|{k:x.get('art','') for k,x in (guests|added).items()}
for k,c in vnCalendar.items():
    first_=c['day'][0]<7
    night=beats['nights'].get(re.sub(r'^(d4\.(?:junhee|first)).*',r'\1',k))
    c.update(when=raw_when.get(k,''),art=stage.get(k,''),lock=lock_of(k,c),named=k in (first if first_ else beats)['titles'],after=chain.get(k,[])+[v for v in re.findall(r'(?<!!)seen:([\w.-]+)',raw_when.get(k,'')) if v in vnCalendar and k!='w03.side-cover'])
    c['timed']=c['named'] or (night is not None and not first_)
    c['night']=c['slot']=='조건부'
    if k in added:c['added']=True
# 1~8주 장면의 글과 바뀐 기록
sys.dont_write_bytecode = True
import event_changes as changes
assert all(c['title'] for c in vnCalendar.values())
scenes=json.loads((base/'event-scenes.json').read_text(encoding='utf8'))
assert scenes.keys()==vnCalendar.keys()-{'final.month','final.preview'},sorted(scenes.keys()^vnCalendar.keys())
now=changes.state(vnCalendar,scenes)
if '--record' in sys.argv:
    opt=lambda k,d=None:sys.argv[sys.argv.index(k)+1] if k in sys.argv else d
    changes.record(base,now,scenes,opt('--record'),int(opt('--pr',0)) or None,opt('--base','origin/main'),opt('--before'))
book=json.loads((base/'event-changes.json').read_text(encoding='utf8'))
moved=changes.drift(book['now'],now)
if moved:
    print('1~8주 장면이 기록과 다릅니다\n  '+'\n  '.join(moved)+'\n의도한 변경이면 python3 04-scenario/event-map.py --record "바꾼 내용"')
    if '--check' in sys.argv:sys.exit(1)
print({t:sum(r['type']==t for r in rows) for t in types})
db=dict(version=4,vnCalendar=vnCalendar,types=types,scope='기존 정의 색인 · 동일 사건의 원고와 업무, 결과, 양식을 구분. 실플레이 발생 횟수와 다름.',clock='day는 입사일 0 기준, offset은 데뷔일 0 기준. 끝 포함. refs는 탐색용 관련 ID이며 필수 조건의 논리식이 아님.',month=rules['idol']['monthDays']['value'],live=rows)
# 검토 중인 원고와 확정된 편성은 실플레이 원본 수에 합산하지 않는다.
plan=json.loads((base/'bond-plan.json').read_text(),object_pairs_hook=unique_keys)
for key,item in plan.items():
    if key!='B16-P': assert item['type'].removeprefix('BOND-') in types['BOND']['subtypes']
    if 'requires' in item: assert item['requires'] in plan
assert plan['B17']['routes'].keys()==plan['B18']['routes'].keys()=={'T01','T02','T03','T20'}
for member,route in plan['B17']['routes'].items():
    assert member in index[route['from']]['cast']
b16=plan['B16']
assert b16['branches'].keys()==plan['B16-P']['choices'].keys()
for choice,v in b16['branches'].items():
    assert v['cg']==('water' if choice=='water' else 'drinks')
    assert (game/'public'/b16['art'][v['cg']]).is_file()
db['bondPlan']=plan
sys.dont_write_bytecode = True
from cg_index import inventory
db['cg'] = inventory(game, index)
def pack(db):return (dump({k:v for k,v in db.items() if k!='live'})[:-1]+',\n"live":[\n'+',\n'.join(map(dump,rows))+'\n]}').replace('</','<\\/')
template=(base/'event-map-view.html.in').read_text().rstrip()
assert template.count('DATAHERE')==1
places=read('scene-stand')['places']
rules_js=re.sub(r'^export ','',(base/'event-layout-rules.mjs').read_text(encoding='utf8'),flags=re.M)
admin=(base/'event-admin-view.html.in').read_text(encoding='utf8').rstrip()
assert admin.count('RULESHERE')==admin.count('DATAHERE')==1
pics={c['event'][4:]:c['file'] for c in db['cg'] if (c.get('event') or '').startswith('TUT/') and c.get('local')}
admin_data=dump(dict(calendar=vnCalendar,scenes=scenes,ends=json.loads((base/'event-ends.json').read_text(encoding='utf8')),changes=book['log'],places=places,pics=pics)).replace('</','<\\/')
(outputs:=[]).append(('event-admin.html',admin.replace('RULESHERE',rules_js).replace('DATAHERE',admin_data)))
outputs+=[('event-map.json',pack(db)),('event-map.html',template.replace('DATAHERE',pack(db)))]
for name,value in outputs:
    path=base/name
    if '--check' in sys.argv:
        if not path.exists() or path.read_text(encoding='utf8')!=value+'\n':sys.exit('갱신 필요 '+path.name)
    else:path.write_text(value+'\n',encoding='utf8')
print(len(rows),'records,',len(set(x['group'] for x in rows)),'groups,',sum(len(x['refs']) for x in rows),'references')
