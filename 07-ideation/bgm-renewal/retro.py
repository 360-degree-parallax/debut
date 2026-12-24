# 98년 비주얼 노벨 소리(DEC-260, FM 음원). 배경음 21곡 · 장면용 편곡 16개 · 징글 14개 · 효과음 52개를 한 벌로 다시 뽑는다.
#   BGM_WORK=작업폴더 python3 retro.py song [곡…] | jingle [이름…] | sfx [이름…] | install     (이름을 안 쓰면 전부)
# 악보 · 연주 시각 · 길이 · 음 수는 기존 제작 코드(tracks*.py · jingles.py · sfx*.py)를 그대로 부르고, 악기와 울림 함수만 바꿔 끼운다.
# 악보를 고치려면 그 파일들을 고치고 여기서 다시 뽑는다. 녹음 음원은 쓰지 않는다(전부 계산으로 만든 소리). 필요: numpy · scipy · soundfile · ffmpeg
# install: 작업폴더의 결과를 game/public/audio 에 넣고 효과음 묶음과 data/sfx.json 을 만든다.
import sys,os,subprocess,types
SRC=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,SRC)
import numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
import render as R0
SR=44100;COUNT={}
R0.glob=types.SimpleNamespace(glob=lambda *a,**k:['x/x.sfz'])
R0.sfz=lambda f:[dict(f=f)]
blank=lambda total:np.zeros((int((total+7)*SR),2),'float32')
panv=lambda p:np.array([1-p*.5,1+p*.5])
# ---------- FM 4연산자 ----------
# (배율, 세기, 어택, 감쇠1, 유지, 릴리스) 네 개 · 연결 · 되먹임. 연결 0: 4>3>2>1 · 4: 2>1 + 4>3 · 5: 4>(1,2,3)
FMP={'ep':(4,.25,[(1,1,.002,1.5,0,.18),(1,1.35,.002,.7,.12,.2),(1,.55,.002,1.0,0,.18),(14,.55,.001,.10,0,.1)],.6),
 'grand':(4,.35,[(1,1,.002,1.9,0,.25),(1,1.9,.002,.55,.18,.25),(2,.42,.002,1.0,0,.2),(5,.8,.001,.18,0,.1)],.6),
 'bass':(4,.6,[(1,1,.003,.9,.35,.06),(1,2.1,.002,.22,.22,.06),(1,.5,.003,.4,.2,.06),(3,1.1,.001,.07,0,.05)],0),
 'str':(4,.55,[(1,1,.16,9,1,.30),(1,1.25,.20,9,1,.3),(1,.7,.20,9,1,.30),(2,.9,.25,9,1,.3)],1.),
 'gt':(4,.5,[(1,1,.002,.75,0,.12),(3,1.3,.001,.16,.06,.1),(1,.6,.002,.5,0,.12),(1,1.6,.001,.25,.08,.1)],.4),
 'eg':(4,.8,[(1,1,.003,1.4,.25,.12),(2,1.7,.002,.6,.3,.12),(1,.6,.003,1.2,.2,.12),(1,1.5,.002,.5,.3,.12)],1.),
 'mar':(4,.1,[(1,1,.001,.30,0,.12),(4,1.0,.001,.05,0,.05),(1,.3,.001,.5,0,.1),(1,.3,.001,.2,0,.1)],.3),
 'cl':(4,.1,[(1,1,.045,9,.9,.10),(2,1.25,.05,9,.85,.1),(1,.35,.05,9,.9,.1),(2,.5,.05,9,.9,.1)],.5),
 'pz':(4,.3,[(1,1,.002,.20,0,.08),(2,1.5,.001,.08,0,.05),(1,.5,.002,.14,0,.08),(3,1.0,.001,.05,0,.05)],.3)}
def fm1(f,ln,rel,P,vel,cents=0,vib=False):
    alg,fb,ops,_=P;f=f*2**(cents/1200);n=int((ln+rel*3)*SR);t=np.arange(n,dtype='float32')/SR;g=((2*np.pi*f/SR)*np.arange(n)%(2*np.pi*4)).astype('float32') if not vib else (2*np.pi*f*t).astype('float32')
    if vib:g=g+f*.0045/5.4*np.cos(2*np.pi*5.4*t)*np.clip((t-.25)/.3,0,1)
    ks=np.clip(f/440,.4,3)**.45
    def env(o):
        m,l,a,d,s,r=o;d=d/ks;e=np.clip(t/a,0,1)*(s+(1-s)*np.exp(-np.maximum(t-a,0)/d*1.6));k=int(ln*SR);e[k:]*=np.exp(-np.arange(n-k)/SR/r*2.4);return np.round(e*l*1023)/1023   # 옛 칩처럼 계단진 음량
    b=vel**.6;hi=np.clip((3400/f),.25,1);E=[env(o) for o in ops];o1,o2,o3,o4=ops;q=lambda y:np.round(y*2047)/2047
    m4=np.sin(o4[0]*g+fb*np.sin(o4[0]*g))*E[3]*b*hi;c3=np.sin(o3[0]*g+m4*2.2)*E[2];m2=np.sin(o2[0]*g+fb*np.sin(o2[0]*g))*E[1]*b*hi
    return q((np.sin(o1[0]*g+m2*1.7)*E[0]+c3)/1.5)
_fc={}
def fm(notes,patch,total,rel=None):
    b=blank(total);P=FMP[patch];nx={};w=P[3];M=.12 if patch=='str' else 0
    for t,e,n,v in notes:nx.setdefault(n,[]).append(t)
    for t,e,n,v in notes:
        u=[q for q in nx[n] if q>t+.02];e=max(t+.04,min(e,u[0]) if u else e);f=440*2**((n-69)/12);v=np.clip(v,1,127)/127;r=P[2][0][5];K=(patch,n,round((e-t)*50),round(v*20))
        if K in _fc:R0.add(b,max(t,0),_fc[K]*(.12+.88*v**1.5));continue
        a=fm1(f,e-t,r,P,v,-5*w,patch in('str','cl'));y=np.stack([a,fm1(f,e-t,r,P,v,5*w,patch in('str','cl')) if w else a],1).astype('float32');k=min(200,len(y));y[-k:]*=np.linspace(1,0,k,dtype='float32')[:,None];_fc[K]=y;R0.add(b,max(t,0),y*(.12+.88*v**1.5))
    return b
# ---------- 악기 배정 ----------
FMN=dict(grand='grand',up='ep',gt='gt',eg='eg',mar='mar',cl='cl',bass='bass',str='str',pz='pz',cb='bass')
def play_(part,notes,total):
    """notes=[(시작,끝,음,세기0~127)]"""
    COUNT[part]=COUNT.get(part,0)+len(notes)
    if not notes:return blank(total)
    return fm(notes,FMN[part],total)
bright=lambda y,a:y+a*sosfilt(butter(1,2600,'high',fs=SR,output='sos'),y,axis=0)
R0.piano=lambda N,total,R,*a,**k:play_('grand',[(t,max(o,q),n,v) for t,o,q,n,v in N],total)
R0.upright=lambda N,total,R:bright(play_('up',[(t,max(o,q),n,v) for t,o,q,n,v in N],total),.7)
R0.air=lambda x:x
def strings_(parts,total,T):
    at=lambda b:np.interp(b*48,np.arange(len(T)),T);b=blank(total)
    for k,pn in(('Violin',-.3),('Viola',.2),('Cello',.35)):
        N=[(max(at(x)-.03,0),at(x+d)+.05,R0.p(n),40+65*g) for x,d,q,n,g in parts if q==k]
        if N:b+=play_('str',N,total)*panv(pn)
    return b
R0.strings=strings_
_ir={}
def hall_(x,wet=.16,rt=1.9,seed=3):
    """초기 디지털 리버브: 빗 필터 네 개와 전대역 필터 둘. 짧고 조금 금속성"""
    rt=round(min(rt,1.5)*.75,2);wet=wet*.8
    if rt not in _ir:
        n=int(rt*1.2*SR);H=np.zeros((n,2))
        for c,sp in((0,0),(1,37)):
            z=np.zeros(n)
            for d in(1557,1617,1491,1422):
                k=np.arange(0,n,d+sp);z[k]+=10**(-3*k/SR/rt)
            for d in(225,556):
                d+=sp//4;o=np.zeros(n)
                for a in range(0,n,d):
                    m=min(d,n-a);o[a:a+m]=-.5*z[a:a+m]+((z[a-d:a-d+m]+.5*o[a-d:a-d+m]) if a else 0)
                z=o
            H[:,c]=z
        H=sosfilt(butter(1,[220,5200],'band',fs=SR,output='sos'),H,axis=0);_ir[rt]=np.vstack([np.zeros((int(.018*SR),2)),H/np.sqrt((H**2).sum(0))])
    m=x*.7+x[:,::-1]*.3;W=np.stack([R0.fftconvolve(m[:,c],_ir[rt][:,c]) for c in(0,1)],1)[:len(x)];y=x+W*wet*2.1;m=y.mean(1)[:,None];d=y-m;w=d[:,0].std()/(m.std()+1e-9);return m+d*min(1,.55/(w+1e-9))   # 폰에서 좌우가 합쳐져도 지워지지 않게 폭을 지금 곡 수준으로
R0.hall=hall_
import tracks as T1
T1.ens=lambda name,notes,total,rel=.25:sum((play_('gt' if name=='gt' else 'cb' if 'bass' in name else 'pz',[(t,e+.05,n,95*g) for t,e,n,g,pn in notes if pn==p0],total)*panv(p0) for p0 in {q[4] for q in notes}),blank(total))
_ms=T1.master
def post(x):
    """마지막 질감: 사운드 보드 출력처럼 11kHz 위를 줄임"""
    return sosfilt(butter(2,11000,'low',fs=SR,output='sos'),x,axis=0)
T1.master=lambda x,total,name,target=-17.2:_ms(post(x),total,name,target)
import tracks2 as T2
T2.bank=lambda k:[dict(f=k,trigger='attack')];T2.get=lambda z:None
def inst_(k,notes,total,rel=.2,pan=0,sus=False,far=6):
    y=play_({'eb':'bass'}.get(k,k),[(t,e,n,min(115,88*g)) for t,e,n,g in notes],total)
    return y*panv(pan)
T2.inst=inst_
_kit={}
def kit(k):
    """K 킥 S 스네어 C 박수 H O 하이햇 X 셰이커 T 약한 스네어 Z 심벌"""
    if k in _kit:return _kit[k]
    n=int(dict(K=.28,S=.22,C=.16,H=.05,O=.28,X=.07,T=.12,Z=1.4)[k]*SR);t=np.arange(n)/SR;r=np.random.default_rng(7);z=np.repeat(r.choice([-1,1],n//2+1),2)[:n]*1.;hp=lambda y,f:sosfilt(butter(2,f,'high',fs=SR,output='sos'),y)
    me=sum(np.sign(np.sin(2*np.pi*f*t)) for f in(2060,3180,4270,5410,6730))/5
    y=dict(K=lambda:np.sin(2*np.pi*np.cumsum(48+150*np.exp(-t/.022))/SR)*np.exp(-t/.09)*1.2+.15*z*np.exp(-t/.004),S=lambda:.55*np.sin(2*np.pi*np.cumsum(180+90*np.exp(-t/.02))/SR)*np.exp(-t/.05)+.6*hp(z,1100)*np.exp(-t/.07),C=lambda:hp(z,900)*sum(np.exp(-np.maximum(t-a,0)/.012)*(t>=a) for a in(0,.011,.022))*np.exp(-t/.06),H=lambda:hp(me+.5*z,6000)*np.exp(-t/.014),O=lambda:hp(me+.5*z,5500)*np.exp(-t/.09),X=lambda:hp(z,5000)*np.exp(-((t-.02)/.018)**2),T=lambda:.3*np.sin(2*np.pi*190*t)*np.exp(-t/.03)+.6*hp(z,1500)*np.exp(-t/.035),Z=lambda:hp(me+z,3500)*np.exp(-t/.4))[k]();y=np.repeat(y[:,None],2,1)
    y=y/np.abs(y).max();m=min(len(y)//4,2000);y[-m:]*=np.linspace(1,0,m)[:,None];_kit[k]=y;return y
def drums_(q,ph,at,total):
    soft=not q.get('syn');G=dict(K=.9 if not soft else .7,S=.55,C=.32,H=.17,O=.15,X=.20,T=.30,Z=.22);PN=dict(H=.25,O=.25,X=-.3,C=-.1,T=.1);r=np.random.default_rng(3);buf=blank(total)
    def hit(k,b,v):
        COUNT['drum']=COUNT.get('drum',0)+1;y=kit(k)*G[k]*(v/9)**1.4*(1+r.normal(0,.05));pn=PN.get(k,0);R0.add(buf,max(at(b)+r.normal(0,.002),0),y*np.array([1-pn*.6,1+pn*.6]))
    for b,(nm,i,L,_) in enumerate(ph):
        P=q['drum'].get(nm)
        if not P:continue
        last=i==L-1 and not soft and L>4 or P=='build' and i==L-1
        for k,s16 in T2.DR[P].items():
            for j,c in enumerate(s16):
                if c!='.' and not(last and j>=12 and k in'SCHO'):hit(k,b*4+j/4,int(c))
        if last:
            for j in range(12,16):hit('S',b*4+j/4,4+j-11)
        if i==0 and not soft and P in('beat','four','half') and b:hit('Z',b*4,8)
    return buf
T2.drums=drums_
# ---------- 징글 ----------
def jingles():
    import jingles as J
    kk={'Kick04':'K','Snare09':'S','Clap01':'C','ClosedHiHat01-01':'H','OpenHiHat02-01':'O','Shaker04':'X','Cymbal01-01':'Z'}
    J.glob=types.SimpleNamespace(glob=lambda p,**k:['x/samples'] if 'samples' in p else ['x/x.sfz'])
    J.load=lambda f:kit(kk[os.path.basename(f)[:-4]]);J.onset=lambda x:0
    return J.jingle
# ---------- 효과음 ----------
def sfx():
    R0.load=lambda f:None
    import sfx as V1,sfx2 as X
    norm=lambda y:y/(np.abs(y).max()+1e-9);st=lambda y:np.repeat(y[:,None],2,1) if y.ndim==1 else y;hz=lambda n:440*2**((n-69)/12)
    lo=lambda y,q=22050:np.repeat(np.round(y[::SR//q]*127)/127,SR//q,0)[:len(y)]   # 8비트 22kHz
    def ssg(f,ln,duty=.5,v0=1.,d=None):
        """사각파 한 줄(사운드 칩의 SSG). 배음을 더해 만들어 거친 꺾임이 없음"""
        t=np.arange(int(ln*SR))/SR;y=sum(np.sin(np.pi*k*duty)/k*np.cos(2*np.pi*f*k*t) for k in range(1,24) if f*k<11000)*4/np.pi*.6;e=np.exp(-t/(d or ln*.4));e=np.round(e*15)/15;y=y*e*v0;m=min(120,len(y)//4);y[:m//2]*=np.linspace(0,1,m//2);y[-m:]*=np.linspace(1,0,m);return y
    BELL=(4,.1,[(1,1,.001,.9,0,.3),(3.5,.9,.001,.30,0,.2),(1,.55,.001,.6,0,.3),(7,.35,.001,.05,0,.05)],.7)
    def gl(s,d=.12,b=1.,w=4,at=.0015):
        """기존 유리 건반 자리: 짧은 음은 사각파, 긴 음은 FM 벨"""
        T=max(x[1] for x in s)+d*7+.02;o=np.zeros((int(T*SR),2))
        for x in s:
            f=hz(X.p(x[0]));ln=d*5;pn=x[3] if len(x)>3 else 0
            if d<.06:y=st(ssg(f,ln,.25,1,d*1.1))
            else:
                P=(BELL[0],BELL[1],[(m,l*(.5+.5*b if i in(1,3) else 1),a,min(q,d*2.6 if i in(0,2) else q),0,r) for i,(m,l,a,q,_,r) in enumerate(BELL[2])],.7);y=np.stack([fm1(f,ln,.05,P,.8,c) for c in(-5,5)],1)[:int(d*7*SR)]
            y[-200:]*=np.linspace(1,0,200)[:,None];i=int(x[1]*SR);y=y[:len(o)-i];o[i:i+len(y)]+=X.pan(y,pn)*x[2]
        return norm(o)
    def smp(n,semi=0,lp=9000,hp=300,ln=.12,p=0):
        """버튼 딸깍 자리"""
        drop='drop' in n;ln=min(ln,.12 if drop else .05);t=np.arange(int(ln*SR))/SR;q=2**(semi/12);r=np.random.default_rng(len(n)+semi+40);z=np.repeat(r.choice([-1.,1.],len(t)//3+2),3)[:len(t)]
        y=ssg((1250 if not drop else 300)*q,ln,.5,1,.007 if not drop else .035)+.45*z*np.exp(-t/.003)
        y=sosfilt(butter(1,[hp,min(lp,11000)],'band',fs=SR,output='sos'),y);y[-60:]*=np.linspace(1,0,60);return X.pan(st(norm(lo(y))),p)*2.1*.8
    def hit(name,semi=0,ln=.2,lp=2600,hp=60,at=.004,fade=.06,rev=False,start=0):
        t=np.arange(int(ln*SR))/SR;f0=95 if 'BDrum' in name else 520 if 'Log' in name else 230;f0*=2**(semi/24);y=st(np.sin(2*np.pi*np.cumsum(f0*(1+1.1*np.exp(-t/.012)))/SR)*np.exp(-t/(ln*.28)))
        y=y[::-1].copy() if rev else y;f=min(int(fade*SR),len(y));y[-f:]*=np.linspace(1,0,f)[:,None];return norm(y)
    air0=X.air
    def air(ln,F,peak=.5,seed=1,q=.7,p0=0,p1=0):
        y=air0(ln,F,peak,seed,q*.8,p0,p1);y=np.repeat(y[::4],4,0)[:len(y)];return np.round(y*31)/31   # 계단진 잡음
    paper=lambda ln,f0,f1,seed=1,peak=.45,grain=.5:air(ln,[(0,f0),(1,f1)],peak,seed,1.1)
    def mel(part,s,d,v):
        T=max(t for _,t,_ in s)+d+.8;return norm(play_(part,[(t,t+d,X.p(k),v*g) for k,t,g in s],T)[:int(T*SR)].astype('float64'))
    up=lambda s,v=.5,d=.35:mel('up',s,d,60+80*v);mar=lambda s,d=.18:mel('mar',s,max(d,.12),100)
    for M in(V1,X):
        for k,f in dict(gl=gl,smp=smp,hit=hit,air=air,paper=paper,up=up,mar=mar,tone=lambda s,d=.12,b=1.:gl(s,d,b)).items():
            if hasattr(M,k):setattr(M,k,f)
    v0=X.verb;X.verb=lambda y,w,T:v0(y,w*.75,min(T,.9))
    return V1,X
MOOD=[f'{a}-{m}-{v}' for a in('theme','birthday') for m in('seungjae','taegeon','doha','junhee') for v in('thin','warm')]
def install():
    """작업폴더 결과를 게임에 넣음. 배경음 96k/128k · 장면용 편곡과 징글 64k/96k(예전과 같음)"""
    G=os.path.join(SRC,'../../game/public/audio');W=R0.S+'/game';import tracks3 as T3
    def enc(w,o,a,b):
        for e,c in(('ogg',['libopus','-b:a',a]),('mp3',['libmp3lame','-b:a',b])):subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a',*c,f'{o}.{e}'],check=True)
    import jingles as J;from concurrent.futures import ThreadPoolExecutor
    L=[(f'{W}/{a}.wav',f'{G}/mood/{a}','64k','96k') if a in MOOD else (f'{W}/{a}.wav',f'{G}/{a}','96k','128k') for a in['title',*T1.SONGS,*T2.SONGS2,*T3.ALL]]+[(f'{W}/jingle/j-{a}.wav',f'{G}/jingle/j-{a}','64k','96k') for a in J.J]
    with ThreadPoolExecutor(4) as x:list(x.map(lambda q:enc(*q),L))
    X=sfx()[1];X.sprite2();q=os.path.join(SRC,'../../game/data/sfx.json');t=open(q,encoding='utf8').read();open(q,'w',encoding='utf8').write(t.replace('bgm-renewal/sfx2.py sprite가','bgm-renewal/retro.py install이'))
if __name__=='__main__':
    what,*names=sys.argv[1:]
    if what=='song':
        import tracks3 as T3
        for a in names or['title',*T1.SONGS,*T2.SONGS2,*T3.ALL]:
            COUNT.clear();_fc.clear()
            if a=='title':T1.title()
            elif a in T1.SONGS:T1.song(a)
            elif a in T2.SONGS2:T2.song2(a)
            else:T3.job(a)
            print('  음 수',COUNT,flush=True)
    if what=='jingle':
        j=jingles();import jingles as J
        for a in names or J.J:_fc.clear();j(a)
    if what=='sfx':
        LIFT=set('pulseAlert select choice back toggleOff keytap whoosh tick slotRemove shutter heartbeat'.split())   # 새 무대곡 위에서 예전만큼 들리게 2dB
        V1,X=sfx();os.makedirs(R0.S+'/sfx/new',exist_ok=True)
        for a in names or[*V1.X,*X.X2]:
            _fc.clear()
            y=V1.wave(a) if a in V1.X else X.wave2(a);lv=X.PH[a]-X.phone(y) if a in X.PH else X.LV[a]-X.mom(y);y=y*10**((lv+2*(a in LIFT))/20);e=np.where(np.abs(y).max(1)>10**(-62/20))[0][-1]+400;y=y[:min(e,int(2.55*SR))];k=min(len(y)//4,int(.5*SR));y[-k:]*=(np.cos(np.linspace(0,np.pi/2,k))**2)[:,None];m=V1.margin(y)
            sf.write(f'{R0.S}/sfx/new/{a}.wav',y,SR,subtype='PCM_24');print('%-10s'%a,'%.2f초'%(len(y)/SR),'여유 %+3.0f %+3.0f'%(m['home'],m['stage']),'!!' if m['home']<10 or m['stage']<3 else '',flush=True)
    if what=='install':install()
