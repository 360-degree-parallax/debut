import random, math, statistics, json
# Synthetic roster based on V1 skill archetypes. Not canonical values.
profiles=[(3,3,2,3),(4,4,2,4),(2,4,2,5),(5,2,3,3),(3,3,3,5),(2,5,3,4),(5,3,1,4),(4,4,3,3),(2,3,5,4),(3,2,2,5),(5,3,1,3),(3,4,2,4),(3,5,3,2),(4,3,3,4),(4,2,2,3),(2,4,3,3),(2,5,2,3),(3,3,2,4),(3,3,4,2),(2,3,2,3),(2,2,4,3),(2,4,1,3),(4,2,1,2),(2,2,3,4)]
tiers=[0]*5+[1]*7+[2]*6+[3]*6
weights={3:(.25,.45,.05,.25),6:(.35,.30,.20,.15),9:(.30,.25,.20,.25),12:(.30,.30,.15,.25)}
cuts={3:18,6:12,9:8,12:5}
def clamp(x):return max(0,min(100,x))
def run(seed,target,policy,variant):
 r=random.Random(seed)
 a=[]
 for i,p in enumerate(profiles):
  t=tiers[i]; offset=[0,4,9,15][t]
  if variant==1:offset=[0,5,12,20][t]
  if variant==2:offset=[0,4,8,12][t]
  if variant==3:offset=[0,7,14,21][t]
  a.append(dict(s=[clamp(20+14*x+r.gauss(0,5)) for x in p],reach=65-offset+r.gauss(0,6),loyal=55-offset+r.gauss(0,6),rep=50+r.gauss(0,7),coop=55+r.gauss(0,10),prep=50,fat=20,trust=45))
 a[0].update(reach=30,loyal=20,rep=25)
 if variant>=2:
  # Conditional prologue turnaround already achieved in this test cohort.
  a[0].update(reach=65,loyal=55,rep=47)
 alive=list(range(24)); stages={}; player_live=True
 def act(i,kind,j=None):
  x=a[i]; y=a[j] if j is not None else x
  k=max(range(4),key=lambda k:weights[next(w for w in cuts if w>=week)][k]*(100-y['s'][k]))
  skill=x['s'][k] if kind!='media' else x['s'][3]
  prob=max(15,min(95,70+.6*(skill-60)+( .2*(y['trust']-50) if j is not None else 0)-.4*max(0,x['fat']-40)))
  u=r.random()*100; q=1 if u<prob else .4 if u<(100+prob)/2 else 0
  if kind=='rest':x['fat']=clamp(x['fat']-25);return
  if kind=='train':x['s'][k]=clamp(x['s'][k]+max(1,5*q));x['prep']=clamp(x['prep']+10*q);x['fat']+=12
  if kind=='media':x['reach']=clamp(x['reach']+5*q);x['loyal']=clamp(x['loyal']+3*(q==1));x['fat']+=5
  if kind=='joint':
   for z in (x,y):z['s'][k]=clamp(z['s'][k]+3*q);z['prep']=clamp(z['prep']+8*q);z['fat']+=10
   y['trust']=clamp(y['trust']+5*q)
  if kind=='feature':
   # Proposed authored duet content slot, both gain exposure; not in V1.
   for z in (x,y):z['reach']=clamp(z['reach']+(8 if variant==2 else 7 if variant==3 else 5)*q);z['loyal']=clamp(z['loyal']+(6 if variant==2 else 4 if variant==3 else 3)*q);z['fat']+=5
   y['trust']=clamp(y['trust']+2*q)
 for week in range(1,13):
  for i in alive:
   x=a[i];x['prep']=50;x['fat']=clamp(x['fat']-15)
   # independent NPC schedule: one targeted practice and one media or recovery
   if i:
    act(i,'train')
    act(i,'rest' if x['fat']>40 else 'media')
  if 0 in alive:
   x=a[0]
   for slot in range(3):
    if x['fat']>55:act(0,'rest')
    elif policy=='training':act(0,'train' if slot!=2 else 'media')
    elif policy=='self':act(0,'media' if slot!=2 else 'train')
    elif target in alive and slot==1:
     act(0,'feature' if variant and week%2 else 'joint',target)
    else:act(0,'media' if slot==0 else 'train')
  if week not in cuts:continue
  perf={};fan={};team={}
  for i in alive:
   x=a[i]
   perf[i]=clamp(.75*sum(v*w for v,w in zip(x['s'],weights[week]))+.25*x['prep']-.25*max(0,x['fat']-50)+r.gauss(0,4))
   team[i]=clamp(.5*x['coop']+.25*x['prep']+.25*55+r.gauss(0,4))
   if perf[i]>=80:x['reach']=clamp(x['reach']+6);x['loyal']=clamp(x['loyal']+4);x['rep']=clamp(x['rep']+2)
   fan[i]=.35*x['reach']+.45*x['loyal']+.2*x['rep']
  # direct fan index V1 MVP, variant adds late core emphasis
  if variant and week==12:
   fan={i:.25*a[i]['reach']+.55*a[i]['loyal']+.20*a[i]['rep'] for i in alive}
  total={i:.4*perf[i]+.45*fan[i]+.15*team[i] for i in alive}
  alive=sorted(alive,key=lambda i:(-total[i],-fan[i],-perf[i],-team[i],i))[:cuts[week]]
  stages[week]=(0 in alive,target in alive)
 assert len(alive)==5
 return stages
def report(n=1000):
 for variant in (0,1,2,3):
  for policy,target in [('self',1),('training',1),('support',1),('support',5),('support',12),('support',18)]:
   # rotate target among tier for support
   group=[i for i in range(1,24) if tiers[i]==tiers[target]]
   out=[run(s,group[s%len(group)] if policy=='support' else target,policy,variant) for s in range(n)]
   print(variant,policy,tiers[target],[(w,round(100*sum(x[w][0] for x in out)/n,1),round(100*sum(x[w][1] for x in out)/n,1),round(100*sum(all(x[w]) for x in out)/n,1)) for w in cuts])
if __name__=='__main__':report()
