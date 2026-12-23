# BGM 개편 비교곡 렌더 (원곡 · 연주 · 악기 재생이 모두 이 파일에 있음)
# 필요: numpy · scipy · soundfile · ffmpeg. 실행: BGM_WORK=작업폴더 python3 -I render.py
# 작업폴더/dl 에 미리 받아 둘 것 (저장소에는 넣지 않음)
#   sal/   SalamanderGrandPianoV3 44.1kHz 16bit (freepats.zenvoid.org, CC BY 3.0)
#   kw/    UprightPianoKW-SFZ-20220221 (freepats.zenvoid.org, CC0)
#   vsco/  Violin·Viola·CelloEnsSusVib.sfz (github.com/sgossner/VSCO-2-CE SFZ 브랜치, CC0) — wav는 실행 중 받음
#   fluid/p.js  FluidR3 GM acoustic_grand_piano-mp3.js (gleitz/midi-js-soundfonts)
import re,os,base64,json,subprocess,urllib.request,urllib.parse,io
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
def score():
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
def strings(ph,total,T):
    """현 : B 구간과 A2 뒤쪽, 피아노 뒤에 얇게"""
    base='https://raw.githubusercontent.com/sgossner/VSCO-2-CE/SFZ/'
    buf=np.zeros((int((total+7)*SR),2),'float32');Rs={}
    for k in('Violin','Viola','Cello'):
        Rs[k]=sfz(f'{D}/vsco/{k}EnsSusVib.sfz')
    part={'A2':[None]*4+[("G4","B3","E3"),("E4","G3","A2"),("F#4","A3","D3"),("F#4","A3","D3")],
          'B':[("F#5","D4","B2"),("E5","A3","C#3"),("F#5","A3","D3"),("D5","B3","G2"),("G5","B3","E3"),("F#5","C#4","A#2"),("F#5","D4","B2"),("G5","Bb3","E3")],
          'O':[("B4","D4","G2"),("C#5","E4","G2"),None,None,None,None,None,None]}
    for bar,(nm,i,lv) in enumerate(ph):
        c=part.get(nm,[None]*8)[i]
        if not c:continue
        t0=np.interp(bar*4*48,np.arange(len(T)),T);t1=np.interp((bar+1)*4*48,np.arange(len(T)),T)
        for k,n,pan in zip(('Violin','Viola','Cello'),c,(-.3,.2,.35)):
            n=p(n);z=pick(Rs[k],n,40) or min(Rs[k],key=lambda q:abs(int(q.get('pitch_keycenter',60))-n))
            f=z['f']
            if not os.path.exists(f):
                os.makedirs(os.path.dirname(f),exist_ok=True)
                u=base+urllib.parse.quote(os.path.relpath(f,D+'/vsco'));open(f,'wb').write(urllib.request.urlopen(u,timeout=30).read())
            y=shift(load(f),n-int(z.get('pitch_keycenter',60)),(t1-t0+.9)*SR).copy();y/=np.sqrt((y**2).mean())+1e-9
            L=len(y);a=int(.55*SR);env=np.ones(L);env[:a]=np.sin(np.linspace(0,np.pi/2,a))**2;b=min(int(.9*SR),L//2);env[-b:]=np.cos(np.linspace(0,np.pi/2,b))**2
            env*=.75+.35*np.sin(np.linspace(0,np.pi,L))
            add(buf,max(t0-.12,0),y*env[:,None]*np.array([1-pan*.5,1+pan*.5])*(.7 if k=='Violin' else .6)*{'A2':.55,'B':1,'O':.45}[nm])
    return buf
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
if __name__=='__main__':
    ev,ph=score();mech=perform(ev,ph,False);tot0=len(ph)*4*60/BPM
    hum,tot=perform(ev,ph,True)
    import sys;bars=len(ph)
    sal=sfz(D+'/sal/SalamanderGrandPianoV3_44.1khz16bit/SalamanderGrandPianoV3Retuned.sfz')
    kw=sfz([os.path.join(r,f) for r,_,fs in os.walk(D+'/kw') for f in fs if f.endswith('.sfz')][0])
    finish(hall(fpiano(mech,tot0)),tot0,'1-now')
    finish(hall(air(piano(mech,tot0,sal))),tot0,'2-inst')
    dry=air(piano(hum,tot,sal,relnoise=True));
    finish(hall(dry),tot,'3-perf')
    k=piano(hum,tot,kw,vt=.8,rel=.35);k=sosfilt(butter(1,3400,'low',fs=SR,output='sos'),k,axis=0)
    finish(hall(k,.11,1.2),tot,'4-upright')
    st=strings(ph,tot,tempo(ph,True));st=sosfilt(butter(1,5000,'low',fs=SR,output='sos'),st,axis=0)
    on=np.abs(st).sum(1)>1e-4;st*=np.sqrt((dry[on]**2).mean())/np.sqrt((st[on]**2).mean())*.42
    finish(hall(dry+st,.18,2.1),tot,'5-strings')
