# 3차: 졸업 전용곡과 멤버 테마의 장면용 변형. BGM_WORK=작업폴더 python3 tracks3.py [graduation theme-seungjae-thin theme-seungjae-warm …]
# 졸업곡 = 타이틀 선율 사이에 멤버 테마 네 곡의 첫 네 마디를 라장조로 옮겨 각자의 악기로 한 번씩, 끝에 모두 모여 타이틀 후렴
# 변형 = 같은 악보 · 같은 시각이라 게임이 듣던 자리에서 바로 갈아탐(bgm.ts tintBgm). thin 피아노만(고백 · 다툼) · warm 현악을 더함(화해)
from tracks2 import *
from tracks2 import _sm,_tm,_dm,_jm,_a,_a2,_b
def tr(mel,k,n=4):return '|'.join(' '.join(w if i%2 or w=='R' else nn(p(w)+k) for i,w in enumerate(b.split())) for b in mel.split('|')[:n])
GRADUATION=dict(bpm=80,rub=.55,sw=0,ped=1,grand=1,wet=(.17,2.1),cast=dict(S='mar',T='gt',H='cl',J='eg'),bass='SJCDB',drum=dict(S='shk',J='walk',C='half',D='light'),
 st=dict(A=.35,H=.5,J=.55,B=.9,C=1,D=1,O=.7),lv=dict(eb=.42,dr=.17,st=.46,solo=.66),secs=[
 S_('I','',"Gmaj7 A F#m7 Bm",'calm',.44),S_('A',_a,CH,'calm',.55),
 S_('S',tr(_sm,-5),"Bm7 G D A",'arp',.50),S_('T',tr(_tm,-3),"D A/C# Bm7 G",'arp',.50),S_('H',tr(_dm,-1),"Dmaj7 A/C# Bm7 F#m7",'arp',.52),S_('J',tr(_jm,-2),"D A/C# Bm G",'pop',.56),
 S_('B',_b,"Bm A/C# D G Em7 F#/A# Bm Em7b5,A7",'arp',.66),S_('C',_a,CH,'arp',.72),S_('D',_a2,CH[:-4]+"D",'arp',.76),
 S_('O',"F#5 1.5 E5 .5 D5 1 B4 1|C#5 1.5 D5 .5 E5 2|D5 4|R 4","Gmaj7 A D D",'calm',.44)])
def thin(q):return {k:v for k,v in q.items() if k in('bpm','rub','sw','secs','wet')}|dict(ped=1,wet=(.17,2.0),lv={},secs=[(a,b,c,v*.86) for a,b,c,v in q['secs']])
def warm(q):
    N={s[0] for s in q['secs']};lv=dict(q['lv'],st=.50)
    return dict(q,ped=1,st={k:(.6 if k in 'IO' else 1) for k in N},lv=lv,wet=(.16,1.9))
def job(a):
    if a=='graduation':return song2(a,GRADUATION)
    b,v=a.rsplit('-',1);song2(a,dict(thin=thin,warm=warm)[v](SONGS2[b]))
ALL=['graduation']+[f'theme-{m}-{v}' for m in('seungjae','taegeon','doha','junhee') for v in('thin','warm')]
if __name__=='__main__':
    for a in sys.argv[1:] or ALL:job(a)
