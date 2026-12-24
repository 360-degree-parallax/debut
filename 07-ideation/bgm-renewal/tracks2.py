# 2차 게임 수록곡: BGM_WORK=작업폴더 python3 tracks2.py [practice stage meeting field tense evaluation theme-seungjae theme-taegeon theme-doha theme-junhee]
# tracks.py의 연주 · 마무리를 씀. 추가로 필요한 것(모두 freepats, CC0)
#   dl/eb  FingerBassYR-SFZ+WAV-20190930 · dl/eg  EGuitarFSBS-clean-bridge-small-SFZ+WAV-20260807 · dl/syn  SynthesizerPercussion-SFZ-20220718
#   dl/vsco 의 Marimba · ClarinetSus · GM-StylePerc(CC0)는 실행 중 받음
import itertools
from tracks import *
NM=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];nn=lambda n:NM[n%12]+str(n//12-1)
QL={'':(0,4,7),'m':(0,3,7),'7':(4,7,10),'m7':(3,7,10),'maj7':(4,7,11),'sus4':(0,5,7),'7sus4':(5,7,10),'m7b5':(3,6,10)}
PAT={'arp':'R 5 a b c b a 5','stab':'R _ x _ 5 _ x _','pop':'R _ x x _ x x _','drive':'R _ x _ x x _ x','calm':'R 5 a _ c _ b _','tick':'R _ 5 _ R _ a _','hold':'R _ x _ _ _ _ _'}
def chord(s,prev):
    s,_,bass=s.partition('/');m=re.match(r'([A-G][#b]?)(.*)$',s);r=p(m[1]+'0')%12;pc=[(r+i)%12 for i in QL[m[2]]]
    best=min((c for q in itertools.permutations(pc) for c in itertools.product(*[[n for n in range(52,69) if n%12==k] for k in q]) if c[0]<c[1]<c[2] and c[2]-c[0]<=12 and min(c[1]-c[0],c[2]-c[1])>1),key=lambda c:sum(abs(a-b) for a,b in zip(c,prev))+.15*abs(sum(c)/3-59))
    b=p((bass or m[1])+'2');b=b-12 if b>46 else b
    f=next((n for n in range(b+5,b+12) if n%12 in pc and n%12!=b%12),b+12);return b,f,best
def comp(chs,pat):
    """화음 이름 -> 한 마디 8칸 반주. 화음 사이 움직임이 가장 작은 자리로 놓음"""
    out=[];prev=(55,59,64)
    for bar in chs.split():
        L=bar.split(',');g=[]
        for k,c in enumerate(L):
            b,f,v=chord(c,prev);prev=v;P=PAT[pat].split();P=P if len(L)==1 else (P[:4] if k==0 or P[4]!='_' else P[:4])
            for x in P:g.append({'R':nn(b),'5':nn(f),'a':nn(v[0]),'b':nn(v[1]),'c':nn(v[2]),'x':'+'.join(map(nn,v)),'_':'_'}[x])
        out.append(' '.join(g))
    return out
def S_(nm,mel,chs,pat,lv):
    c=comp(chs,pat);m=bar4(mel) if mel else ['R 4']*len(c);return (nm,m,c,lv)
_v="F#4 .5 A4 .5 B4 1 R .5 B4 .5 A4 1|B4 .5 D5 .5 B4 1 G4 2|F#4 .5 A4 .5 D5 1 R .5 D5 .5 C#5 1|E5 1.5 C#5 .5 A4 2|F#4 .5 A4 .5 B4 1 R .5 D5 .5 C#5 .5 B4 .5|D5 1 B4 .5 A4 .5 B4 2|G4 .5 B4 .5 D5 1 E5 1 D5 1|C#5 2 R 1 A4 1"
_p="B4 1 D5 1 E5 2|C#5 1 E5 1 F#5 2|D5 1 F#5 1 G5 1 F#5 1|E5 2 R 2";_a='|'.join(A1);_a2='|'.join(A2);_b='|'.join(B)
CH="G A F#m7 Bm Em7 A7sus4,A7 D D/F#"
PRACTICE=dict(bpm=112,rub=.08,sw=0,ped=1,drum=dict(A='light',P='build',C='beat',O='hat',I='hat'),bass='APCO',syn=1,lv=dict(eb=.55,dr=.42),secs=[S_('I','',"Bm7 Gmaj7 D A",'pop',.46),S_('A',_v,"Bm7 G D A Bm7 G Em7 A",'pop',.56),S_('P',_p,"Em7 F#m7 G A",'stab',.62),S_('C',_a,CH,'drive',.70),
 S_('A',_v,"Bm7 G D A Bm7 G Em7 A",'pop',.58),S_('P',_p,"Em7 F#m7 G A",'stab',.64),S_('C',_a,CH,'drive',.72),S_('O','',"Bm7 Gmaj7 D A",'pop',.48)])
_r="D5 .5 D5 .5 R .5 D5 .5 E5 1 F#5 1|E5 .5 E5 .5 R .5 E5 .5 C#5 1 A4 1|F#5 .5 F#5 .5 R .5 F#5 .5 E5 1 D5 1|E5 2 R 2"
STAGE=dict(bpm=124,rub=.05,sw=0,ped=1,tr=2,grand=1,syn=1,bass='IVPCDBO',drum=dict(I='beat',V='light',P='build',C='four',D='four',B='half',O='four'),egc='CDO',st=dict(P=.6,C=.8,D=1,B=1,O=.8),lv=dict(eb=.6,dr=.52,eg=.24,st=.40),secs=[
 S_('I',_r,"G A Bm A",'drive',.66),S_('V',"B4 .5 B4 .5 C#5 .5 D5 1 C#5 .5 B4 1|D5 1 B4 .5 A4 .5 G4 1 R 1|A4 .5 A4 .5 B4 .5 D5 1 B4 .5 A4 1|C#5 1 A4 .5 B4 .5 C#5 1 R 1|B4 .5 B4 .5 C#5 .5 D5 1 E5 .5 F#5 1|G5 1 F#5 .5 D5 .5 B4 1 R 1|E5 .5 E5 .5 D5 .5 B4 1 D5 .5 G5 1|E5 1 C#5 1 A4 1 R 1","Bm G D A Bm G Em7 A",'pop',.60),
 S_('P',_p,"Em7 F#m7 G A",'stab',.66),S_('C',_a,CH,'drive',.76),S_('D',_a2,CH[:-4]+"D",'drive',.80),S_('B',_b,"Bm A/C# D G Em7 F#/A# Bm Em7b5,A7",'arp',.66),S_('C',_a,CH,'drive',.78),S_('D',_a2,CH[:-4]+"D",'drive',.82),S_('O',_r,"G A Bm A",'drive',.70)])
_mt="G4 .5 C5 .5 E5 1 R .5 D5 .5 C5 1|E5 1 C5 .5 B4 .5 A4 1 R 1|F4 .5 A4 .5 D5 1 R .5 C5 .5 A4 1|B4 1 D5 1 G4 1 R 1|G4 .5 B4 .5 E5 1 R .5 D5 .5 B4 1|C5 1 A4 .5 B4 .5 C5 1 E5 1|F5 1 E5 .5 C5 .5 A4 1 C5 1|D5 2 B4 1 R 1"
_mc="C Am7 Dm7 G7 Em7 Am7 F G7"
MEETING=dict(bpm=100,rub=.12,sw=.08,ped=0,bass='IABO',drum=dict(A='brush',B='brush',O='shk',I='shk'),mar='AO',lv=dict(eb=.45,dr=.16,mar=.30),secs=[S_('I','',"C Am7 Dm7 G7",'stab',.46),S_('A',_mt,_mc,'stab',.56),S_('A',_mt,_mc,'stab',.60),
 S_('B',"A4 1 C5 1 F5 1.5 E5 .5|D5 1.5 B4 .5 G4 2|G4 1 B4 1 E5 1.5 D5 .5|C5 3 R 1|F5 1 E5 .5 D5 .5 A4 1 D5 1|D5 .5 F5 .5 E5 .5 D5 .5 B4 1 G4 1|E5 1.5 D5 .5 C5 2|R 2 D5 1 B4 1","F G Em7 Am7 Dm7 G7 C G7",'stab',.67),S_('A',_mt,_mc,'stab',.58),S_('O','',"C Am7 Dm7 G7",'stab',.46)])
_fm="C#5 .5 E5 .5 A5 1.5 G#5 .5 E5 1|B4 1.5 C#5 .5 E5 2|A4 .5 C#5 .5 E5 1.5 C#5 .5 A4 1|F#5 1.5 E5 .5 D5 2|C#5 .5 E5 .5 A5 1.5 B5 .5 A5 1|G#5 1.5 E5 .5 C#5 2|D5 1 F#5 1 A5 1 F#5 1|E5 3 R 1"
_fc="A E/G# F#m7 D A C#m7 Bm7 E"
FIELD=dict(bpm=104,rub=.12,sw=0,ped=1,bass='IABO',drum=dict(I='shk',A='walk',B='walk',O='shk'),gt='IABO',lv=dict(eb=.48,dr=.20,gt=.42),secs=[S_('I','',"A E/G# F#m7 D",'calm',.46),S_('A',_fm,_fc,'arp',.56),S_('A',_fm,_fc,'arp',.62),
 S_('B',"F#5 1 D5 .5 F#5 .5 A5 2|G#5 1 E5 .5 G#5 .5 B5 2|G#5 1 E5 1 C#5 2|A4 1 C#5 1 E5 2|D5 .5 F#5 .5 A5 1 F#5 1 D5 1|E5 1 F#5 .5 G#5 .5 B5 2|A5 3 R 1|R 2 E5 1 D5 1","D E C#m7 F#m7 Bm7 E A E",'arp',.70),S_('A',_fm,_fc,'arp',.58),S_('O','',"A E/G# F#m7 D",'calm',.46)])
TENSE=dict(bpm=66,rub=.5,sw=0,ped=1,grand=1,st=dict(A=.55,B=1,O=.4),lv=dict(st=.62),wet=(.2,2.3),secs=[S_('I','',"Cm Cm Fm Cm",'tick',.50),S_('A','',"Cm Cm Ab Ab Fm Fm G7sus4 G7",'tick',.58),S_('B','',"Fm Cm C#maj7 G7 Ab Fm Dm7b5 G7",'calm',.76),S_('A','',"Cm Cm Ab Ab Fm Fm G7sus4 G7",'tick',.60),S_('O','',"Cm Fm Cm G7sus4",'hold',.48)])
_em="F#5 1.5 E5 .5 D5 1 B4 1|R 4|F#5 1.5 E5 .5 D5 1 C#5 1|R 4|G5 1.5 F#5 .5 E5 1 D5 1|C#5 3 R 1|F#5 1 E5 1 D5 2|R 4";_ec="G Em7 D/A F#m7 Em7 A Bm Asus4"
EVALUATION=dict(bpm=72,rub=.9,sw=0,ped=1,grand=1,st=dict(A=.6,B=.9,O=.6),lv=dict(st=.45),wet=(.19,2.2),secs=[S_('I','',"Gmaj7 A Gmaj7 A",'hold',.56),S_('A',_em,_ec,'calm',.60),
 S_('B',"B4 1 D5 1 F#5 2|E5 1 C#5 1 A4 2|B4 1 D5 1 G5 2|F#5 2 E5 2|G5 1 A5 1 B5 2|A5 1 F#5 1 D5 2|E5 2 F#5 2|G5 3 R 1","Bm F#m7 G D/F# Em7 Bm G A7",'arp',.67),S_('A',_em,_ec,'calm',.62),S_('O',"F#5 1.5 E5 .5 D5 2|R 4|F#5 1.5 E5 .5 R 2|R 4","Gmaj7 A Gmaj7 Asus4",'hold',.58)])
_sm="E5 .5 B4 .5 G4 .5 B4 .5 E5 1 D5 1|C5 .5 E5 .5 G5 1 E5 1 R 1|D5 .5 B4 .5 G4 .5 B4 .5 D5 1 B4 1|A4 .5 D5 .5 F#5 1 D5 1 R 1|E5 .5 B4 .5 G4 .5 B4 .5 E5 1 G5 1|F#5 .5 E5 .5 C5 1 E5 1 R 1|A4 .5 C5 .5 E5 1 D5 1 C5 1|B4 1 D#5 1 F#5 1 R 1";_sc="Em7 C G D Em7 C Am7 B7"
SEUNGJAE=dict(bpm=104,rub=.2,sw=0,ped=0,bass='ADBO',drum=dict(D='shk',B='brush'),mar='BO',duel='D',lv=dict(eb=.42,dr=.13,mar=.62),secs=[S_('I','',"Em7 C G D",'stab',.46),S_('A',_sm,_sc,'stab',.58),S_('D',_sm,_sc,'stab',.62),
 S_('B',"G5 1.5 E5 .5 C5 2|F#5 1.5 D5 .5 A4 2|D5 1 F#5 1 A5 1 F#5 1|G5 3 R 1|E5 1 G5 1 C5 1 E5 1|C5 1 E5 1 A4 2|D5 1 E5 1 F#5 1 A5 1|F#5 2 D#5 2","C D Bm7 Em7 C Am7 D B7",'pop',.70),S_('D',_sm,_sc,'stab',.60),S_('O','',"Em7 C G D",'stab',.46)])
_tm="A4 1 C5 1 F5 1.5 E5 .5|E5 1 D5 .5 C5 .5 G4 2|F4 1 A4 1 D5 1.5 C5 .5|D5 2 Bb4 2|C5 1 F5 1 A5 1.5 G5 .5|F5 1 D5 .5 Bb4 .5 G4 1 Bb4 1|C5 1 E5 1 G5 .5 F5 .5 E5 1|F5 3 R 1";_tc="F C/E Dm7 Bb F/A Gm7 C7 F"
TAEGEON=dict(bpm=78,rub=.7,sw=0,ped=1,gt='IBO',solo=('gt','A',1),lv=dict(gt=.55,solo=.75),secs=[S_('I','',"F C/E Dm7 Bb",'calm',.47),S_('A',_tm,_tc,'calm',.56),
 S_('B',"D5 1.5 C5 .5 Bb4 1 D5 1|E5 1.5 D5 .5 C5 2|E5 1 C5 1 A4 1 C5 1|D5 1 F5 1 A5 2|Bb5 1 A5 .5 G5 .5 D5 2|G5 1 E5 1 C5 1 Bb4 1|A4 3 R 1|R 2 G4 1 Bb4 1","Bb C Am7 Dm7 Gm7 C7 F C7",'arp',.67),S_('A',_tm,_tc,'calm',.58),S_('O','',"F C/E Dm7 Bb",'calm',.46)])
_dm="G4 1 Bb4 1 D5 2|F5 1.5 Eb5 .5 D5 2|Eb5 1 D5 .5 C5 .5 G4 2|Bb4 3 R 1|C5 1 Eb5 1 G5 2|G5 1 F5 .5 Eb5 .5 Bb4 2|Ab4 1 C5 1 Eb5 1 F5 1|D5 3 R 1";_dc="Ebmaj7 Bb/D Cm7 Gm7 Abmaj7 Eb/G Fm7 Bb7"
DOHA=dict(bpm=72,rub=.9,sw=0,ped=1,solo=('cl','AB',1),lv=dict(solo=.60),wet=(.15,1.8),secs=[S_('I','',"Ebmaj7 Bb/D Cm7 Gm7",'calm',.47),S_('A',_dm,_dc,'calm',.55),
 S_('B',"Eb5 2 G5 1.5 F5 .5|F5 2 D5 2|D5 1 F5 1 Bb5 2|G5 3 Eb5 1|C5 1 Eb5 1 Ab5 1.5 G5 .5|F5 1 D5 1 Bb4 2|G4 2 Bb4 1 Eb5 1|D5 2 R 2","Abmaj7 Bb Gm7 Cm7 Fm7 Bb7 Eb Bb7",'arp',.64),S_('A',_dm,_dc,'calm',.57),S_('O','',"Ebmaj7 Bb/D Cm7 Bb7",'calm',.46)])
_jm="E5 .5 E5 .5 F#5 .5 G#5 1 F#5 .5 E5 1|D#5 1 F#5 1 B4 1 R 1|C#5 .5 C#5 .5 E5 .5 G#5 1 E5 .5 C#5 1|A4 1 C#5 1 E5 1 R 1|E5 .5 F#5 .5 G#5 .5 B5 1 G#5 .5 E5 1|D#5 1 G#5 1 B4 1 R 1|C#5 1 E5 .5 C#5 .5 A4 1 E5 1|F#5 2 D#5 1 R 1";_jc="E B/D# C#m A E G#m A B"
JUNHEE=dict(bpm=116,rub=.12,sw=0,ped=0,bass='ABO',drum=dict(I='shk',A='walk',B='light',O='shk'),egc='IBO',solo=('eg','A',1),lv=dict(eb=.48,dr=.22,eg=.30,solo=.62),secs=[S_('I','',"E B/D# C#m A",'pop',.48),S_('A',_jm,_jc,'pop',.58),S_('A',_jm,_jc,'pop',.62),
 S_('B',"C#5 1 E5 1 A5 1.5 G#5 .5|F#5 1.5 D#5 .5 B4 2|B4 1 D#5 1 G#5 1.5 F#5 .5|E5 3 R 1|E5 1 C#5 1 A5 1 G#5 1|F#5 1 C#5 1 A4 2|B4 .5 D#5 .5 F#5 1 B5 1 A5 1|F#5 3 R 1","A B G#m C#m A F#m B B7",'drive',.70),S_('A',_jm,_jc,'pop',.60),S_('O','',"E B/D# C#m A",'pop',.47)])
SONGS2={'practice':PRACTICE,'stage':STAGE,'meeting':MEETING,'field':FIELD,'tense':TENSE,'evaluation':EVALUATION,'theme-seungjae':SEUNGJAE,'theme-taegeon':TAEGEON,'theme-doha':DOHA,'theme-junhee':JUNHEE}
# ---------- 악기 ----------
SFZ={'eb':'eb','eg':'eg','gt':'gt','mar':'Marimba','cl':'ClarinetSus','perc':'GM-StylePerc'}
def bank(k):
    f=f'{D}/vsco/{SFZ[k]}.sfz' if SFZ[k][0].isupper() else glob.glob(f'{D}/{SFZ[k]}/**/*.sfz',recursive=True)[0]
    if not os.path.exists(f):open(f,'wb').write(urllib.request.urlopen(BASE+SFZ[k]+'.sfz',timeout=30).read())
    return sfz(f)
def get(z):
    if not os.path.exists(z['f']):
        os.makedirs(os.path.dirname(z['f']),exist_ok=True);b=urllib.request.urlopen(BASE+urllib.parse.quote(os.path.relpath(z['f'],D+'/vsco')),timeout=30).read();t=f"{z['f']}.{os.getpid()}";open(t,'wb').write(b);os.replace(t,z['f'])
    return load(z['f'])
_c={}
def cents(f,x,k):
    """녹음이 적힌 음에서 얼마나 어긋났는지 재서 바로잡음"""
    if f not in _c:
        y=x[onset(x)+1500:][:int(.6*SR)].mean(1);F=np.abs(np.fft.rfft(y*np.hanning(len(y)),1<<18));fr=np.fft.rfftfreq(1<<18,1/SR);f0=440*2**((k-69)/12);c=np.arange(-60,61,3)
        _c[f]=int(c[int(np.argmax([sum(np.interp(f0*2**(a/1200)*h,fr,F)/h**.5 for h in range(1,6)) for a in c]))])
    return _c[f]
def inst(k,notes,total,rel=.2,pan=0,sus=False,far=6):
    R=bank(k);buf=np.zeros((int((total+7)*SR),2),'float32');R=[z for z in R if z.get('trigger','attack')=='attack']
    lp={'gt':2600,'eg':2600,'mar':2400}.get(k)   # 뜯고 치는 첫소리가 튀지 않게 음마다 둥글게
    for t,e,n,g in notes:
        z=min(R,key=lambda q:(abs(int(q.get('pitch_keycenter',60))-n),abs(int(q.get('lovel',0))-50)));kc=int(z.get('pitch_keycenter',60));assert abs(n-kc)<=far,(k,n,kc)
        x=get(z);c=cents(z['f'],x,kc);x=x[onset(x):];y=shift(x,n-kc-c/100,(e-t+rel*3)*SR).copy();y=sosfilt(butter(2,max(lp,2.2*440*2**((n-69)/12)),'low',fs=SR,output='sos'),y,axis=0) if lp else y;y/=np.sqrt((y[:int((.6 if sus else .25)*SR)]**2).mean())+1e-9
        a=int((.045 if sus else .008)*SR);y[:a]*=(np.sin(np.linspace(0,np.pi/2,a))**2)[:,None];q=int((e-t)*SR)
        if q<len(y):y[q:]*=np.exp(-np.arange(len(y)-q)/SR/rel*2.2)[:,None]
        h=min(len(y)//3,2500);y[-h:]*=np.linspace(1,0,h)[:,None];add(buf,t,y*g*np.array([1-pan*.5,1+pan*.5]))
    return buf
# 16칸 한 마디. K 킥 S 스네어 C 박수 H 닫힌 하이햇 O 열린 하이햇 X 셰이커 T 스네어 가볍게 · 숫자 = 세기
DR=dict(hat=dict(H='5.3.5.3.5.3.5.3.'),light=dict(K='9.....6.8.......',S='....7.......7...',H='6.3.6.3.6.3.6.34'),beat=dict(K='9.....7.8.7.....',S='....8.......8..3',C='....5.......5...',H='6363636363636364'),
 build=dict(K='9...8...9...8...',S='....6.......6.4.',H='6.4.6.4.6.4.6.4.'),four=dict(K='9...9...9...9...',S='....8.......8...',C='....7.......7...',H='5.3.5.3.5.3.5.3.',O='..5...5...5...5.'),half=dict(K='9.........6.....',S='........8.......',H='5...4...5...4...'),
 shk=dict(X='6.3.6.4.6.3.6.4.'),brush=dict(X='5.3.5.4.5.3.5.4.',T='....7.......7..3',K='6.......5.......'),walk=dict(X='6.4.7.4.6.4.7.4.',T='....7..3....7...',K='8.....5.7.......'))
def drums(q,ph,at,total):
    f=glob.glob(D+'/syn/**/*.sfz',recursive=True)[0];d=os.path.dirname(f)+'/samples/';soft=not q.get('syn')
    s={'K':'Kick04','S':'Snare09','C':'Clap01','H':'ClosedHiHat01-01','O':'OpenHiHat02-01','X':'Shaker04','Z':'Cymbal01-01'};W={k:load(d+v+'.wav') for k,v in s.items()}
    W['T']=get(next(z for z in bank('perc') if 'Snare2-taps_v2_rr1' in z['f']))
    W={k:x[onset(x):]/np.abs(x).max() for k,x in W.items()};G=dict(K=.9 if not soft else .7,S=.55,C=.32,H=.17,O=.15,X=.20,T=.30,Z=.22);PN=dict(H=.25,O=.25,X=-.3,C=-.1,T=.1);r=np.random.default_rng(3);buf=np.zeros((int((total+7)*SR),2),'float32')
    def hit(k,b,v):
        y=W[k][:int(2.5*SR)]*G[k]*(v/9)**1.4*(1+r.normal(0,.05));pn=PN.get(k,0);add(buf,max(at(b)+r.normal(0,.002),0),y*np.array([1-pn*.6,1+pn*.6]))
    for b,(nm,i,L,_) in enumerate(ph):
        P=q['drum'].get(nm);
        if not P:continue
        last=i==L-1 and not soft and L>4 or P=='build' and i==L-1
        for k,s16 in DR[P].items():
            for j,c in enumerate(s16):
                if c!='.' and not(last and j>=12 and k in'SCHO'):hit(k,b*4+j/4,int(c))
        if last:
            for j in range(12,16):hit('S',b*4+j/4,4+j-11)
        if i==0 and not soft and P in('beat','four','half') and b:hit('Z',b*4,8)
    return buf
def song2(name,q=None):
    q=q or SONGS2[name];N,tot,at,ph=play(q);tr=q.get('tr',0);nb=len(ph)*4;lv=q.get('lv',{});half={b for b,(nm,i,_,_) in enumerate(ph) for s in[next(s for s in q['secs'] if s[0]==nm)] if (nm=='B' and i==7 and name=='stage' or nm in'CD' and i==5 and name in('stage','practice','graduation'))}
    N=[(t,o,at(int(b//4)*4+2)+.06 if int(b//4) in half and b%4<2 else pd,n+tr,v,k,nm,b) for t,o,pd,n,v,k,nm,b in N];bar=lambda a:int(a[7]//4);y=0;solo=q.get('solo');duel=q.get('duel','')
    seen={}   # 같은 구간이 두 번째로 나올 때부터 멤버 악기가 선율을 맡음
    for b,(nm,i,_,_) in enumerate(ph):
        if i==0:seen[nm]=seen.get(nm,0)+1
        seen[(b,)]=seen[nm]
    def lead(a):
        if a[5]!='M':return False
        nm=a[6]
        if nm in q.get('cast',{}):return True
        return bool(solo and nm in solo[1] and (seen[(bar(a),)]>solo[2] or nm=='B') or nm in duel and ph[bar(a)][1]%2==1)
    M=[a for a in N if lead(a)];P=[a for a in N if not lead(a)];pn=[a[:5] for a in P]
    if q.get('grand'):d=air(piano(pn,tot,sfz(D+'/sal/SalamanderGrandPianoV3_44.1khz16bit/SalamanderGrandPianoV3Retuned.sfz'),relnoise=not q.get('drum')))
    else:d=sosfilt(butter(1,4200,'low',fs=SR,output='sos'),upright(pn,tot,sfz(glob.glob(D+'/kw/**/*.sfz',recursive=True)[0])),axis=0)
    ref=rmsn(d);y=d.astype('float64');T=at(np.arange(nb*48+1)/48);L={}
    put=lambda s,g:s*ref/rmsn(s)*g
    for a in N:
        if a[5]=='L':L.setdefault(bar(a),[]).append((a[7]%4,a[3]))
    if M:
        cast=q.get('cast',{});G={}
        for a in M:G.setdefault(cast.get(a[6]) or (solo[0] if solo else 'mar'),[]).append(a)
        for k,A in G.items():   # 구간마다 다른 악기가 선율을 맡을 수 있음(졸업곡)
            s=inst(k,[(a[0],a[1],a[3],(a[4]/80)**1.2) for a in A],tot,.12 if k=='cl' else .3,.2,k=='cl')
            if k=='cl':s=sosfilt(butter(1,3500,'low',fs=SR,output='sos'),s,axis=0)
            y+=put(s,lv.get('solo',lv.get('mar',.6)))
    def low(b,x):
        l=[n for u,n in L[b] if (u<2 or b not in half)] if x<2 else [n for u,n in L[b] if u>=2 or b not in half]
        n=min(l);return n
    if q.get('bass'):
        z=[]
        for b,(nm,i,_,_) in enumerate(ph):
            if nm not in q['bass']:continue
            busy=q['drum'].get(nm) if q.get('drum') else ''
            pt=[(k*.5,.42,0,.8+.2*(k%2==0)) for k in range(8)] if busy in('beat','four','build') else [(0,1.4,0,1),(1.5,.45,0,.75),(2,1.4,0,.9),(3.5,.45,7,.7)] if busy else [(0,1.8,0,1),(2,1.6,0,.75)]
            for x,dd,iv,g in pt:
                n=low(b,x);n=n-12*max(0,-(-(n-40)//12));n=n if n>=28 else n+12
                if iv:n=min((m for m in range(n+3,min(n+13,44)) if m%12 in{w%12 for _,w in L[b]} and m!=n),default=n)
                z.append((max(at(b*4+x)+.003,0),at(b*4+x+dd),n,g))
        y+=put(sosfilt(butter(1,1800,'low',fs=SR,output='sos'),inst('eb',z,tot,.12),axis=0),lv['eb'])
    for k,secs in(('gt',q.get('gt','')),('eg',q.get('egc','')),('mar',q.get('mar',''))):
        if not secs:continue
        z=[];r=np.random.default_rng(9)
        for b,(nm,i,_,_) in enumerate(ph):
            if nm not in secs:continue
            for x in((1,2.5,3) if k=='gt' else(0,1.5,3) if k=='eg' else(.5,1.5,2.5,3.5)):
                c=sorted({n for u,n in L[b] if n>=50 and (b not in half or (u>=2)==(x>=2))})[-3:]
                if k=='mar':c=[c[int(x)%len(c)]+(12 if c[-1]<65 else 0)]
                z+=[(at(b*4+x)+j*.013+r.random()*.004,at(b*4+x+(.8 if k!='eg' else 1.3)),n,.85+.25*r.random()) for j,n in enumerate(c)]
        y+=put(inst(k,z,tot,.2,-.45),lv[k]*(.6 if k=='mar' and duel else 1))
    if q.get('st'):
        z=[];pv=[52,60,67]
        for b,(nm,i,_,_) in enumerate(ph):
            g=q['st'].get(nm)
            if not g:continue
            for h in((0,2) if b in half else(0,)):
                l=[n for u,n in L[b] if b not in half or (u>=2)==(h==2)];up={n%12 for n in l};lo=min(l);c=lo if lo>=36 else lo+12;ps=[m for m in sorted(up-{lo%12})] or [lo%12]
                va=min((m for m in range(53,66) if m%12 in ps),key=lambda m:abs(m-pv[1]));rest=[m for m in ps if m!=va%12] or ps;vi=min((m for m in range(62,76) if m%12 in rest),key=lambda m:abs(m-pv[2]));pv=[c,va,vi]
                z+=[(b*4+h,2 if b in half else 4,k,nn(n),g) for k,n in zip(('Cello','Viola','Violin'),(c,va,vi)) if g>=.5 or k!='Violin']
        y=mix(y,strings(z,tot,T),lv['st'])
    if q.get('drum'):
        s=drums(q,ph,at,tot);y+=s*ref/rmsn(s)*lv['dr']*1.6
    w=q.get('wet',(.09,1.3) if not q.get('grand') else(.10,1.5));master(hall(y,*w),tot,name)
if __name__=='__main__':
    for a in sys.argv[1:] or SONGS2:song2(a)
