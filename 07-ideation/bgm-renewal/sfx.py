# 효과음: BGM_WORK=작업폴더 python3 sfx.py [이름…]. 재료는 tracks2.py와 같음(업라이트 · VSCO 2 CE 타악 · 마림바, 모두 CC0)
# 원칙: 높은 종소리 없음(5kHz 위 깎음), 첫소리는 둥글게, 조작음은 0.2초 안, 음이 있는 소리는 「이름」의 음(B D E F#)과 A만
# 크기: 작업폴더/sfx/old/이름.f32(게임의 renderSfx로 뽑은 옛 소리)와 들리는 크기를 같게. 결과 작업폴더/sfx/new/이름.wav · mp3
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
 'choice':(lambda:mixt((mar([('A4',0,.8),('D5',.075,1)],.10),0,1),(up([('A4',0,.8),('D5',.075,1)],.45,.10),0,.55)),.06,'업라이트와 마림바 두 음'),
 'open':(lambda:mixt((paper(.15,1100,3600,1,.7),0,.9),(hit('LogDrumHi_MedM_v1_rr2',19,.08,2600,350),.11,.7)),.03,'종이를 펼침'),
 'close':(lambda:mixt((paper(.12,3200,1200,3,.3),0,.85),(hit('LogDrumLo_MedM_v1_rr1',17,.09,2200,280),.07,.85)),.03,'덮고 톡'),
 'back':(lambda:mixt((hit('LogDrumHi_MedM_v1_rr1',16,.08,2400,300),0,.75),(hit('LogDrumLo_MedM_v1_rr2',17,.10,2200,280),.07,1)),0,'나무 두 번, 아래로'),
 'page':(lambda:mixt((paper(.24,1100,3600,4,.55,.7),0,1),(hit('Quinto-Tap1_v1_rr1',5,.06,2000,300),.20,.3)),.04,'종이 한 장 넘김'),
 'stamp':(lambda:mixt((hit('BDrumNewhit_v3_rr1',7,.16,900,70,.003,.12),0,.75),(hit('Tumba-Tap1_v1_rr1',2,.12,2200,140),0,.9),(paper(.10,1800,900,2,.2),.05,.18)),.05,'책상이 울리는 도장'),
 'receive':(lambda:mixt((up([('A4',0,.85),('D5',.11,1)],.45,.4),0,1),(mar([('D5',.11,1)],.15),0,.25)),.10,'업라이트 두 음'),
 'notify':(lambda:mixt((up([('F#4',0,1),('F#4',.13,.9),('B4',.13,.8)],.52,.5),0,1),(hit('LogDrumHi_MedM_v1_rr1',14,.10,2200,300),0,.35),(hit('LogDrumHi_MedM_v1_rr2',14,.10,2200,300),.13,.3)),.10,'똑똑, 문 두드리듯'),
 'success':(lambda:mixt((up([('B4',0,.75),('D5',.07,.8),('E5',.14,.85),('F#5',.21,1),('D4',.21,.8),('A4',.21,.7)],.52,.8),0,1),(mar([('B4',0,.7),('D5',.07,.8),('E5',.14,.9),('F#5',.21,1)],.2),0,.4)),.13,'타이틀 선율을 거꾸로 오름'),
 'coin':(lambda:mixt((hit('Tamb1-Hit_v1_rr1',-3,.13,4200,700),0,.40),(hit('Tamb1-Hit_v1_rr2',0,.16,4200,700),.085,.45),(mar([('D5',0,.8),('A5',.085,1)],.14),0,.8)),.04,'동전 짤랑, 마림바로 둥글게'),
}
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
        o=np.fromfile(f'{S}/sfx/old/{a}.f32','float32').reshape(-1,2).astype('float64');y=wave(a);y*=10**((mom(o)-mom(y))/20)
        e=np.where(np.abs(y).max(1)>10**(-62/20))[0][-1]+400;y=y[:e];y[-400:]*=np.linspace(1,0,400)[:,None]
        for w,q in(('new',y),('old',o)):
            sf.write(f'{S}/sfx/{w}/{a}.wav',q,SR,subtype='PCM_24');subprocess.run(['ffmpeg','-v','error','-y','-i',f'{S}/sfx/{w}/{a}.wav','-c:a','libmp3lame','-b:a','128k',f'{S}/sfx/{w}/{a}.mp3'],check=True);print('%-8s'%a,w,'%.1f'%mom(q),'길이 %.2f'%(len(q)/SR),stat(q),flush=True)
