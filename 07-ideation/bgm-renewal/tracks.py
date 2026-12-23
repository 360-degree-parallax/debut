# 1차 게임 수록곡: BGM_WORK=작업폴더 python3 tracks.py [title home rest night call report]
# render.py의 악기 재생을 씀. 추가로 dl/gt(SpanishClassicalGuitar-SFZ-20190618, freepats, CC0)가 필요.
# 결과: 작업폴더/game/곡.wav · ogg(Opus 96k) · mp3(128k), -17.2 LUFS, 반복 이음새 접음
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from render import *
import render
# ---------- 악보. 선율 = 음 박 · 반주 = 한 마디를 똑같이 나눈 칸(_ 쉼, + 함께) ----------
def bar4(s):return [x.strip() for x in s.strip().split('|')]
HOME=dict(bpm=96,rub=.45,sw=0,ped=1,gt='B',bass=1,secs=[
 ('I',bar4("R 4|R 4|R 4|R 2 A4 .5 B4 .5 C5 1"),bar4("G2 D3 B3 D3 G3 D3 B3 D3|F#2 D3 A3 D3 F#3 D3 A3 D3|E2 B2 G3 D4 G3 B2 G3 D4|C3 G3 D4 G3 E4 G3 D4 G3"),.45),
 ('A',bar4("D5 .5 B4 .5 G4 1 R .5 A4 .5 B4 1|A4 1.5 D5 .5 D5 2|E5 .5 D5 .5 B4 1 R .5 D5 .5 E5 1|G5 1.5 E5 .5 D5 2|D5 .5 B4 .5 G4 1 R .5 A4 .5 B4 1|C5 1.5 B4 .5 A4 1 E5 1|D5 1 C5 .5 A4 .5 F#4 1 A4 1|G4 3 R 1"),
  bar4("G2 D3 B3 D3 G3 D3 B3 D3|F#2 D3 A3 D3 F#3 D3 A3 D3|E2 B2 G3 D4 G3 B2 G3 D4|C3 G3 E4 G3 C4 G3 E4 G3|B2 G3 D4 G3 B3 G3 D4 G3|A2 E3 C4 E3 G3 E3 C4 E3|D3 A3 C4 A3 F#3 A3 C4 A3|G2 D3 B3 D3 G3 D3 B3 D3"),.58),
 ('A',bar4("D5 .5 B4 .5 G4 1 R .5 A4 .5 B4 1|A4 1.5 D5 .5 D5 2|E5 .5 D5 .5 B4 1 R .5 D5 .5 E5 1|G5 1.5 E5 .5 D5 2|D5 .5 B4 .5 G4 1 R .5 A4 .5 B4 1|C5 1.5 D5 .5 E5 1 G5 1|F#5 1 E5 .5 D5 .5 C5 1 A4 1|G4 2 R 1 A4 1"),
  bar4("G2 D3 B3 D3 G3 D3 B3 D3|F#2 D3 A3 D3 F#3 D3 A3 D3|E2 B2 G3 D4 G3 B2 G3 D4|C3 G3 E4 G3 C4 G3 E4 G3|B2 G3 D4 G3 B3 G3 D4 G3|A2 E3 C4 E3 G3 E3 C4 E3|D3 A3 C4 A3 F#3 A3 C4 A3|G2 D3 B3 D3 G3 D3 B3 D3"),.64),
 ('B',bar4("B4 1 E5 1 G5 1.5 F#5 .5|F#5 1.5 E5 .5 D5 2|E5 1 D5 .5 C5 .5 G4 2|B4 1 A4 .5 B4 .5 D5 2|C5 1 E5 1 A5 1.5 G5 .5|F#5 1.5 D5 .5 B4 2|E5 .5 F#5 .5 G5 1 E5 1 C5 1|D5 2 A4 1 C5 1"),
  bar4("E2 B2 G3 B2 D4 B2 G3 B2|B2 F#3 D4 F#3 A3 F#3 D4 F#3|C3 G3 E4 G3 C4 G3 E4 G3|B2 G3 D4 G3 B3 G3 D4 G3|A2 E3 C4 E3 G3 E3 C4 E3|B2 F#3 D4 F#3 A3 F#3 D4 F#3|C3 G3 E4 G3 C4 G3 E4 G3|D3 A3 G3 A3 F#3 A3 C4 A3"),.74),
 ('A',bar4("D5 .5 B4 .5 G4 1 R .5 A4 .5 B4 1|A4 1.5 D5 .5 D5 2|E5 .5 D5 .5 B4 1 R .5 D5 .5 E5 1|G5 1.5 E5 .5 D5 2|D5 .5 B4 .5 G4 1 R .5 A4 .5 B4 1|C5 1.5 B4 .5 A4 1 E5 1|D5 1 C5 .5 A4 .5 F#4 1 A4 1|G4 3 R 1"),
  bar4("G2 D3 B3 D3 G3 D3 B3 D3|F#2 D3 A3 D3 F#3 D3 A3 D3|E2 B2 G3 D4 G3 B2 G3 D4|C3 G3 E4 G3 C4 G3 E4 G3|B2 G3 D4 G3 B3 G3 D4 G3|A2 E3 C4 E3 G3 E3 C4 E3|D3 A3 C4 A3 F#3 A3 C4 A3|G2 D3 B3 D3 G3 D3 B3 D3"),.60),
 ('O',bar4("E5 2 D5 1 C5 1|A4 3 R 1|B4 2 A4 1 G4 1|R 4"),bar4("C3 G3 E4 G3 C4 G3 E4 G3|D3 A3 C4 A3 F#3 A3 C4 A3|G2 D3 B3 D3 G3 D3 B3 D3|D3 A3 C4 A3 F#3 A3 C4 _"),.47)])
_ra="F2 _ A3+C4 _ C3 _ A3+C4 _|D3 _ F#3+C4 _ A2 _ F#3+C4 _|G2 _ Bb3+D4 _ D3 _ F3+Bb3 _|C3 _ E3+Bb3 _ G2 _ E3+Bb3 _|A2 _ F3+C4 _ C3 _ F3+C4 _|Ab2 _ F3+B3 _ D3 _ F3+B3 _|G2 _ F3+Bb3 _ C3 _ E3+Bb3 _|F2 _ A3+C4 _ C3 _ F3+A3 _"
_rm="C5 .5 A4 .5 F4 .5 A4 .5 C5 1 R 1|D5 .5 C5 .5 A4 .5 F#4 .5 A4 1 R 1|Bb4 .5 A4 .5 G4 .5 Bb4 .5 D5 1 F5 1|E5 1 D5 .5 C5 .5 Bb4 1 G4 1|A4 .5 C5 .5 F5 1 R .5 E5 .5 F5 1|D5 .5 B4 .5 Ab4 1 R .5 B4 .5 D5 1|D5 1 Bb4 .5 G4 .5 E5 .5 D5 .5 C5 1|F5 1 C5 .5 A4 .5 F4 1 R 1"
REST=dict(bpm=88,rub=.35,sw=.14,ped=0,gt='IABO',bass=1,secs=[
 ('I',bar4("R 4|R 4|R 4|R 2 G4 .5 A4 .5 Bb4 1"),bar4(_ra)[:4],.50),('A',bar4(_rm),bar4(_ra),.60),
 ('B',bar4("D5 1.5 F5 .5 D5 1 Bb4 1|D5 1.5 F5 .5 Ab5 1 F5 1|C5 1.5 D5 .5 C5 1 A4 1|F#4 1 A4 1 C5 1 R 1|Bb4 .5 D5 .5 G5 1 F5 .5 D5 .5 Bb4 1|C5 .5 E5 .5 G5 1 E5 1 C5 1|A5 1 F5 1 F#5 1 D5 1|G5 1 F5 .5 D5 .5 E5 1 R 1"),
  bar4("Bb2 _ F3+D4 _ F2 _ F3+D4 _|B2 _ F3+Ab3 _ D3 _ F3+Ab3 _|C3 _ F3+A3 _ F2 _ F3+A3 _|D3 _ F#3+C4 _ A2 _ F#3+C4 _|G2 _ Bb3+D4 _ D3 _ F3+Bb3 _|C3 _ E3+Bb3 _ G2 _ E3+Bb3 _|F2 _ A3+C4 _ D3 _ F#3+C4 _|G2 _ F3+Bb3 _ C3 _ E3+Bb3 _"),.65),
 ('A',bar4(_rm),bar4(_ra),.61),('O',bar4("C5 2 A4 1 F4 1|A4 3 R 1|Bb4 2 A4 1 G4 1|R 4"),bar4(_ra)[:4],.50)])
_na="B2 F#3 D4 _ A3 _ F#3 _|G2 D3 B3 _ A3 _ D3 _|F#2 D3 A3 _ D4 _ A3 _|A2 E3 B3 _ D4 _ E3 _|B2 F#3 D4 _ A3 _ F#3 _|G2 D3 B3 _ A3 _ D3 _|E2 B2 G3 _ F#3 _ B2 _|A2 E3 G3 _ E3 _ _ _"
_nm="F#5 2 E5 1 D5 1|B4 4|A4 2 D5 1 E5 1|E5 4|F#5 2 A5 1 F#5 1|D5 3 B4 1|G4 2 B4 1 D5 1|C#5 2 R 2"
NIGHT=dict(bpm=60,rub=1.1,sw=0,ped=1,gt='',bass=0,secs=[
 ('I',bar4("R 4|R 4|R 4|R 4"),bar4("B2 F#3 D4 _ A3 _ _ _|G2 D3 B3 _ A3 _ _ _|B2 F#3 D4 _ A3 _ _ _|G2 D3 B3 _ A3 _ _ _"),.50),('A',bar4(_nm),bar4(_na),.56),
 ('C',bar4("B4 1 D5 1 G5 2|E5 3 C#5 1|A4 2 E5 2|D5 4|G5 2 F#5 1 E5 1|D5 2 E5 2|D5 4|R 4"),bar4("G2 D3 B3 D4 A3 D4 B3 D3|G2 E3 A3 C#4 E4 C#4 A3 E3|F#2 C#3 A3 _ E3 _ A3 _|B2 F#3 A3 _ D4 _ A3 _|E2 B2 G3 B3 D4 B3 G3 B2|A2 E3 B3 _ D4 _ G3 _|D2 A2 F#3 _ E4 _ A3 _|D3 A3 E4 _ F#4 _ _ _"),.62),
 ('O',bar4("F#5 2 E5 1 D5 1|B4 4|A4 2 D5 1 E5 1|E5 4|G5 2 F#5 1 E5 1|D5 2 C#5 2|D5 4|R 4"),bar4("B2 F#3 D4 _ A3 _ F#3 _|G2 D3 B3 _ A3 _ D3 _|F#2 D3 A3 _ D4 _ A3 _|A2 E3 B3 _ D4 _ E3 _|E2 B2 G3 _ D4 _ G3 _|A2 E3 G3 _ E3 _ G3 _|D2 A2 F#3 _ E4 _ A3 _|D3 A3 E4 _ _ _ _ _"),.53)])
_ca="Eb2 _ Bb2 G3 _ _ D4 _|D3 _ Bb3 _ F3 _ D4 _|C3 _ G3 Bb3 _ _ G3 _|Ab2 _ Eb3 C4 _ _ G3 _|Eb3 _ Bb3 _ D4 _ Bb3 _|G2 _ D3 Bb3 _ _ F3 _|F2 _ C3 Ab3 _ _ Eb3 _|Bb2 _ F3 Ab3 _ _ Eb4 _"
_cm="G4 3 Bb4 1|F4 4|Eb5 2 D5 1 Bb4 1|C5 4|G4 3 Bb4 1|D5 2 C5 1 Bb4 1|Ab4 2 C5 1 Eb5 1|Bb4 3 R 1"
CALL=dict(bpm=72,rub=1,sw=0,ped=1,gt='',bass=0,secs=[
 ('I',["R 4"]*4,bar4(_ca)[:4],.46),('A',bar4(_cm),bar4(_ca),.52),
 ('C',bar4("C5 1 Eb5 1 G5 2|F5 3 D5 1|D5 2 Bb4 2|Eb5 2 C5 2|Ab4 1 C5 1 Eb5 2|D5 2 F5 1 Ab4 1|G4 4|R 4"),bar4("Ab2 _ Eb3 C4 _ _ Eb3 _|Bb2 _ F3 D4 _ _ F3 _|G2 _ D3 Bb3 _ _ F3 _|C3 _ G3 Bb3 _ _ G3 _|F2 _ C3 Ab3 _ _ C4 _|Bb2 _ F3 D4 _ _ F3 _|Eb2 _ Bb2 G3 _ _ F4 _|Eb3 _ Bb3 _ D4 _ _ _"),.57),
 ('O',bar4(_cm),bar4(_ca),.49)])
_pa="A2 _ C4+E4 _ E3 _ C4+E4 _|D3 _ F#3+C4 _ A2 _ F#3+C4 _|G2 _ B3+D4 _ D3 _ B3+D4 _|C3 _ E3+G3 _ G2 _ E3+C4 _|F2 _ A3+C4 _ C3 _ A3+C4 _|G#2 _ D3+B3 _ E3 _ D3+B3 _|A2 _ E3+C4 _ E3 _ E3+C4 _|E2 _ G#3+D4 _ B2 _ G#3+D4 _"
_pm="A4 .5 C5 .5 E5 .5 C5 .5 B4 .5 A4 .5 G4 1|F#4 .5 A4 .5 D5 .5 C5 .5 A4 1 R 1|G4 .5 B4 .5 D5 .5 B4 .5 A4 .5 B4 .5 G4 1|C5 .5 G4 .5 E4 .5 G4 .5 C5 1 R 1|A4 .5 C5 .5 F5 .5 C5 .5 A4 1 G4 1|B4 .5 D5 .5 E5 .5 D5 .5 B4 1 G#4 1|A4 .5 B4 .5 C5 1 E5 1 C5 1|B4 1 G#4 1 E4 1 R 1"
REPORT=dict(bpm=108,rub=.25,sw=0,ped=0,gt='',bass=1,pizz='IAPBO',secs=[
 ('I',["R 4"]*4,[bar4(_pa)[i] for i in(0,1,4,7)],.43),('A',bar4(_pm),bar4(_pa),.57),('P',bar4(_pm),bar4(_pa),.60),
 ('B',bar4("C5 1.5 A4 .5 C5 1 F5 1|D5 1.5 B4 .5 D5 1 G5 1|E5 1.5 D5 .5 B4 1 G4 1|C5 2 A4 2|D5 .5 F5 .5 A5 1 F5 1 D5 1|B4 .5 D5 .5 G5 1 F5 1 D5 1|E5 2 C5 1 G4 1|G#4 1 B4 1 E5 1 R 1"),
  bar4("F2 _ A3+C4 _ C3 _ A3+C4 _|G2 _ B3+D4 _ D3 _ B3+D4 _|E2 _ G3+D4 _ B2 _ G3+D4 _|A2 _ E3+C4 _ E3 _ E3+C4 _|D3 _ F3+C4 _ A2 _ F3+C4 _|G2 _ F3+B3 _ D3 _ F3+B3 _|C3 _ E3+G3 _ G2 _ E3+C4 _|E2 _ G#3+D4 _ B2 _ G#3+D4 _"),.69),
 ('A',bar4(_pm),bar4(_pa),.57),('O',bar4("A4 2 E5 1 C5 1|A4 3 R 1|C5 2 A4 1 F4 1|G#4 2 R 2"),[bar4(_pa)[i] for i in(0,1,4,7)],.45)])
SONGS=dict(home=HOME,rest=REST,night=NIGHT,call=CALL,report=REPORT)
# ---------- 연주 ----------
def play(q):
    B=q['bpm'];ph=[(nm,i,len(m),lv) for nm,m,c,lv in q['secs'] for i in range(len(m))];nb=len(ph)*4;R=48;bp=np.zeros(nb*R)
    for k in range(nb*R):
        x=k/R;nm,i,L,_=ph[int(x//4)];u=((i%4)*4+x%4)/16;w=(x%4)/4
        z=.055*np.sin(np.pi*min(u*1.15,1))-.035-(.10*w*w if i%4==3 else 0)-(.13*w*w if i==L-1 else 0)
        bp[k]=B*(1+z*q['rub'])
    T=np.concatenate([[0],np.cumsum(60/bp/R)]);sw=lambda b:b+q['sw']*(abs(b%1-.5)<.01);at=lambda b:np.interp(sw(b)*R,np.arange(len(T)),T)
    r=np.random.default_rng(11);dr=0;ev=[];bar=0
    for nm,mel,ch,lv in q['secs']:
        assert len(mel)==len(ch),(nm,len(mel),len(ch))
        for i,(m,c) in enumerate(zip(mel,ch)):
            b=bar*4;x=b;t=m.split();top=set()
            for n,d in zip(t[::2],t[1::2]):
                if n!='R':ev.append((x,float(d),p(n),'M',lv,i,0,nm));top.add((x,p(n)))
                x+=float(d)
            assert abs(x-b-4)<1e-6,(nm,i,m)
            g=c.split();st=4/len(g)
            for j,k in enumerate(g):
                if k=='_':continue
                for n in k.split('+'):
                    if (b+j*st,p(n)) not in top:ev.append((b+j*st,st,p(n),'L',lv,i,j,nm))
            bar+=1
    out=[]
    for b,d,n,k,lv,i,j,nm in sorted(ev):
        bar=int(b//4);u=((i%4)*4+b%4)/16;arc=np.sin(np.pi*min(u*1.1,1));dr=.8*dr+r.normal(0,.002)
        if k=='M':v=lv*104+8*arc+(n-74)*.6+min(d,2)*3-(6 if b%1 else 0)+r.normal(0,1.6);t=at(b)+dr-.004
        else:v=lv*(64 if q['ped'] else 58)+5*arc+(8 if j==0 else -3+3*(j==4))+r.normal(0,2);t=at(b)+dr+.008+r.random()*.006
        off=at(min(b+d*(1.02 if k=='M' else .8),nb));ped=at((bar+1)*4)+.06 if q['ped'] else off
        out.append((max(t,0),off,ped,n,int(np.clip(v,18,112)),k,nm,b))
    return out,T[-1],at,ph
BASE='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/SFZ/'
CENT={'ViolinEnsPizz':{62:8,66:-16,69:4,72:16,76:-16},'ContrabassPizz':{31:-12,34:4,38:8,40:-8,42:-8}}   # 녹음의 음 어긋남(측정)
def ens(name,notes,total,rel=.25):
    """피치카토 · 기타처럼 한 번 뜯는 악기. 음마다 크기를 고름"""
    if name=='gt':R=sfz(glob.glob(D+'/gt/**/*.sfz',recursive=True)[0])
    else:
        f=f'{D}/vsco/{name}.sfz'
        if not os.path.exists(f):open(f,'wb').write(urllib.request.urlopen(BASE+name+'.sfz',timeout=30).read())
        R=sfz(f)
    buf=np.zeros((int((total+7)*SR),2),'float32')
    for t,e,n,g,pan in notes:
        z=min(R,key=lambda q:(abs(int(q.get('pitch_keycenter',60))-n),int(q.get('lovel',0))));k=int(z.get('pitch_keycenter',60));assert abs(n-k)<=4,(name,n,k)
        if not os.path.exists(z['f']):
            os.makedirs(os.path.dirname(z['f']),exist_ok=True);open(z['f'],'wb').write(urllib.request.urlopen(BASE+urllib.parse.quote(os.path.relpath(z['f'],D+'/vsco')),timeout=30).read())
        x=load(z['f']);x=x[onset(x):];y=shift(x,n-k-CENT.get(name,{}).get(k,0)/100,(e-t+rel*3)*SR).copy();y/=np.sqrt((y[:int(.25*SR)]**2).mean())+1e-9
        c=int((e-t)*SR)
        if c<len(y):y[c:]*=np.exp(-np.arange(len(y)-c)/SR/rel*2.2)[:,None]
        h=min(len(y)//3,2000);y[-h:]*=np.linspace(1,0,h)[:,None]
        add(buf,t,y*g*np.array([1-pan*.5,1+pan*.5]))
    return buf
def rmsn(x):
    on=np.abs(x).sum(1)>1e-4;return np.sqrt((x[on]**2).mean()) if on.any() else 1
def song(name):
    q=SONGS[name];N,tot,at,ph=play(q);r=np.random.default_rng(5)
    d=upright([a[:5] for a in N],tot,sfz(glob.glob(D+'/kw/**/*.sfz',recursive=True)[0]));d=sosfilt(butter(1,4200,'low',fs=SR,output='sos'),d,axis=0);ref=rmsn(d);y=d
    L={}
    for a in N:
        if a[5]=='L':L.setdefault(int(a[7]//4),[]).append((a[7]%4,a[3]))
    if q['bass']:
        z=[]
        for b,l in L.items():
            if ph[b][0]=='I' and ph[b][1]<2:continue
            lo=[n for x,n in l if x==0];n0=min(lo or [min(n for _,n in l)]);mid=[n for x,n in l if x==2];n1=min(mid) if mid and not q['ped'] else n0
            f=lambda n:n-12 if n>43 else n
            z+=[(at(b*4)+.004,at(b*4+1.7),f(n0),1,.05),(at(b*4+2)+.006,at(b*4+3.3),f(n1),.72,.05)]
        s=ens('ContrabassPizz',z,tot);y=y+s*ref/rmsn(s)*.40
    if q['gt']:
        z=[]
        for b,l in L.items():
            if ph[b][0] not in q['gt']:continue
            for x0,g in((1,1),(3,.85)):
                c=sorted({n for x,n in l if n>=50 and (x>=2)==(x0>=2) or n>=55 and q['ped']})[:3]
                z+=[(at(b*4+x0)+k*.014+r.random()*.004,at(b*4+x0+.8),n,g*(.9+.2*r.random()),-.5) for k,n in enumerate(c)]
        s=ens('gt',z,tot,.2);y=y+s*ref/rmsn(s)*.38
    if q.get('pizz'):
        z=[]
        for b,l in L.items():
            nm=ph[b][0]
            for x in(1.5,3.5) if nm!='I' else(.5,1.5,2.5,3.5):
                n=max(k for u,k in l if (u>=2)==(x>=2));z.append((at(b*4+x)+r.random()*.006,at(b*4+x+.4),n+12 if n<62 else n,.8,-.35))
        if 'P' in q['pizz']:z+=[(a[0]+.004,a[1],a[3],.75,-.35) for a in N if a[5]=='M' and a[6]=='P']
        s=ens('ViolinEnsPizz',z,tot,.15);y=y+s*ref/rmsn(s)*.40
    master(hall(y,.11 if q['ped'] else .09,1.3),tot,name)
def title():
    render.BPM=70;ev,ph=score(TITLE);h,t=perform(ev,ph,True);T=tempo(ph,True)
    d=air(piano(h,t,sfz(D+'/sal/SalamanderGrandPianoV3_44.1khz16bit/SalamanderGrandPianoV3Retuned.sfz'),relnoise=True))
    master(hall(mix(d,strings(title_strings(ph),t,T),.42),.19,2.2),t,'title')
def loud(f):
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    g=lambda k:float(re.findall(k+r':\s+(-?[\d.]+)',r)[-1]);return g('I'),g('LRA'),g('Peak')
def master(x,total,name,target=-17.2):
    o=f'{S}/game';os.makedirs(o,exist_ok=True);n=int(total*SR);y=x[:n].astype('float64');y[:len(x)-n]+=x[n:]
    y=sosfilt(butter(2,28,'high',fs=SR,output='sos'),np.vstack([y[-SR:],y]),axis=0)[SR:];y*=.3/np.abs(y).max();w=f'{o}/{name}.wav'
    sf.write(w,y,SR,subtype='PCM_24');g=target-loud(w)[0]
    for _ in range(3):   # 센 순간만 살짝 누르고 크기를 맞춤 (앞뒤를 이어 붙여 이음새 유지)
        z=np.vstack([y[-SR:],y,y[:SR]])*10**(g/20);lim=.78;a=np.abs(z).max(1);from_=np.maximum(1,a/lim)
        from scipy.ndimage import maximum_filter1d,uniform_filter1d
        gr=uniform_filter1d(maximum_filter1d(from_,int(.03*SR)),int(.03*SR));z=(z/gr[:,None])[SR:-SR]
        sf.write(w,z,SR,subtype='PCM_24');I=loud(w)[0];g+=target-I
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libopus','-b:a','96k',f'{o}/{name}.ogg'],check=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libmp3lame','-b:a','128k',f'{o}/{name}.mp3'],check=True)
    print(name,round(total,2),'초 표본',n,'LUFS·LRA·최고',loud(w),'이음새',round(float(np.abs(z[0]-z[-1]).max()),4),'최대 누름 %.1fdB'%(20*np.log10(gr.max())),flush=True)
if __name__=='__main__':
    for a in sys.argv[1:] or ['title',*SONGS]:title() if a=='title' else song(a)
