# BGM 개편 비교곡 렌더 (원곡 · 연주 · 악기 재생이 모두 이 파일에 있음)
# 필요: numpy · scipy · soundfile · ffmpeg. 실행: BGM_WORK=작업폴더 python3 -I render.py [upright|title|compare]
# 작업폴더/dl 에 미리 받아 둘 것 (저장소에는 넣지 않음)
#   sal/   SalamanderGrandPianoV3 44.1kHz 16bit (freepats.zenvoid.org, CC BY 3.0)
#   kw/    UprightPianoKW-SFZ-20220221 (freepats.zenvoid.org, CC0)
#   vsco/  Violin·Viola·CelloEnsSusVib.sfz (github.com/sgossner/VSCO-2-CE SFZ 브랜치, CC0) — wav는 실행 중 받음
#   fluid/p.js  FluidR3 GM acoustic_grand_piano-mp3.js (gleitz/midi-js-soundfonts)
import sys,glob,re,os,base64,json,subprocess,urllib.request,urllib.parse,io
import numpy as np, soundfile as sf
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
S=os.environ['BGM_WORK'];D=S+'/dl';SR=44100
for q in('work','out'):os.makedirs(f'{S}/{q}',exist_ok=True)
N={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def p(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)$',s);return N[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
# ---------- 곡 : D장조 4/4, 선율(음,박) ----------
A1=["F#5 1.5 E5 .5 D5 1 B4 1","C#5 1.5 D5 .5 E5 2","A5 1 E5 1 C#5 1.5 A4 .5","D5 1 C#5 .5 D5 .5 F#5 2",
    "G5 1.5 F#5 .5 E5 1 B4 1","D5 1.5 E5 .5 C#5 2","D5 3 R 1","R 1 A4 .5 B4 .5 D5 1 E5 1"]
A2=A1[:4]+["G5 1.5 A5 .5 B5 1 F#5 1","E5 1.5 F#5 .5 G5 1 E5 1","D5 3 R 1","R 2 F#5 1 A5 1"]
B=["B5 1.5 A5 .5 F#5 2","A5 1.5 F#5 .5 E5 2","D5 .5 E5 .5 F#5 1 A5 2","B5 1 A5 .5 G5 .5 D5 2",
   "E5 .5 F#5 .5 G5 1 B5 2","A#5 1 C#6 1 F#5 2","D6 1.5 C#6 .5 B5 1 F#5 1","Bb5 1.5 A5 .5 G5 1 E5 1"]
IN=["R 4","R 4","R 4","R 2 A4 1 D5 1"]
OUT=A1[:4]+["G5 1.5 F#5 .5 E5 1 B4 1","D5 1.5 E5 .5 C#5 2","D5 4","R 4"]
# 화음 : (시작박, 왼손 8분음 펼침, 안쪽 성부)
def H(*x): return x
G=(0,"G2 D3 A3 B3 D4 B3 A3 D3","B4 D5"); AG=(0,"G2 E3 A3 C#4 E4 C#4 A3 E3","A4")
Fm=(0,"F#2 C#3 A3 E4 C#4 A3 E3 C#3","E4 A4"); Bm=(0,"B2 F#3 D4 A3 C#4 D4 F#3 A3","A4")
Em=(0,"E2 B2 G3 D4 F#4 D4 G3 B2","G4"); A7=(0,"A2 E3 G3 D4 E4 D4 G3 E3","G4")
A7b=(0,"A2 E3 G3 D4 C#4 G3 E3 G3","G4");Dd=(0,"D2 A2 F#3 A3 E4 A3 F#3 A2","F#4 A4"); DF=(0,"F#2 A2 D3 A3 C4 A3 D3 A2","F#4")
cA=[G,AG,Fm,Bm,Em,A7b,Dd,DF]; 
cB=[(0,"B2 F#3 A3 D4 F#4 D4 A3 F#3","D5 F#5"),(0,"C#3 E3 A3 C#4 E4 C#4 A3 E3","C#5"),(0,"D3 A3 D4 F#4 E4 D4 A3 F#3","D5"),(0,"G2 D3 B3 D4 G4 D4 B3 D3","B4"),
    (0,"E2 B2 G3 B3 E4 B3 G3 B2","G5"),(0,"A#2 F#3 C#4 E4 C#4 F#3 E3 F#3","C#5"),(0,"B2 F#3 D4 F#4 A3 D4 F#4 D4","F#5"),(0,"E2 Bb2 G3 D4 A2 E3 G3 C#4","G4 D5")]
cI=[(0,"G2 D3 A3 B3 D4 A4 F#4 D4",""),(0,"G2 E3 A3 C#4 E4 A4 E4 C#4",""),(0,"D3 A3 E4 F#4 A4 F#4 E4 A3",""),(0,"D3 A3 E4 F#4 A4 F#4 E4 A3","")]
cO=[G,AG,Fm,Bm,Em,A7b,Dd,(0,"D2 A2 F#3 A3 E4 A4 E4 A3","")]
cA2=cA[:7]+[(0,"A2 E3 A3 C#4 E4 C#4 A3 E3","")]
secs=[('I',IN,cI,.52,0),('A',A1,cA,.60,0),('A2',A2,cA2,.65,1),('B',B,cB,.71,2),('O',OUT,cO,.56,0)]
def score(secs=None):
    secs=secs or globals()['secs']
    ev=[];bar=0;ph=[]
    for nm,mel,ch,lv,dens in secs:
        for i,(m,c) in enumerate(zip(mel,ch)):
            b=bar*4;t=m.split();x=b
            for n,d in zip(t[::2],t[1::2]):
                d=float(d)
                if n!='R': ev.append(dict(b=x,d=d,n=p(n),k='M',sec=nm,i=i,lv=lv))
                x+=d
            for j,n in enumerate(c[1].split()):
                ev.append(dict(b=b+j*.5,d=.5,n=p(n),k='L',j=j,sec=nm,i=i,lv=lv))
            if dens and c[2]:
                for n in c[2].split():
                    if all(not(e['b']==b and e['n']==p(n)) for e in ev[-20:]): ev.append(dict(b=b,d=2,n=p(n),k='H',sec=nm,i=i,lv=lv))
            if nm=='B' and i in(0,3,4,6): ev.append(dict(b=b,d=2,n=p(c[1].split()[0])-12 if p(c[1].split()[0])>38 else p(c[1].split()[0]),k='L',j=0,sec=nm,i=i,lv=lv))
            ph.append((nm,i,lv));bar+=1
    top={(e['b'],e['n']) for e in ev if e['k']=='M'};ev=[e for e in ev if e['k']=='M' or (e['b'],e['n']) not in top]
    return ev,ph
BPM=74
def tempo(ph,human):
    nb=len(ph)*4;res=48
    if human:
        # 프레이즈(4마디)마다 가운데로 나아가고 끝에서 늦춤 + 구간 끝 숨
        bp=np.zeros(nb*res)
        for k in range(nb*res):
            x=k/res;nm,i,_=ph[int(x//4)];q=((i%4)*4+x%4)/16
            v=BPM*(1+.055*np.sin(np.pi*min(q*1.15,1))-.035)
            if i%4==3: v*=1-.10*((x%4)/4)**2
            if i==len([1 for z in ph if z[0]==nm])-1: v*=1-.16*((x%4)/4)**2
            if nm=='B': v*=1.045
            if nm=='O': v*=.965
            bp[k]=v
        T=np.concatenate([[0],np.cumsum(60/bp/res)])
    else: T=np.arange(nb*res+1)*60/BPM/res
    return T
def perform(ev,ph,human):
    nb=len(ph)*4;res=48;T=tempo(ph,human)
    at=lambda b:np.interp(b*res,np.arange(len(T)),T)
    r=np.random.default_rng(7);dr=0;out=[]
    for e in sorted(ev,key=lambda e:(e['b'],e['n'])):
        t=at(e['b']);bar=int(e['b']//4);half=e['sec']=='B' and e['i']==7 and e['b']%4<2;end=at(min((bar+1)*4-(2 if half else 0),nb))
        if not human: out.append((t,at(e['b']+e['d']),end,e['n'],88 if e['k']=='M' else 70));continue
        dr=.8*dr+r.normal(0,.0022);q=((e['i']%4)*4+e['b']%4)/16;arc=np.sin(np.pi*min(q*1.1,1))
        if e['k']=='M':
            v=e['lv']*104+9*arc+(e['n']-74)*.75+min(e['d'],2)*3-(6 if e['b']%1 else 0)+r.normal(0,1.6);t+=dr-.004
        elif e['k']=='L':
            v=e['lv']*66+5*arc+[9,-4,0,3,4,-2,-4,-6][e['j']]+r.normal(0,2);t+=dr+.010+(0 if e['j'] else -.012)
        else: v=e['lv']*60+4*arc+r.normal(0,2);t+=dr+.014+.012*r.random()
        out.append((max(t,0),at(e['b']+e['d']),end+.07,e['n'],int(np.clip(v,18,118))))
    return out if not human else (out,T[-1])
# ---------- 악기 ----------
cache={}
def load(f):
    if f not in cache:
        x,sr=sf.read(f,dtype='float32',always_2d=True)
        if x.shape[1]==1:x=np.repeat(x,2,1)
        cache[f]=x if sr==SR else resample_poly(x,SR,sr).astype('float32')
    return cache[f]
def sfz(path):
    d=os.path.dirname(path);g={};gl={};pr='';out=[]
    txt=re.sub(r'//.*','',open(path,encoding='latin1').read().replace('\r',''))
    for h,b in re.findall(r'<(\w+)>([^<]*)',txt):
        o={k:v.strip() for k,v in re.findall(r'(\w+)=(.*?)(?=\s+\w+=|\s*$)',b,re.S)}
        if h=='control':pr=o.get('default_path','').replace('\\','/')
        elif h=='global':gl=o;g=dict(gl)
        elif h=='group':g={**gl,**o}
        elif h=='region':
            z={**g,**o}
            if 'key' in z:
                for q in('lokey','hikey','pitch_keycenter'):z.setdefault(q,z['key'])
            if 'sample' in z: z['f']=d+'/'+pr+z['sample'].replace('\\','/');out.append(z)
    return out
def pick(R,n,v,trig='attack'):
    for z in R:
        if z.get('trigger','attack')==trig and int(z.get('lokey',0))<=n<=int(z.get('hikey',127)) and int(z.get('lovel',0))<=v<=int(z.get('hivel',127)) and 'locc64' not in z and 'on_locc64' not in z: return z
def shift(x,semi,ln):
    r=2**(semi/12);n=min(int(ln),int((len(x)-2)/r));i=np.arange(n)*r;k=i.astype(int);f=(i-k)[:,None]
    return x[k]*(1-f)+x[k+1]*f
def add(buf,t,y):
    s=int(t*SR);y=y[:max(0,len(buf)-s)];buf[s:s+len(y)]+=y
def piano(notes,total,R,rel=.28,vt=.73,relnoise=False):
    buf=np.zeros((int((total+7)*SR),2),'float32')
    last={}
    for t,off,ped,n,v in sorted(notes):last.setdefault(n,[]).append(t)
    for t,off,ped,n,v in notes:
        z=pick(R,n,v);x=load(z['f']);e=max(off,ped)
        nx=[u for u in last[n] if u>t+.02]
        if nx:e=min(e,nx[0]+.02)
        assert abs(n-int(z.get('pitch_keycenter',60)))<=4,('녹음과 음이 너무 멂',n,z['f'])
        semi=n-int(z.get('pitch_keycenter',60))+float(z.get('tune',0))/100
        y=shift(x,semi,(e-t+rel*3)*SR).copy()
        g=(1-vt)+vt*(v/127)**2
        k=int((e-t)*SR)
        if k<len(y): y[k:]*=np.exp(-np.arange(len(y)-k)/SR/(rel/3))[:,None]
        add(buf,t,y*g)
        if relnoise:
            q=pick(R,n,v,'release')
            if q:add(buf,e,load(q['f'])*10**(-37/20)*.8*(v/127)*np.exp(-(e-t)*.23))
    return buf
def onset(x):
    k=int(np.argmax(np.abs(x).max(1)>.05*np.abs(x).max()));return max(0,k-40)
KW_CENT={30:-36,33:-18,36:-24,39:-8,42:-12}   # 녹음이 원래 낮은 저음(측정, 센트)
def upright(notes,total,R):
    """건반마다 녹음 하나만 써서 세기에 따라 음색이 갑자기 바뀌지 않게 하고(세기는 크기와 밝기로), 건반마다 크기를 고르고, 다시 칠 때 앞 울림을 천천히 줄임"""
    buf=np.zeros((int((total+7)*SR),2),'float32');lev={};prep={}
    def smp(z):
        f=z['f']
        if f not in prep:
            x=load(f)
            if 'cutoff' in z:x=sosfilt(butter(2,float(z['cutoff']),'low',fs=SR,output='sos'),x,axis=0)
            x=x[onset(x):];prep[f]=x;lev[f]=20*np.log10(np.sqrt((x[:int(.4*SR)]**2).mean()))
        return prep[f],lev[f]
    ks=sorted(notes);nxt={}
    for i,(t,*_,n,v) in enumerate(ks):nxt.setdefault(n,[]).append(t)
    for t,off,ped,n,v in ks:
        e=max(off,ped);u=[q for q in nxt[n] if q>t+.03];fade=.35
        if u and u[0]<e:e=u[0];fade=.22
        for z,w in((pick(R,n,40 if n<68 else 110),1),):   # 고음은 울림이 긴 쪽 녹음
            k=int(z.get('pitch_keycenter',60));assert abs(n-k)<=4,(n,z['f'])
            x,L=smp(z);want=-11.5-max(0,n-72)*.18   # 건반 사이 크기 고르기
            y=shift(x,n-k-KW_CENT.get(k,0)/100,(e-t+fade*4)*SR).copy()*10**((want-L)/20)
            c=int((e-t)*SR)
            if c<len(y):y[c:]*=np.exp(-np.arange(len(y)-c)/SR/fade*2.2)[:,None]
            f0=440*2**((n-69)/12);y=sosfilt(butter(2,max(1300,1.9*f0)*(.7+.45*v/127),'low',fs=SR,output='sos'),y,axis=0)  # 펠트처럼 타건을 둥글게
            q=int(.008*SR);y[:q]*=(np.sin(np.linspace(0,np.pi/2,q))**2)[:,None]
            m=min(len(y)//3,int(.25*SR));y[-m:]*=np.linspace(1,0,m)[:,None]
            add(buf,t,y*w*(.10+.90*(v/127)**1.7))
    return buf
def fluid():
    s=open(D+'/fluid/p.js').read();m=dict(re.findall(r'"([A-G]b?\d)": "data:audio/mp3;base64,([^"]+)"',s));c={}
    def g(n):
        if n not in c:
            nm=['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'][n%12]+str(n//12-1);f=f'{S}/work/f{n}.wav'
            subprocess.run(['ffmpeg','-v','error','-y','-i','-','-ar','44100','-ac','2',f],input=base64.b64decode(m[nm]),check=True);c[n]=f
        return c[n]
    return g
def fpiano(notes,total):
    g=fluid();buf=np.zeros((int((total+7)*SR),2),'float32')
    for t,off,ped,n,v in notes:
        x=load(g(n));k=int((ped-t)*SR);y=x[:k+8000].copy()
        if k<len(y):y[k:]*=np.linspace(1,0,len(y)-k)[:,None]
        add(buf,t,y*(v/127)**2)
    return buf
PAD={'A2':[None]*4+[("G4","B3","E3"),("E4","G3","A2"),("F#4","A3","D3"),("E4","A3","A2")],
     'B':[("F#5","D4","B2"),("E5","A3","C#3"),("F#5","A3","D3"),("D5","B3","G2"),("G5","B3","E3"),("F#5","C#4","A#2"),("F#5","D4","B2"),("G5","Bb3","E3")],
     'O':[("B4","D4","G2"),("C#5","E4","G2")]+[None]*6}
def pads(ph):
    return [(b*4,4,k,n,{'A2':.55,'B':1,'O':.45}[nm]) for b,(nm,i,_) in enumerate(ph) if nm in PAD and PAD[nm][i] for k,n in zip(('Violin','Viola','Cello'),PAD[nm][i])]
# 타이틀 : 두 번째 A에서 첼로가 선율에 대답
CEL=["B3 2 D4 2","C#4 2 A3 2","A3 2 E3 2","D4 2 C#4 2","B3 2 G3 2","A3 2 G3 2","F#3 4","E3 2 A3 2"]
def title_strings(ph):
    out=[]
    for b,(nm,i,_) in enumerate(ph):
        if nm=='A2':
            x=b*4;t=CEL[i].split()
            for n,d in zip(t[::2],t[1::2]):out.append((x,float(d),'Cello',n,.95));x+=float(d)
            if i>=4:out+=[(b*4,4,'Viola',PAD['A2'][i][1],.45)]
    return out+[q for q in pads(ph) if ph[int(q[0]//4)][0]!='A2']
def strings(parts,total,T):
    base='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/SFZ/'
    buf=np.zeros((int((total+7)*SR),2),'float32');Rs={k:sfz(f'{D}/vsco/{k}EnsSusVib.sfz') for k in('Violin','Viola','Cello')}
    at=lambda b:np.interp(b*48,np.arange(len(T)),T)
    for b,d,k,n,g in parts:
        t0,t1=at(b),at(b+d);n=p(n);pan={'Violin':-.3,'Viola':.2,'Cello':.35}[k]
        z=min(Rs[k],key=lambda q:(abs(int(q['pitch_keycenter'])-n),int(q.get('lovel',0))));f=z['f']
        if not os.path.exists(f):
            os.makedirs(os.path.dirname(f),exist_ok=True)
            open(f,'wb').write(urllib.request.urlopen(base+urllib.parse.quote(os.path.relpath(f,D+'/vsco')),timeout=30).read())
        y=shift(load(f),n-int(z['pitch_keycenter']),(t1-t0+.9)*SR).copy();y/=np.sqrt((y**2).mean())+1e-9
        L=len(y);a=int((.55 if d>2 else .3)*SR);env=np.ones(L);env[:a]=np.sin(np.linspace(0,np.pi/2,a))**2;m=min(int(.9*SR),L//2);env[-m:]=np.cos(np.linspace(0,np.pi/2,m))**2
        env*=.75+.35*np.sin(np.linspace(0,np.pi,L))
        add(buf,max(t0-.12,0),y*env[:,None]*np.array([1-pan*.5,1+pan*.5])*(.7 if k=='Violin' else .6)*g)
    return buf
def mix(dry,st,amt):
    st=sosfilt(butter(1,5000,'low',fs=SR,output='sos'),st,axis=0);on=np.abs(st).sum(1)>1e-4
    return dry+st*np.sqrt((dry[on]**2).mean())/np.sqrt((st[on]**2).mean())*amt
def hall(x,wet=.16,rt=1.9,seed=3):
    r=np.random.default_rng(seed);n=int(rt*1.2*SR);t=np.arange(n)/SR;ir=np.zeros((n,2))
    for lo,hi,q in((150,700,1.),(700,2500,.85),(2500,7000,.5)):
        ir+=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),r.normal(size=(n,2)),axis=0)*np.exp(-6.9*t/(rt*q))[:,None]
    ir*=np.clip(t/.03,0,1)[:,None];ir=np.vstack([np.zeros((int(.022*SR),2)),ir]);ir/=np.sqrt((ir**2).sum(0))
    w=np.stack([fftconvolve(x[:,c],ir[:,c]) for c in(0,1)],1)[:len(x)]
    return x+w*wet/.16*.35
def air(x):
    """폰 스피커용 2kHz 위 +3dB"""
    return x+.41*sosfilt(butter(1,2000,'high',fs=SR,output='sos'),x,axis=0)
def finish(x,total,name,fold=True):
    n=int(total*SR);y=x[:n].astype('float64')
    if fold:y[:len(x)-n]+=x[n:]            # 꼬리를 앞에 접어 이음새 없이
    y=sosfilt(butter(2,28,'high',fs=SR,output='sos'),y,axis=0);y*=.5/np.abs(y).max()
    w=f'{S}/work/{name}.wav';sf.write(w,y,SR,subtype='PCM_24')
    r=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',w,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr
    I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]);LRA=re.findall(r'LRA:\s+([\d.]+)',r)[-1];pk=float(re.findall(r'Peak:\s+(-?[\d.]+)',r)[-1])
    g=min(-20-I,-1.2-pk);sf.write(w,y*10**(g/20),SR,subtype='PCM_24')
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libmp3lame','-b:a','160k',f'{S}/out/{name}.mp3'],check=True)
    print(name,'sec',round(total,2),'LUFS',round(I+g,1),'LRA',LRA,'peak',round(pk+g,1),flush=True)
TITLE=[('I',["R 4","R 4","F#5 1.5 E5 .5 D5 2","R 2 A4 1 D5 1"],cI,.50,0),('A',A1,cA,.60,0),('A2',A2,cA2,.64,1),('B',B,cB,.70,2),('O',OUT,cO,.57,0)]
def j_upright():
    ev,ph=score();h,t=perform(ev,ph,True);k=upright(h,t,sfz(glob.glob(D+'/kw/**/*.sfz',recursive=True)[0]))
    k=sosfilt(butter(1,4200,'low',fs=SR,output='sos'),k,axis=0);finish(hall(k,.11,1.2),t,'6-upright-fix')
def j_title():
    global BPM
    BPM=70;ev,ph=score(TITLE);h,t=perform(ev,ph,True);T=tempo(ph,True)
    d=air(piano(h,t,sfz(D+'/sal/SalamanderGrandPianoV3_44.1khz16bit/SalamanderGrandPianoV3Retuned.sfz'),relnoise=True))
    finish(hall(mix(d,strings(title_strings(ph),t,T),.42),.19,2.2),t,'7-title')
def j_compare():   # 처음 비교곡 1 · 2 · 3 · 5
    ev,ph=score();m=perform(ev,ph,False);t0=len(ph)*240/BPM;h,t=perform(ev,ph,True)
    R=sfz(D+'/sal/SalamanderGrandPianoV3_44.1khz16bit/SalamanderGrandPianoV3Retuned.sfz')
    finish(hall(fpiano(m,t0)),t0,'1-now');finish(hall(air(piano(m,t0,R))),t0,'2-inst')
    d=air(piano(h,t,R,relnoise=True));finish(hall(d),t,'3-perf');finish(hall(mix(d,strings(pads(ph),t,tempo(ph,True)),.42),.18,2.1),t,'5-strings')
if __name__=='__main__':
    for a in sys.argv[1:] or ['upright','title','compare']:globals()['j_'+a]()
