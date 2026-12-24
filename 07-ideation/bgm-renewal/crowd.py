# 관객 소리: BGM_WORK=작업폴더 python3 crowd.py [이름…] -> 작업폴더/crowd/c-이름.wav · ogg(80k) · mp3(112k)
# 재료: USC 영화학교 · Sunset Editorial의 「Red Library」 실제 군중 녹음(archive.org, 전부 CC0). 모노라서 서로 다른 구간을 좌우 여러 자리에 겹쳐 객석 크기를 만든다. 합성음 없음
import numpy as np,soundfile as sf,sys,os,subprocess
from scipy.signal import resample_poly,butter,sosfilt,fftconvolve
from tracks import loud
S=os.environ['BGM_WORK'];C=S+'/ref/crowd/';SR=44100;_l={}
def L(n):
    if n not in _l:
        y,r=sf.read(C+n+'.wav',always_2d=True);y=y.mean(1);y=resample_poly(y,SR,r) if r!=SR else y;_l[n]=sosfilt(butter(2,110,'high',fs=SR,output='sos'),y)
    return _l[n]
def seg(n,at,ln,semi=0,pan=0,far=0,dly=0):
    """녹음 한 토막. semi=빠르기로 음높이 조금 바꿈(같은 사람이 두 번 들리지 않게) · far=멀리(고음을 깎음)"""
    q=2**(semi/12);x=L(n)[int(at*SR):int((at+ln*q)*SR)+2];t=np.arange(min(int(ln*SR),int((len(x)-1)/q)))*q;y=np.interp(t,np.arange(len(x)),x)
    if far:y=sosfilt(butter(1,far,'low',fs=SR,output='sos'),y)
    y/=np.sqrt((y**2).mean())+1e-9;f=int(.05*SR);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f);y=np.concatenate([np.zeros(int(dly*SR)),y])
    return y[:,None]*np.array([np.cos((pan+1)*np.pi/4),np.sin((pan+1)*np.pi/4)])
def mix(ln,*P):
    o=np.zeros((int(ln*SR),2))
    for y,g in P:n=min(len(y),len(o));o[:n]+=y[:n]*g
    return o
def env(y,pts):
    t=np.arange(len(y))/SR;return y*(10**(np.interp(t,[a for a,_ in pts],[d for _,d in pts])/20))[:,None]
def room(y,T,wet,pre=.02,seed=5):
    n=int(T*SR);r=np.random.default_rng(seed);t=np.arange(n)/SR;h=r.normal(size=(n,2))*np.exp(-6.9*t/T)[:,None];h=sosfilt(butter(1,[200,4200],'band',fs=SR,output='sos'),h,axis=0);h/=np.sqrt((h**2).sum(0));k=int(pre*SR)
    z=np.stack([fftconvolve(y[:,c],h[:,c])[:len(y)] for c in(0,1)],1);z=np.vstack([np.zeros((k,2)),z])[:len(y)];return y+wet*z
def claps(ln,bpm,n,seed=1,start=0):
    """앙코르 박수: 녹음에서 한 사람 박수를 하나씩 떼어, 사람마다 조금씩 어긋나게 박자에 놓음"""
    x=L('R02-14');e=np.convolve(x**2,np.ones(200)/200,'same');th=e.max()*.10;on=[];i=int(.3*SR)
    while i<len(x)-9000:
        if e[i]>th and e[i]>e[i-300]*3:on.append(i-150);i+=6500
        else:i+=60
    r=np.random.default_rng(seed);o=np.zeros((int(ln*SR)+9000,2));B=60/bpm;P=[(r.uniform(-1,1),r.normal(0,.022),r.uniform(-3,3),r.uniform(.35,1),r.choice(on,6)) for _ in range(n)];assert len(on)>=6,len(on)
    for b in range(int((ln-start)/B)):
        for pn,late,sm,g,hit in P:
            if r.random()<.07:continue
            k=2**(sm/12);s=int(hit[b%6]);w=x[s:s+int(5200*k)];t=np.arange(int(5200))*k;w=np.interp(t,np.arange(len(w)),w)*np.exp(-np.arange(5200)/1500);w/=np.abs(w).max()+1e-9
            a=int((start+b*B+late+abs(r.normal(0,.012))+.05)*SR);o[a:a+5200]+=w[:,None]*g*np.array([np.cos((pn+1)*np.pi/4),np.sin((pn+1)*np.pi/4)])
    return o[:int(ln*SR)]/np.sqrt((o**2).mean())
def wide(n,at,ln,k,sp=.9,far=0,semi=1.2,step=4.3,seed=2):
    """한 녹음의 서로 다른 구간 k개를 좌우로 펼침"""
    r=np.random.default_rng(seed);T=len(L(n))/SR-ln*1.12-.1;return sum(seg(n,(at+i*step)%max(T,.1),ln,r.uniform(-semi,semi),(-1+2*i/max(k-1,1))*sp if k>1 else 0,far) for i in range(k))/k**.5
# 이름=(초, 만드는 법, 크기 LUFS, 설명). 크기는 배경음 -17.2와 같은 자에서 게임이 틀 때의 세기로 다시 맞춤
Q={
 'small':(3.8,lambda:room(mix(3.8,(wide('R02-09',1,3.8,2,.6),.8),(wide('R08-26',.5,3.8,2,.9),.8),(wide('R02-10',.6,3.8,1),.6)),.7,.35),[(0,-9),(.35,0),(1.6,-2),(3.0,-13),(3.8,-60)],'작은 공연장: 가까운 박수와 환호'),
 'mid':(4.6,lambda:room(mix(4.6,(wide('R07-29',.2,4.6,3),.9),(wide('R08-54',3,4.6,3,1),.8),(wide('R21-35',4.2,4.6,2,.7,5200),.42)),1.3,.55),[(0,-10),(.5,0),(2.2,-1.5),(3.6,-12),(4.6,-60)],'중간 공연장: 함성이 한 덩어리로'),
 'big':(6.2,lambda:room(mix(6.2,(wide('R08-38',20,6.2,5,1,0,2,13),1),(wide('R08-54',1,6.2,4,1,3800,2,5),.8),(wide('R21-35',4.2,6.2,3,.9,4200),.5),(wide('R05-16',8,6.2,3,1,1800),.45)),2.6,.9,.04),[(0,-14),(.9,-1),(1.6,0),(3.6,-2),(5.0,-13),(6.2,-60)],'큰 공연장: 멀리서 밀려오는 함성'),
 'win':(6.4,lambda:room(mix(6.4,(wide('R08-28',.2,2.6,3,.8,6000),1.),(wide('R07-42',0,6.4,3),.9),(wide('R07-29',.2,6.4,3,1),.8),(wide('R21-35',9.6,6.4,2,.9),.55),(wide('R07-07',.2,3.4,2,.5),.6)),1.6,.6),[(0,-3),(.18,0),(1.8,-1),(3.6,-4),(5.2,-14),(6.4,-60)],'1위 발표: 이름이 불리는 순간 터지는 비명과 환호'),
 'call':(12.0,lambda:room(mix(12,(claps(12,116,90),1.),(wide('R05-16',5,12,3,1,2400),.30),(wide('R08-38',50,12,3,1,3000,2,17),.22)),1.5,.55),[(0,-16),(2.2,-3),(4,0),(9.6,0),(12,-60)],'앙코르: 박자를 맞춘 박수'),
 'warm':(6.0,lambda:room(mix(6,(wide('R02-05',.8,6,3),.9),(wide('R02-08',8,6,3,1,0,1.5,9),.7)),1.1,.4),[(0,-12),(.6,0),(2.6,-1),(4.4,-10),(6.0,-60)],'인사: 고른 박수'),
 'few':(3.4,lambda:room(mix(3.4,(seg('R02-14',.8,3.4,0,-.3),.7),(seg('R02-14',6.5,3.4,-1.5,.5),.55),(seg('R02-10',.6,1.6,0,.2),.25)),1.4,.5),[(0,-6),(.2,0),(2.0,-3),(3.4,-60)],'빈자리가 많은 객석: 드문 박수'),
}
def make(k):
    ln,f,pts,_=Q[k];y=env(f(),pts);y=sosfilt(butter(2,130,'high',fs=SR,output='sos'),y,axis=0);y=y+.35*sosfilt(butter(1,3000,'high',fs=SR,output='sos'),y,axis=0)
    y*=.3/np.abs(y).max();o=S+'/crowd';os.makedirs(o,exist_ok=True);w=f'{o}/c-{k}.wav'
    for _ in range(4):
        sf.write(w,y,SR,subtype='PCM_24');y=y*10**((-16-loud(w)[0])/20);y=np.where(np.abs(y)>.6,np.sign(y)*(.6+.32*np.tanh((np.abs(y)-.6)/.32)),y)
    y[:88]*=np.linspace(0,1,88)[:,None];y[-88:]*=np.linspace(1,0,88)[:,None];sf.write(w,y,SR,subtype='PCM_24')
    for e,c in(('ogg',['libopus','-b:a','80k']),('mp3',['libmp3lame','-b:a','112k'])):subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a',*c,f'{o}/c-{k}.{e}'],check=True)
    m=y.mean(1);s=(y[:,0]-y[:,1])/2;F=np.abs(np.fft.rfft(m))**2;fr=np.fft.rfftfreq(len(m),1/SR);hz=(F*fr).sum()/F.sum();e=[round(20*np.log10(np.sqrt((m[i:i+SR//2]**2).mean())+1e-6)) for i in range(0,len(m)-SR//2,SR//2)]
    print('%-6s'%k,ln,'초 LUFS',loud(w),'합쳐서 %.1fdB'%(20*np.log10(np.sqrt((m**2).mean()/(y**2).mean()))),'폭 %.2f'%np.sqrt((s**2).mean()/(m**2).mean()),'중심 %dHz'%hz,e,flush=True)
if __name__=='__main__':
    for a in sys.argv[1:] or Q:make(a)
