import re,subprocess,sys
fs=subprocess.run(['git','diff','--name-only','--diff-filter=U'],capture_output=True,text=True).stdout.split()
for f in fs:
    if not re.search(r'(PROJECT|MILESTONES|decision-log)\.md$',f): print('LEFT',f);continue
    t=open(f).read(); mp='decision' not in f
    t=re.sub(r'^<<<<<<< .*\n|^>>>>>>> .*\n','',t,flags=re.M);t=re.sub(r'^=======\n','\n' if mp else '',t,flags=re.M)
    if mp: t=re.sub(r'\n{3,}','\n\n',t)
    else:
        seen=set();o=[]
        for l in t.split('\n'):
            k=re.match(r'\| (DEC-\d+) ',l)
            if k:
                if (k[1],l) in seen: continue
                seen.add((k[1],l))
            o.append(l)
        t='\n'.join(o)
    open(f,'w').write(t);print('ok',f)
