# 효과음 SNS 4종과 공용 도구(나머지 44종 · 묶음은 sfx2.py): BGM_WORK=작업폴더 python3 sfx.py [이름…]. 재료는 tracks2.py와 같음(업라이트 · VSCO 2 CE 타악 · 마림바, 모두 CC0)
# 원칙: 높은 종소리 없음(5kHz 위 깎음), 첫소리는 둥글게, 조작음은 0.2초 안, 음이 있는 소리는 「이름」의 음(B D E F#)과 A만
# 크기: 종류별 목표(LV)에 맞추고, 배경음 위로 얼마나 들리는지(margin)를 함께 잼. !!는 묻힐 수 있음.
from tracks2 import *
from scipy.signal import resample_poly,sosfilt_zi
UP=sfz(glob.glob(D+'/kw/**/*.sfz',recursive=True)[0]);PC=bank('perc')
def hit(name,semi=0,ln=.2,lp=2600,hp=60,at=.004,fade=.06,rev=False,start=0):
    z=next(z for z in PC if name in z['f']);x=get(z);x=x[onset(x)+int(start*SR):];y=shift(x,semi,ln*SR).astype('float64').copy()
    y=sosfilt(butter(2,lp,'low',fs=SR,output='sos'),sosfilt(butter(2,hp,'high',fs=SR,output='sos'),y,axis=0),axis=0)
    if rev:y=y[::-1].copy()
    a=int(at*SR);y[:a]*=(np.sin(np.linspace(0,np.pi/2,a))**2)[:,None];f=min(int(fade*SR),len(y));y[-f:]*=(np.cos(np.linspace(0,np.pi/2,f))**2)[:,None];return y/np.abs(y).max()
def paper(ln,f0,f1,seed=1,peak=.45,grain=.5):
    """종이: 북 가죽을 쓸어내린 녹음 + 잘게 바스락거림. 밝기가 f0→f1로 움직임"""
    n=int(ln*SR);r=np.random.default_rng(seed);z=next(z for z in PC if 'bassdrum_rub%d'%(1+seed%4) in z['f']);x=get(z);k=int(np.argmax(np.convolve((x.mean(1)**2),np.ones(4000),'same')));k=max(0,min(k-n//2,len(x)-n-2));x=x[k:k+n].astype('float64');x=sosfilt(butter(3,900,'high',fs=SR,output='sos'),x,axis=0);x/=np.sqrt((x**2).mean())+1e-9
    g=np.repeat(r.random(n//180+2)**3,180)[:n];g=np.convolve(g,np.hanning(240)/120,'same');nz=r.normal(size=(n,2))*(1-grain+grain*3*g)[:,None];s=.6*x+.5*nz;o=np.zeros_like(s);B=512
    for i in range(0,n,B//2):   # 움직이는 저역통과(겹쳐 더하기)
        q=i/n;fc=f0*(f1/f0)**q;w=s[i:i+B];w=w*np.sin(np.pi*(np.arange(len(w))+.5)/B)[:,None]**2;F=np.fft.rfft(w,B,axis=0);fr=np.fft.rfftfreq(B,1/SR);F*=(1/np.sqrt(1+(fr/fc)**4)*(fr/(fr+500)))[:,None];y=np.fft.irfft(F,B,axis=0)[:min(B,n-i)];o[i:i+len(y)]+=y
    t=np.linspace(0,1,n);e=np.where(t<peak,np.sin(np.pi/2*t/peak)**2,np.cos(np.pi/2*(t-peak)/(1-peak))**2);o*=e[:,None];return o/np.abs(o).max()
def up(s,v=.5,d=.35):
    ns=[(t,t+d,t+d,p(k),int(v*112*g)) for k,t,g in s];T=max(t for _,t,_ in s)+d+.8;y=sosfilt(butter(1,3600,'low',fs=SR,output='sos'),upright(ns,T,UP),axis=0)[:int(T*SR)];return y/np.abs(y).max()
def mar(s,d=.18):
    T=max(t for _,t,_ in s)+d+.6;y=inst('mar',[(t,t+d,p(k),g) for k,t,g in s],T,.12)[:int(T*SR)].astype('float64');return y/np.abs(y).max()
def mixt(*L,ln=None):
    n=max(int(t*SR)+len(y) for y,t,g in L);b=np.zeros((n,2))
    for y,t,g in L:s=int(t*SR);b[s:s+len(y)]+=y*g
    return b if ln is None else b[:int(ln*SR)]
X={
 'receive':(lambda:mixt((up([('A4',0,.8),('E5',.11,.9)],.5,.26),0,.55),(mar([('A4',0,.8),('E5',.11,.9),('B5',.11,.8)],.12),0,1),(hit('Quinto-Tap1_v1_rr2',9,.05,2600,400),.11,.3)),.09,'마림바와 업라이트 두 음'),
 'send':(lambda:mixt((paper(.16,1200,4200,2,.6,.3),0,.8),(mar([('F#5',.09,1)],.08),0,.6)),.05,'종이비행기를 날림'),
 'pulseAlert':(lambda:mixt((mar([('B5',0,.8),('F#5',.07,.8),('D5',.14,1)],.12),0,1),(up([('D5',.14,1)],.5,.2),0,.4)),.08,'마림바 세 음이 굴러 내려옴'),
 'postAlert':(lambda:mixt((paper(.16,3600,1300,1,.35),0,.6),(up([('B4',.13,1),('F#5',.13,.6)],.52,.35),0,1),(hit('LogDrumHi_MedM_v1_rr2',15,.08,2400,300),.12,.4)),.08,'편지가 들어와 놓임'),
}
# 들리는 크기 목표(LUFS, 400ms 최대, 게임에서 나는 크기의 4배 기준 = 배경음 -17.2와 같은 자): 틱 · 조작 · 결과 · 사건 · 큰 순간
LV={-36:'keytap tick',-31:'tap select send page choice locked toggleOn toggleOff open close back error pop whoosh slotPut slotRemove cardFlip shutter',-26:'receive pulseAlert postAlert coin shine stamp statUp statDown relUp relDown heartbeat',-23.5:'buzz warn ring notify success fail choiceKey rankUp levelUp reward unlock dayStart dayEnd weekStart',-20:'great trophy moment'}
LV={n:k for k,v in LV.items() for n in v.split()}
_b={}
def margin(y):
    """폰 스피커에서 HOME · 무대 곡이 큰 순간(90%)에도 가장 잘 들리는 띠가 얼마나 위인지(dB). 40ms 창, 1/3옥타브, 방 소음 바닥 포함"""
    N=1764;w=np.hanning(N);f=np.fft.rfftfreq(N,1/SR);fc=[250*2**(i/3) for i in range(16)]
    def B(x):
        F=np.stack([np.abs(np.fft.rfft(x[i:i+N]*w))**2 for i in range(0,len(x)-N,N//2)])/(1+(350/np.maximum(f,1))**6);return np.stack([F[:,(f>=c/2**(1/6))&(f<c*2**(1/6))].sum(1) for c in fc],1)
    if not _b:
        for k in('home','stage'):b=B(sf.read(f'{S}/game/{k}.wav')[0][:50*SR].mean(1)) if os.path.exists(f'{S}/game/{k}.wav') else B(np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'{HERE}/../../game/public/audio/{k}.mp3','-t','50','-f','f32le','-ac','1','-ar',str(SR),'-'],capture_output=True).stdout,'float32'));_b[k]=np.percentile(b,90,0)+b.sum(1).mean()*10**-3.8
    e=B(np.r_[np.zeros(N),y.mean(1),np.zeros(N)]);return {k:10*np.log10((e/b).max()+1e-9) for k,b in _b.items()}
HERE=os.path.dirname(os.path.abspath(__file__))
def wave(name):
    f,wet,_=X[name];y=f();y=np.vstack([np.zeros((int(.02*SR),2)),y,np.zeros((int(.5*SR),2))]);y=hall(y,wet,.8) if wet else y
    return sosfilt(butter(4,5200,'low',fs=SR,output='sos'),sosfilt(butter(2,70,'high',fs=SR,output='sos'),y,axis=0),axis=0)
K1=np.array([[1.53512485958697,-2.69169618940638,1.19839281085285,1,-1.69065929318241,.73248077421585],[1,-2,1,1,-1.99004745483398,.99007225036621]])
def mom(y):
    """400ms 최대 크기(K 가중, 게임 SFX_TRIM_DB와 같은 기준)"""
    z=sosfilt(K1,resample_poly(np.vstack([np.zeros((SR//2,2)),y,np.zeros((SR//2,2))]),160,147,axis=0),axis=0);e=(z**2).sum(1);c=np.cumsum(np.r_[0,e]);n=19200;return -.691+10*np.log10(((c[n:]-c[:-n])/n).max()+1e-12)
def stat(y):
    m=y.mean(1);F=np.abs(np.fft.rfft(m,1<<17))**2;fr=np.fft.rfftfreq(1<<17,1/SR);c=(F*fr).sum()/F.sum();hi=F[fr>2500].sum()/F.sum()*100;lo=F[fr>300].sum()/F.sum()*100
    e=np.convolve(m**2,np.ones(441)/441,'same');k=e.argmax();d=np.argmax(e[k:]<e[k]/1000)/SR*1000;return '밝기 %4.0fHz 2.5k위 %4.1f%% 300위 %3.0f%% 울림 %4.0fms 최고 %.2f'%(c,hi,lo,d,np.abs(y).max())
if __name__=='__main__':
    os.makedirs(S+'/sfx/new',exist_ok=True)
    for a in sys.argv[1:] or X:
        y=wave(a);y=np.repeat(y.mean(1)[:,None],2,1);y*=10**((LV[a]-mom(y))/20)
        e=np.where(np.abs(y).max(1)>10**(-62/20))[0][-1]+400;y=y[:e];y[-400:]*=np.linspace(1,0,400)[:,None];m=margin(y)
        sf.write(f'{S}/sfx/new/{a}.wav',y,SR,subtype='PCM_24');subprocess.run(['ffmpeg','-v','error','-y','-i',f'{S}/sfx/new/{a}.wav','-c:a','libmp3lame','-b:a','128k',f'{S}/sfx/new/{a}.mp3'],check=True)
        print('%-10s'%a,'%.1f'%mom(y),'%.2f초'%(len(y)/SR),'여유 HOME %+3.0f 무대 %+3.0f'%(m['home'],m['stage']),'!!' if m['home']<10 or m['stage']<3 else '  ',stat(y),flush=True)
