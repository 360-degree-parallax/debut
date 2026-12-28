"""고른 그림의 색을 재고(check) 차분한 톤으로 맞춘다(tone). 절차와 기준: 00-bible/05-art-color.md

  python3 game/tools/picture-tone.py check 그림...          흑백에 가깝거나 색이 센 그림을 골라냄(그림은 안 바꿈)
  python3 game/tools/picture-tone.py tone 받을폴더 그림...   톤을 맞춘 복사본을 만듦(원본은 그대로)
  python3 game/tools/picture-tone.py tone 받을폴더 그림... --who T02   한 사람만 있는 그림: 그 멤버의 살색에 맞춤

필요한 것: numpy · pillow · scipy · scikit-image
"""
import argparse
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage as N
from skimage.color import rgb2lab,lab2rgb
def soft(C,cap): return cap*np.tanh(C/cap)
def tone(im,bg=True,skin=None,ink=True,eyes=None,eyek=1.05,lift=False,lo=3.5):
    im=im.convert('RGBA'); A=np.asarray(im).astype(float); a=A[...,:3]; al=A[...,3]; H,W=al.shape; k=max(W,H)/1216
    z=rgb2lab(a/255); L,x,y=z[...,0].copy(),z[...,1],z[...,2]; C=np.hypot(x,y); h=np.degrees(np.arctan2(y,x))%360
    # 색상별 진하기 상한 (빨강 54, 주황·노랑 34, 초록 20, 파랑 24, 보라 24)
    cap=np.interp(h,[0,32,48,62,85,105,135,200,250,290,320,345,360],[52,78,54,32,34,26,16,18,24,24,24,34,52]); C2=soft(C*.88,cap)
    # 살색: 밝고 옅은 주황~분홍 → 자연스러운 살색 쪽으로
    sk=np.clip((L-58)/14,0,1)*np.clip((C-(8 if skin is None else lo))/(6 if skin is None else (3 if lo<5 else 5)),0,1)*np.clip((62-C)/14,0,1)*(np.clip((h-18)/12,0,1)*np.clip((92-h)/10,0,1) if skin is None else ((h<88)|(h>335)))
    h0=h; h=np.where(h>220,h-360,h)
    if skin is not None:
        T=rgb2lab(np.array(skin,float)[None,None]/255)[0,0]; Ct=np.hypot(T[1],T[2]); ht=np.degrees(np.arctan2(T[2],T[1])); hh=h*(1-sk)+ht*sk
        if lift: q_=(sk>.6)&(al>200)&(L>62); md=np.median(L[q_]) if q_.any() else T[0]; L=np.where(L>62,L+max(0,T[0]-md)*sk*np.clip((L-58)/14,0,1),L); L=np.minimum(L,96)
        C2=C2*(1-sk)+(Ct*np.interp(L,[55,T[0],97],[1.25,1,.8]))*sk
    else: hh=h*(1-.6*sk)+68*.6*sk; C2=C2*(1-sk)+np.minimum(C2,np.interp(L,[60,85,97],[30,24,14]))*sk
    h=h0; hh=hh%360
    rd=np.clip((C-42)/14,0,1)*((h<56)|(h>345)); hh=np.where(rd>0,hh+((31-np.where(hh>180,hh-360,hh)))*rd*.85,hh); L=L+3.5*rd*np.clip((L-25)/20,0,1)
    # 파랑은 청회색 쪽
    bl=((h>190)&(h<285)).astype(float); hh=hh+bl*(255-hh)*.35
    x2,y2=C2*np.cos(np.radians(hh)),C2*np.sin(np.radians(hh))
    # 무채색 회색 점무늬 부분은 살짝 청회색
    sL=N.gaussian_filter(L,3*k); sC=N.gaussian_filter(C,3*k); g=np.clip((9-sC)/5,0,1)*np.clip((88-sL)/10,0,1)*np.clip((sL-35)/12,0,1); x2-=1.2*g; y2-=5*g
    # 눈동자는 원래 색: 살 가까이에 있는 작은 초록·파랑·보라·호박색
    sd=N.gaussian_filter(((sk>.4)&(z[...,0]>62)).astype(float),13*k); iris=(((h>95)&(h<335)&(C>8))|((h>74)&(h<=95)&(C>40)&(z[...,0]<78)))&(z[...,0]<88)&(z[...,0]>16)&(sd>.3)
    lb,n=N.label(iris,np.ones((3,3)))
    if n: sz=N.sum(iris,lb,np.arange(n+1)); iris=((sz>12*k*k)&(sz<1500*k*k))[lb]&(lb>0)
    if eyes is not None:
        Y,X=np.ogrid[:H,:W]; iris=np.zeros((H,W),bool)
        for ex,ey,rx,ry in eyes: iris|=(((X-ex)/rx)**2+((Y-ey)/ry)**2<1)&(((h>78)&(h<335))|(C<13))
    im_=N.gaussian_filter(iris.astype(float),.8*max(k,.6)); x2=x2*(1-im_)+x*im_*eyek; y2=y2*(1-im_)+y*im_*eyek
    L=np.where(L>90,90+(L-90)*.72,L)
    out=np.stack([L,x2,y2],-1)
    if bg:  # 그림 끝에 닿은 넓은 흰 배경 → 베이지빛 회백색
        ln=N.maximum_filter((z[...,0]<62),max(1,int(2*k))); s1=N.gaussian_filter(L,6*k); s2=N.gaussian_filter(C2,6*k); w_=np.clip((s1-82)/8,0,1)*np.clip((17-s2)/8,0,1); op=(~ln)&(w_>.02); lb,n=N.label(op); ed=set(np.unique(np.r_[lb[0],lb[-1],lb[:,0],lb[:,-1]]))-{0}
        if ed:
            sz=N.sum(op,lb,list(ed)); keep=[e for e,s in zip(ed,sz) if s>.012*H*W]; m=N.grey_closing(np.isin(lb,keep).astype(float),size=(max(3,int(5*k)),)*2); m=N.gaussian_filter(m*w_,1.2*k); out[...,0]-=5.5*m; out[...,1]+=.4*m; out[...,2]+=5.0*m
    r=lab2rgb(out)*255
    if ink=='flat': lu=(a@np.array([.299,.587,.114]))[...,None]/255; r=r+np.array([19,21,29])*np.clip(1-lu/.55,0,1)**1.5; ink=False
    if ink:  # 넓은 검은 면만 아주 짙은 남색으로
        d=((N.gaussian_filter(z[...,0],.8*k)<20)&(al>200)).astype(float); q=N.gaussian_filter(d,7*k)/np.maximum(N.gaussian_filter((al>200).astype(float),7*k),.05); lt=(z[...,0]>45).astype(float); cw=N.gaussian_filter(C*lt,14*k)/np.maximum(N.gaussian_filter(lt,14*k),.02)
        near=N.gaussian_filter(((C>6)&(L>9)&(L<48)&(h>15)&(h<100)).astype(float),16*k)  # 갈색 머리·살 옆은 그대로
        m=np.clip((q-.62)/.2,0,1)*np.clip((.09-near)/.05,0,1); m=N.gaussian_filter(m,1.5*k)[...,None]; lu=(a@np.array([.299,.587,.114]))[...,None]/255; r=r*(1-m)+np.maximum(r,np.array([27,31,42])*(1-lu)+r*lu)*m
    return Image.fromarray(np.dstack([r.clip(0,255),al]).astype('uint8'),'RGBA')

SKIN = dict(T01=(250, 226, 204), T02=(236, 198, 164), T03=(250, 226, 204), T20=(250, 226, 204), ceo=(253, 221, 198))
GREY = .80   # 흰색 · 검정을 뺀 넓이에서 색이 거의 없는 곳의 몫. 넘으면 흑백으로 봄
PALE = .60   # 넘으면 색이 적으니 눈으로 더 봄(은발 · 헤드폰이 크면 정상이어도 넘음)
VIVID = .03  # 형광처럼 센 색의 몫


def measure(path):
    im = Image.open(path).convert('RGB')
    im.thumbnail((608, 608))
    z = rgb2lab(N.gaussian_filter(np.asarray(im).astype(float), (1.5, 1.5, 0)) / 255)
    light, chroma = z[..., 0], np.hypot(z[..., 1], z[..., 2])
    mid = (light > 25) & (light < 93)
    return float((chroma[mid] < 5).mean()) if mid.any() else 1., float((chroma > 66).mean())


def check_one(path):
    grey, vivid = measure(path)
    notes = [t for t, on in (('흑백에 가까움 → 색 채우기', grey > GREY), ('색이 셈 → 톤 맞추기', vivid > VIVID)) if on]
    return path, grey, vivid, notes, not notes and grey > PALE


def tone_one(job):
    path, out, who = job
    im = Image.open(path)
    alpha = im.mode in ('RGBA', 'LA')
    kw = dict(skin=SKIN[who], lift=True, lo=9) if who else {}
    result = tone(im, ink='flat', **kw)
    target = Path(out) / (Path(path).stem + '.png')
    (result if alpha else result.convert('RGB')).save(target)
    return target


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest='cmd', required=True)
    c = sub.add_parser('check')
    c.add_argument('files', nargs='+')
    t = sub.add_parser('tone')
    t.add_argument('out')
    t.add_argument('files', nargs='+')
    t.add_argument('--who', choices=SKIN)
    a = ap.parse_args()
    with ProcessPoolExecutor(3) as pool:
        if a.cmd == 'check':
            rows = list(pool.map(check_one, a.files))
            for path, grey, vivid, notes, pale in rows:
                print(f"{'고치기' if notes else '눈으로' if pale else '통과'} 무채색 {grey:.0%} 센 색 {vivid:.0%} {path} {' · '.join(notes)}")
            bad = sum(bool(r[3]) for r in rows)
            print(f'{len(rows)}장 중 {bad}장 고치기. 나머지도 눈으로 살색 · 머리 · 눈 · 번짐을 본다.')
            sys.exit(bool(bad))
        out = Path(a.out)
        out.mkdir(parents=True, exist_ok=True)
        if any(Path(f).resolve().parent == out.resolve() for f in a.files):
            sys.exit('원본 폴더에는 쓰지 않음. 다른 폴더를 고르기')
        for target in pool.map(tone_one, [(f, out, a.who) for f in a.files]):
            print(target)


if __name__ == '__main__':
    main()
