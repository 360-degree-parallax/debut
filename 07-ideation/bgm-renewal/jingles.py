# 징글 14개: BGM_WORK=작업폴더 python3 jingles.py [이름…]. 악기 · 재생은 tracks2.py와 같음. 결과 작업폴더/game/jingle/j-이름.ogg(64k) · mp3(96k), -16 LUFS
# 길이는 예전 징글보다 길지 않게(첫 무대 연출 FirstShow가 징글 시각을 초로 맞춰 둠). 선율은 「이름」 F#–E–D–B에서 나옴
from tracks2 import *
from tracks2 import _c
GP=D+'/sal/SalamanderGrandPianoV3_44.1khz16bit/SalamanderGrandPianoV3Retuned.sfz'
def seq(s,x=0):
    o=[];t=s.split()
    for n,d in zip(t[::2],t[1::2]):
        if n!='R':o+=[(x,float(d),p(k)) for k in n.split('+')]
        x+=float(d)
    return o
# 이름=(초, BPM, {악기:(악보, 세기, 믹스)}, 드럼[(악기,박,세기)]). 악기 gp 그랜드 up 업라이트 · st 현(지속) · pz 피치카토 · mar · gt · cl · eb · eg
J={
 'debut-fanfare':(4.8,124,dict(gp=("F#5+A4 .75 E5+G4 .75 D5+F#4 .5 B4+D4 .5 D5+G4 .5 E5+A4 1 F#5+A4+D5 4",.86,1),gp2=("G2+G3 1.5 B2+B3 1 A2+A3 1.5 D2+D3 4",.74,1),st=("B3+D4 2.5 C#4+E4 1.5 D4+F#4+A4+D5 4",1,.55),eb=("G1 1.5 B1 1 A1 1.5 D2 4",1,.5)),[('K',0,9),('K',.75,8),('K',1.5,8),('S',2.5,7),('S',3,6),('S',3.25,7),('S',3.5,8),('S',3.75,9),('K',4,9),('Z',4,9)]),
 'first-place':(5.3,124,dict(gp=("A4+F#5 .5 A4+F#5 .5 G4+E5 .5 F#4+D5 .5 B4+G5 1 C#5+A5 1 D5+F#5+A5+D6 5",.90,1),gp2=("D2+D3 2 G2+G3 1 A2+A3 1 D2+A2+D3 5",.78,1),st=("F#4+A4 2 G4+B4 1 A4+C#5 1 D4+F#4+A4+D5 5",1,.6),eb=("D2 2 G1 1 A1 1 D2 5",1,.5)),[('K',0,9),('C',1,7),('K',2,8),('S',2,7),('S',3,6),('S',3.25,7),('S',3.5,8),('S',3.75,9),('K',4,9),('Z',4,9),('C',5,5),('C',6,4)]),
 'eval-reveal':(4.9,96,dict(gp=("F#5 .5 E5 .5 D5 .5 B4 .5 C#5 1 D5+A4+F#4 4",.76,1),gp2=("G2 1 D3 1 A2+E3+G3 1 D2+A2+D3 4",.60,1),st=("B3+D4 2 C#4+E4 1 D4+F#4+A4 4",.9,.45)),[]),
 'comeback':(4.4,124,dict(gp=("F#5+D5 .5 F#5+D5 .5 R .5 E5+C#5 .5 D5+B4 .5 E5+C#5 .5 A5+F#5+D5 4",.84,1),gp2=("B2+B3 1.5 A2+A3 1.5 G2+G3+D3 4",.74,1),st=("D4+F#4 1.5 C#4+E4 1.5 B3+D4+F#4 4",.9,.5),eb=("B1 1.5 A1 1.5 G1 4",1,.55),eg=("R 3 G3+D4+B4 4",.8,.25)),[('K',0,9),('S',1,7),('K',1.5,8),('S',2,6),('S',2.25,7),('S',2.5,8),('S',2.75,9),('K',3,9),('Z',3,8)]),
 'chapter':(4.9,84,dict(gp=("D5 .5 E5 .5 F#5 1 A5 1 F#5 3",.66,1),gp2=("G2 .5 D3 .5 A2 .5 E3 .5 D2 .5 A2 .5 F#3+D4 3",.52,1),st=("B3+D4 1 C#4+E4 1 D4+F#4 4",.8,.38)),[]),
 'memory':(5.5,72,dict(gp=("F#5 1.5 E5 .5 D5 1 B4 3",.50,1),gp2=("G2 .5 D3 .5 A3 .5 B3 .5 E2 .5 B2 .5 G3 .5 D4 3",.42,1),st=("B3 2 B3+G4 4",.6,.28)),[]),
 'contract':(4.2,92,dict(up=("G4 .5 B4 .5 D5 1 F#5 .5 G5 3",.62,1),up2=("C3 .5 G3 .5 D3 .5 A3+C4 .5 G2 .5 D3 .5 B3 3",.52,1),gt=("R 2.5 G3 .06 B3 .06 D4 .06 G4 3",.9,.45),pz=("C4 1 D4 1.5 G3 1",.8,.35)),[]),
 'day-start':(4.0,104,dict(up=("D5 .5 G5 .5 F#5 .5 D5 .5 B5 1 G5 3",.58,1),up2=("C3 .5 G3 .5 E4 1 G2 .5 D3 .5 B3+D4 3",.48,1),pz=("R 2 G3 1 D4 1",.7,.3)),[]),
 'week-start':(4.4,104,dict(up=("G4 .5 B4 .5 D5 .5 E5 .5 D5 .5 G5 .5 B5 3",.64,1),up2=("C3 1 G3+E4 .5 D3 .5 A3+C4 1 G2+D3+B3 3",.54,1),gt=("R 1 E3 .05 G3 .05 C4 .9 R 1 G3 .05 B3 .05 D4 2",.9,.40),pz=("C3 1 R .5 D3 1 R .5 G3 1",.9,.4)),[('X',.5,5),('X',1.5,5),('X',2.5,6)]),
 'day-end':(6.1,60,dict(up=("F#5 1 E5 .5 D5 .5 B4 1 D5 3",.48,1),up2=("G2 .5 D3 .5 A3 .5 B3 .5 A2 .5 E3 .5 D3 .5 A3 .5 F#3 2",.40,1)),[]),
 'small-win':(2.9,120,dict(up=("A4 .25 D5 .25 F#5 .5 E5 .5 A5 2",.60,1),up2=("D3+A3 1 A2+G3 .5 D3+F#3 2",.48,1),mar=("D4 .25 F#4 .25 A4 .5 G4 .5 D5 1",.9,.45)),[]),
 'soft-fail':(3.7,76,dict(up=("D5 .5 C#5 .5 A4 .75 B4 2.5",.46,1),up2=("G2 .5 D3 .5 F#3 .75 E3+G3 2.5",.40,1)),[]),
 'suspense':(4.6,66,dict(gp=("R .5 D3+F3 .5 R .5 D3+F3 .5 R .5 C#3+G3 3",.55,1),gp2=("D2 1 D2 1 Bb1 3",.66,1),st=("D3+F3 2 E3+Bb3 3",1,.6)),[]),
 'news':(3.2,116,dict(up=("E5 .25 G5 .25 E5 .5 A5 2",.54,1),up2=("C3+G3 1 D3+A3+C4 2",.44,1),mar=("C4 .25 E4 .25 C4 .5 D4 .5 A4 1",.9,.55)),[]),
}
def jingle(name):
    sec,bpm,P,dr=J[name];b=60/bpm;tot=sec;r=np.random.default_rng(4);ped=(dr==[])
    def nt(s,lv,f=1.02):
        z=seq(s);return [(x*b+(i%3)*.004+r.random()*.004,min((x+d*f)*b,tot),n,int(np.clip(lv*112+(n-60)*.25+r.normal(0,2),20,116))) for i,(x,d,n) in enumerate(z)]
    k=[k for k in P if k[:2] in('gp','up')];ns=[(t,e,min(e+.25*b,tot),n,v) for q in k for t,e,n,v in nt(P[q][0],P[q][1])]
    d=air(piano(ns,tot,sfz(GP))) if 'gp' in P else sosfilt(butter(1,4200,'low',fs=SR,output='sos'),upright(ns,tot,sfz(glob.glob(D+'/kw/**/*.sfz',recursive=True)[0])),axis=0)
    y=d.astype('float64');ref=rmsn(d);put=lambda s,g:s*ref/rmsn(s)*g
    if 'st' in P:
        T=np.arange(200*48+1)/48*b;z=[(x,dd,'Cello' if n<56 else 'Viola' if n<65 else 'Violin',nn(n),P['st'][1]) for x,dd,n in seq(P['st'][0])];y+=put(sosfilt(butter(1,5000,'low',fs=SR,output='sos'),strings(z,tot,T),axis=0),P['st'][2])
    for q in('mar','gt','eb','eg','cl'):
        if q in P:y+=put(inst(q,[(t,e,n,1) for t,e,n,v in nt(P[q][0],1)],tot,.3,{'mar':-.3,'gt':-.4,'eg':.4}.get(q,0)),P[q][2])
    if 'pz' in P:y+=put(ens('ViolinEnsPizz' if min(n for _,_,n in seq(P['pz'][0]))>=60 else 'ContrabassPizz',[(t,e,n-(12 if min(m for _,_,m in seq(P['pz'][0]))<60 and n>43 else 0),1,.1) for t,e,n,v in nt(P['pz'][0],1)],tot,.2),P['pz'][2])
    if dr:
        s_=glob.glob(D+'/syn/**/samples',recursive=True)[0]+'/';F=dict(K='Kick04',S='Snare09',C='Clap01',X='Shaker04',Z='Cymbal01-01');G=dict(K=.9,S=.5,C=.3,X=.18,Z=.26);s=np.zeros_like(y)
        for q,x,v in dr:
            w=load(s_+F[q]+'.wav');w=w[onset(w):];add(s,x*b,w/np.abs(w).max()*G[q]*(v/9)**1.3)
        y+=s*ref/rmsn(s)*(.75 if 'gp' in P else .15)
    y=hall(y,.17 if 'gp' in P else .11,1.8 if 'gp' in P else 1.3)[:int(sec*SR)];m=int(min(1.3,sec*.35)*SR);y[-m:]*=(np.cos(np.linspace(0,np.pi/2,m))**2)[:,None]
    y=sosfilt(butter(2,28,'high',fs=SR,output='sos'),y,axis=0);y*=.3/np.abs(y).max();o=f'{S}/game/jingle';os.makedirs(o,exist_ok=True);w=f'{o}/j-{name}.wav';sf.write(w,y,SR,subtype='PCM_24');g=-16-loud(w)[0]
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    for _ in range(3):
        z=y*10**(g/20);q=uniform_filter1d(maximum_filter1d(np.maximum(1,np.abs(z).max(1)/.80),int(.02*SR)),int(.02*SR));z=z/q[:,None];sf.write(w,z,SR,subtype='PCM_24');g+=-16-loud(w)[0]
    subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libopus','-b:a','64k',f'{o}/j-{name}.ogg'],check=True);subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-c:a','libmp3lame','-b:a','96k',f'{o}/j-{name}.mp3'],check=True)
    I,L,pk=loud(w);e=np.sqrt((z.mean(1)**2).reshape(-1) if 0 else z.mean(1)**2);k=np.argmax(e>.02*e.max())/SR
    print(name,sec,'초 LUFS',I,'최고',pk,'누름 %.1fdB'%(20*np.log10(q.max())),'첫소리 %.0fms'%(k*1000),'끝 %.4f'%np.abs(z[-50:]).max(),flush=True)
if __name__=='__main__':
    for a in sys.argv[1:] or J:jingle(a)
