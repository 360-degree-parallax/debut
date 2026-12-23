# 효과음: BGM_WORK=작업폴더 python3 sfx.py [이름…]. 재료는 tracks2.py와 같음(업라이트 · VSCO 2 CE 타악 · 마림바, 모두 CC0)
# 원칙: 높은 종소리 없음(5kHz 위 깎음), 첫소리는 둥글게, 조작음은 0.2초 안, 음이 있는 소리는 「이름」의 음(B D E F#)과 A만
# 크기: 종류별 목표(LV)에 맞추고, 배경음 위로 얼마나 들리는지(margin)를 함께 잼. !!는 묻힐 수 있음. 다 만든 뒤 python3 sfx.py sprite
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
 'tap':(lambda:mixt((hit('Conga-Tap1_v1_rr1',3,.07,1900,120,.003,.05),0,1)),0,'손끝으로 책상을 톡'),
 'select':(lambda:mixt((paper(.09,3000,2000,2),0,.55),(hit('LogDrumHi_MedM_v1_rr1',17,.09,2600,330),.03,1)),0,'카드를 집어 나무에 톡'),
 'choice':(lambda:mixt((mar([('A4',0,.8),('D5',.07,1),('A5',.07,.5)],.10),0,1),(up([('D5',.07,1)],.5,.10),0,.4),(hit('LogDrumHi_MedM_v1_rr1',19,.06,2800,350),0,.5)),.05,'업라이트와 마림바 두 음'),
 'open':(lambda:mixt((paper(.15,1100,3600,1,.7),0,.9),(hit('LogDrumHi_MedM_v1_rr2',19,.08,2600,350),.11,.7)),.03,'종이를 펼침'),
 'close':(lambda:mixt((paper(.12,3200,1200,3,.3),0,.85),(hit('LogDrumLo_MedM_v1_rr1',17,.09,2200,280),.07,.85)),.03,'덮고 톡'),
 'back':(lambda:mixt((hit('LogDrumHi_MedM_v1_rr1',21,.07,2800,400),0,.8),(hit('LogDrumHi_MedM_v1_rr2',16,.09,2600,350),.07,1)),0,'나무 두 번, 아래로'),
 'page':(lambda:mixt((paper(.24,1100,3600,4,.55,.7),0,1),(hit('Quinto-Tap1_v1_rr1',5,.06,2000,300),.20,.3)),.04,'종이 한 장 넘김'),
 'stamp':(lambda:mixt((hit('BDrumNewhit_v3_rr1',7,.16,900,70,.003,.12),0,.75),(hit('Tumba-Tap1_v1_rr1',2,.12,2200,140),0,.9),(paper(.10,1800,900,2,.2),.05,.18)),.05,'책상이 울리는 도장'),
 'receive':(lambda:mixt((up([('A4',0,.8),('E5',.11,.9)],.5,.26),0,.55),(mar([('A4',0,.8),('E5',.11,.9),('B5',.11,.8)],.12),0,1),(hit('Quinto-Tap1_v1_rr2',9,.05,2600,400),.11,.3)),.09,'마림바와 업라이트 두 음'),
 'notify':(lambda:mixt((up([('F#5',0,1),('F#5',.13,1),('B4',.13,.7)],.58,.35),0,.8),(mar([('F#5',0,.9),('F#5',.13,1)],.14),0,.8),(hit('LogDrumHi_MedM_v1_rr1',19,.08,2800,350),0,.45),(hit('LogDrumHi_MedM_v1_rr2',19,.08,2800,350),.13,.45)),.08,'똑똑, 문 두드리듯'),
 'success':(lambda:mixt((up([('B4',0,.75),('D5',.07,.8),('E5',.14,.85),('F#5',.21,1),('A4',.21,.6)],.56,.55),0,.9),(mar([('B4',0,.7),('D5',.07,.8),('E5',.14,.9),('F#5',.21,1),('B5',.21,.5)],.2),0,.8)),.12,'타이틀 선율을 거꾸로 오름'),
 'coin':(lambda:mixt((hit('Tamb1-Hit_v1_rr1',-3,.13,4200,700),0,.40),(hit('Tamb1-Hit_v1_rr2',0,.16,4200,700),.085,.45),(mar([('D5',0,.8),('A5',.085,1)],.14),0,.8)),.04,'동전 짤랑, 마림바로 둥글게'),
 # ---- 나머지
 'send':(lambda:mixt((paper(.16,1200,4200,2,.6,.3),0,.8),(mar([('F#5',.09,1)],.08),0,.6)),.05,'종이비행기를 날림'),
 'pulseAlert':(lambda:mixt((mar([('B5',0,.8),('F#5',.07,.8),('D5',.14,1)],.12),0,1),(up([('D5',.14,1)],.5,.2),0,.4)),.08,'마림바 세 음이 굴러 내려옴'),
 'postAlert':(lambda:mixt((paper(.16,3600,1300,1,.35),0,.6),(up([('B4',.13,1),('F#5',.13,.6)],.52,.35),0,1),(hit('LogDrumHi_MedM_v1_rr2',15,.08,2400,300),.12,.4)),.08,'편지가 들어와 놓임'),
 'great':(lambda:mixt((up([('B4',0,.7),('D5',.07,.75),('E5',.14,.8),('F#5',.21,.85),('B5',.30,1),('D4',.30,.7),('F#4',.30,.7),('A4',.30,.7)],.66,.9),0,1),(mar([('B4',0,.7),('D5',.07,.7),('E5',.14,.8),('F#5',.21,.9),('B5',.30,1),('D6',.38,.6)],.25),0,.8),(hit('Tamb1-Shake_v1_rr1',-2,.35,4200,900,.02,.2),.30,.12)),.17,'성공보다 한 번 더 오름'),
 'fail':(lambda:mixt((up([('F5',0,.8),('D5',.15,.8),('G4',.15,.6)],.44,.40),0,.8),(mar([('F5',0,.8),('D5',.15,.9)],.14),0,.8)),.10,'짧게 가라앉는 두 음'),
 'moment':(lambda:mixt((up([('D3',0,.7),('A3',.09,.6),('E4',.18,.65),('F#4',.27,.7),('A4',.36,.75),('E5',.62,.8),('F#5',.86,1)],.60,1.1),0,1),(mar([('E5',.62,.6),('F#5',.86,.7)],.25),0,.35)),.20,'화음을 천천히 펼침'),
 'choiceKey':(lambda:mixt((up([('D3',0,.8),('A3',.02,.7),('D4',.04,.7),('A4',.06,.8),('D5',.08,1)],.60,.7),0,1),(hit('BDrumNewhit_v3_rr1',5,.14,700,70,.003,.1),0,.35),(mar([('A4',.06,.7),('D5',.08,.9)],.15),0,.5)),.14,'무게 있는 화음 하나'),
 'locked':(lambda:mixt((hit('Tumba-Tap1_v1_rr1',10,.05,1500,250),0,1),(hit('Tumba-Tap1_v1_rr2',8,.06,1300,250),.08,.8)),0,'잠긴 문고리를 두 번'),
 'toggleOn':(lambda:mixt((hit('LogDrumLo_MedM_v1_rr1',19,.05,2200,300),0,.7),(hit('LogDrumHi_MedM_v1_rr1',21,.07,2800,350),.045,1)),0,'딸깍, 위로'),
 'toggleOff':(lambda:mixt((hit('LogDrumHi_MedM_v1_rr1',22,.05,2800,400),0,.8),(hit('LogDrumHi_MedM_v1_rr2',17,.07,2600,350),.045,1)),0,'딸깍, 아래로'),
 'error':(lambda:mixt((hit('LogDrumLo_MedM_v1_rr1',15,.08,1700,260),0,1),(hit('LogDrumLo_MedM_v1_rr2',14,.10,1500,260),.09,1),(mar([('F4',0,.6),('E4',.09,.7)],.06),0,.6)),0,'둔한 나무 두 번'),
 'pop':(lambda:mixt((hit('Quinto-Tap1_v1_rr2',9,.05,2400,350),0,.8),(mar([('B5',.012,1)],.04),0,.45)),0,'말풍선이 톡'),
 'keytap':(lambda:mixt((hit('Conga-Tap1_v1_rr2',9,.035,3000,400,.002,.025),0,1)),0,'손끝 타자'),
 'whoosh':(lambda:mixt((paper(.34,700,4200,3,.6,.25),0,1)),.10,'커튼을 스침'),
 'tick':(lambda:mixt((hit('Claves1_Hit_v1_rr1',-12,.03,2400,400,.002,.02),0,1)),0,'나무 시곗바늘'),
 'slotPut':(lambda:mixt((paper(.07,3200,1800,1),0,.6),(hit('LogDrumHi_MedM_v1_rr1',16,.09,2500,320),.035,1),(mar([('D5',.05,1)],.08),0,.45)),.03,'카드를 칸에 끼움'),
 'slotRemove':(lambda:mixt((hit('LogDrumHi_MedM_v1_rr2',14,.05,2200,300),0,.8),(paper(.11,1600,3200,2,.5),.03,.75)),.02,'카드를 빼냄'),
 'cardFlip':(lambda:mixt((paper(.10,1500,4200,4,.6),0,.9),(hit('Quinto-Tap1_v1_rr1',7,.05,2400,350),.09,.6)),.02,'카드를 뒤집음'),
 'shine':(lambda:mixt((mar([('B5',0,.6),('D6',.06,.7),('F#6',.12,.8)],.25),0,1),(hit('Tamb1-Shake_v1_rr1',-3,.30,3800,900,.03,.2),.05,.18)),.17,'은은한 반짝임'),
 'shutter':(lambda:mixt((hit('Claves1_Hit_v1_rr1',-9,.025,3200,500,.002,.02),0,.7),(paper(.04,3600,2600,1),.01,.5),(hit('Claves1_Hit_v1_rr2',-13,.035,2600,400,.002,.025),.07,1),(paper(.05,3000,2000,2),.075,.5)),0,'찰칵'),
 'statUp':(lambda:mixt((mar([('E5',0,.8),('B5',.06,1)],.10),0,1),(up([('B4',.06,1)],.4,.15),0,.2)),.06,'마림바 두 음 위로'),
 'statDown':(lambda:mixt((mar([('E5',0,.9),('B4',.07,.9)],.09),0,1)),.05,'마림바 두 음 아래로'),
 'rankUp':(lambda:mixt((up([('F#4',0,.7),('B4',.06,.75),('D5',.12,.8),('F#5',.20,1),('A5',.20,.5),('D4',.20,.7)],.62,.8),0,1),(mar([('F#4',0,.6),('B4',.06,.7),('D5',.12,.8),('F#5',.20,1)],.25),0,.8)),.16,'계단을 올라 화음'),
 'levelUp':(lambda:mixt((up([('D4',0,.7),('A4',.08,.8),('D5',.20,.9),('F#5',.20,1),('A5',.20,.6)],.62,.9),0,1),(mar([('A4',.08,.7),('D5',.20,.8),('F#5',.20,1)],.25),0,.6)),.17,'두 음 뒤 활짝'),
 'relUp':(lambda:mixt((up([('D5',0,.8),('F#5',.14,1),('A4',.14,.6)],.48,.6),0,.8),(mar([('D5',0,.7),('F#5',.14,1),('B5',.14,.45)],.2),0,.8)),.15,'따뜻한 두 음'),
 'relDown':(lambda:mixt((up([('F5',0,.8),('C5',.17,.8)],.42,.45),0,.8),(mar([('F5',0,.8),('C5',.17,.8)],.14),0,.7)),.13,'한 걸음 물러난 두 음'),
 'reward':(lambda:mixt((hit('Tamb1-Hit_v1_rr1',-3,.12,4000,700),0,.22),(mar([('D5',0,.7),('A5',.07,.9),('B5',.14,1)],.18),0,1),(up([('D4',.14,.7),('F#4',.14,.7),('B4',.14,.8),('F#5',.14,.8)],.55,.5),0,.7)),.12,'짤랑 하고 화음'),
 'unlock':(lambda:mixt((hit('LogDrumHi_MedM_v1_rr1',18,.07,2600,350),0,.6),(paper(.24,900,3600,1,.7),.04,.4),(up([('E4',.22,.7),('B4',.24,.8),('E5',.26,.9),('F#5',.28,1)],.58,.7),0,1),(mar([('E5',.26,.8),('F#5',.28,.9)],.2),0,.5)),.15,'자물쇠가 풀리고 문이 열림'),
 'trophy':(lambda:mixt((up([('D3',.24,.8),('A3',.24,.7),('B4',0,.7),('D5',.08,.8),('F#5',.16,.85),('A5',.24,.8),('D5',.24,.8),('F#5',.42,.9),('B5',.60,1),('F#4',.60,.7),('D4',.60,.7)],.74,1.1),0,1),(mar([('B4',0,.7),('D5',.08,.7),('F#5',.16,.8),('A5',.24,.9),('F#5',.42,.8),('B5',.60,1),('D6',.60,.6)],.3),0,.8),(hit('Tamb1-Shake_v1_rr1',-2,.45,4200,900,.03,.3),.60,.12)),.20,'타이틀 화음으로 크게'),
 'dayStart':(lambda:mixt((up([('D5',0,.7),('F#5',.12,.8),('A5',.24,.8),('B5',.36,1),('D4',.36,.6)],.50,.6),0,1),(mar([('D5',0,.6),('F#5',.12,.7),('A5',.24,.8),('B5',.36,.9)],.2),0,.6)),.13,'커튼 걷듯 네 음'),
 'dayEnd':(lambda:mixt((up([('F#5',0,.8),('E5',.24,.75),('B4',.50,.9),('G3',.50,.5),('D4',.50,.6)],.48,.9),0,1),(mar([('F#5',0,.8),('E5',.24,.8),('B5',.50,.5)],.2),0,.55)),.18,'타이틀 선율이 잦아듦'),
 'weekStart':(lambda:mixt((up([('G4',0,.7),('D5',.10,.8),('B4',.10,.6),('G5',.22,1),('B4',.22,.6)],.56,.6),0,1),(mar([('D5',.10,.7),('G5',.22,1)],.2),0,.7)),.13,'달력을 넘기고 새 화음'),
 'buzz':(lambda:_buzz(),0,'책상 위 휴대폰 진동'),
 'ring':(lambda:mixt(*[(mar([('B4',0,.8),('F#5',.09,1),('D5',.18,.8),('F#5',.27,1)],.10),k*.52,1) for k in(0,1)]),.08,'마림바 벨소리'),
 'warn':(lambda:mixt((up([('F5',0,.9),('B4',0,.6),('F5',.17,1),('B4',.17,.7)],.52,.30),0,.8),(mar([('F5',0,.9),('F5',.17,1)],.12),0,1),(hit('Tumba-Tap1_v1_rr1',10,.06,1800,300),.17,.3)),.09,'어둡게 두 번'),
 'heartbeat':(lambda:mixt(*[(hit('BDrumNewhit_v3_rr1',7,.20,1200,70,.006,.14),t,g) for t,g in((0,.8),(.21,.6))],*[(hit('Tumba-Tap1_v1_rr1',6,.11,1700,260),t,g) for t,g in((0,1),(.21,.75))]),.04,'가슴이 쿵쿵'),
}
def _buzz():
    t=np.arange(int(.52*SR))/SR;o=np.zeros((len(t),2));x=np.tanh(5*np.sin(2*np.pi*172*t+.35*np.sin(2*np.pi*11*t))+1.2);x=sosfilt(butter(3,[900,2400],'band',fs=SR,output='sos'),x)
    e=sum(np.clip((t-a)/.02,0,1)*np.clip((a+.18-t)/.03,0,1) for a in(0,.28));o[:]=(x*e)[:,None];return o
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
def sprite():
    """모두 한 파일로(모노). 앞뒤에 빈틈을 둬 형식마다 다른 앞머리 밀림에도 안 잘림. 자리표는 game/data/sfx.json"""
    import hashlib
    o=[np.zeros(int(.1*SR))];n=len(o[0]);J={}
    for a in X:y=sf.read(f'{S}/sfx/new/{a}.wav')[0].mean(1);J[a]=[round(n/SR+.012,4),round(len(y)/SR+.018,4)];o+=[y,np.zeros(int(.14*SR))];n+=len(y)+int(.14*SR)
    y=np.concatenate(o);w=S+'/sfx/s-sfx.wav';sf.write(w,y,SR,subtype='PCM_24');d=HERE+'/../../game/public/audio/sfx';os.makedirs(d,exist_ok=True)
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libopus','-b:a','72k',d+'/s-sfx.ogg'],check=True);subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libmp3lame','-b:a','96k',d+'/s-sfx.mp3'],check=True)
    json.dump({'_about':'효과음 묶음(audio/sfx/s-sfx)의 자리: 이름 -> [시작 초, 길이 초]. 07-ideation/bgm-renewal/sfx.py sprite가 만듦. 직접 고치지 않음','v':hashlib.sha1(open(d+'/s-sfx.mp3','rb').read()).hexdigest()[:8],'at':J},open(HERE+'/../../game/data/sfx.json','w'),ensure_ascii=False,indent=1);print('묶음',round(n/SR,1),'초',len(J),'개',[os.path.getsize(d+'/s-sfx.'+e)//1024 for e in('ogg','mp3')],'KB')
if __name__=='__main__':
    os.makedirs(S+'/sfx/new',exist_ok=True)
    if sys.argv[1:]==['sprite']:sprite();sys.exit()
    for a in sys.argv[1:] or X:
        y=wave(a);y=np.repeat(y.mean(1)[:,None],2,1);y*=10**((LV[a]-mom(y))/20)
        e=np.where(np.abs(y).max(1)>10**(-62/20))[0][-1]+400;y=y[:e];y[-400:]*=np.linspace(1,0,400)[:,None];m=margin(y)
        sf.write(f'{S}/sfx/new/{a}.wav',y,SR,subtype='PCM_24');subprocess.run(['ffmpeg','-v','error','-y','-i',f'{S}/sfx/new/{a}.wav','-c:a','libmp3lame','-b:a','128k',f'{S}/sfx/new/{a}.mp3'],check=True)
        print('%-10s'%a,'%.1f'%mom(y),'%.2f초'%(len(y)/SR),'여유 HOME %+3.0f 무대 %+3.0f'%(m['home'],m['stage']),'!!' if m['home']<10 or m['stage']<3 else '  ',stat(y),flush=True)
