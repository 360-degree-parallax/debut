import {readFileSync} from 'node:fs';
const [a,b]=process.argv.slice(2);let bad=0;
for(const f of ['orders','views','plays','starts','misc','books']){
  const [x,y]=[a,b].map(d=>readFileSync(`${d}/${f}.json`,'utf8'));
  if(x===y){console.log(f,'같음',x.length,'글자');continue}
  const [X,Y]=[JSON.parse(x),JSON.parse(y)],d=[];
  const walk=(p,q,path)=>{if(JSON.stringify(p)===JSON.stringify(q))return;if(p&&q&&typeof p==='object'&&typeof q==='object')for(const k of new Set([...Object.keys(p),...Object.keys(q)]))walk(p[k],q[k],[...path,k]);else d.push([path.join(' / '),JSON.stringify(p)?.slice(0,160),JSON.stringify(q)?.slice(0,160)])};
  walk(X,Y,[]);bad+=d.length;console.log(f,'다름',d.length,d.slice(0,+process.argv[4]||8));
}
console.log(bad?'다른 곳 '+bad:'모두 같음');
