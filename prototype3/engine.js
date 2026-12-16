"use strict";
const Cinema=(function(){
 const T=45,S=200,F=1050,eps=1e-7;
 const rows=[
 [["A","l",12,14,14,1,2],["B","s",13,17,21,3,5],["C","m",14,17,13,2,1],["D","l",17,19,27,1,2]],
 [["A","m",12,14,25,3,2],["B","o",13,17,34,4,6],["C","l",14,17,20,2,2],["D","o",17,19,31,4,5],["E","m",16,18,23,4,2],["F","l",18,20,25,2,3],["G","o",19,21,29,3,5],["H","m",20,22,22,3,2]]
 ];
 const films={l:{name:"Последний рейс",genre:"Приключения",cost:420},s:{name:"Город теней",genre:"Триллер",cost:350},m:{name:"Летние истории",genre:"Комедия",cost:300},o:{name:"За горизонтом",genre:"Фантастика",cost:450}};
 const initial=(seed=12345)=>({version:1,seed,week:1,cash:5000,rep:35,capacity:40,upgrade:"",price:45,owned:[],selected:[],target:"",x:[0,0],memo:null,ad:null,drafts:[],history:[],report:null,shown:0,tab:"hall",mode:"plan",notes:[],changes:0,consults:0,quotes:0});
 const value=s=>s.price+(s.upgrade==="buffet"?8:0);
 function noise(s,k,range=3){let h=(s.seed+s.week*7919)>>>0;for(const c of k)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;return h%(2*range+1)-range}
 function offers(s){return rows[s.week-1].map(([id,film,start,end,d,a,b])=>{const demand=Math.max(0,Math.min(s.capacity,d+(s.week===2?Math.round((s.rep-35)/5)+(s.upgrade==="seats"?2:0)+noise(s,"market"+id,2):0)-Math.round((s.price-45)*.55)));return {id,film,...films[film],start,end,demand,rates:[a,b],value:demand*value(s)-S}})}
 const licenses=s=>offers(s).filter((a,i,r)=>r.findIndex(v=>v.film===a.film)===i);
 const lc=s=>licenses(s).filter(v=>s.owned.includes(v.film)).reduce((n,v)=>n+v.cost,0);
 const cand=s=>offers(s).filter(v=>s.owned.includes(v.film)).sort((a,b)=>a.end-b.end||a.start-b.start||a.id.localeCompare(b.id));
 const chosen=s=>cand(s).filter(v=>s.selected.includes(v.id));
 const compatible=(a,b)=>a.end<=b.start||b.end<=a.start;
 const valid=a=>a.every((v,i)=>a.slice(i+1).every(w=>compatible(v,w)));
 const budget=s=>Math.min(s.week===1?240:270,Math.max(0,s.cash-lc(s)-chosen(s).length*S));
 const hours=s=>s.week===1?8:7;
 function problem(s){const a=chosen(s).find(v=>v.id===s.target);return a?{A:[[30,60],[2,1],a.rates.slice()],b:[budget(s),hours(s),s.capacity-a.demand],c:a.rates.map((r,i)=>r*value(s)-[30,60][i])}:null}
 const cost=x=>30*x[0]+60*x[1];
 function feasible(p,x){return x.length===2&&x.every(v=>Number.isFinite(v)&&v>=-eps)&&(!p?x.every(v=>Math.abs(v)<eps):p.A.every((r,i)=>r[0]*x[0]+r[1]*x[1]<=p.b[i]+eps))}
 const score=(a,boost={})=>a.reduce((n,v)=>n+v.value+(boost[v.id]||0),0);
 function forecast(s){const a=chosen(s),p=problem(s);if(!valid(a)||a.length!==s.selected.length||!feasible(p,s.x))return null;const ad=p?p.c[0]*s.x[0]+p.c[1]*s.x[1]:0;return {base:score(a),ad,profit:score(a)+ad-F-lc(s),cost:F+lc(s)+a.length*S+cost(s.x)}}
 function bellman(a,boost={}){let f=[0],plans=[[]],trace=[];a=a.slice().sort((x,y)=>x.end-y.end||x.start-y.start||x.id.localeCompare(y.id));a.forEach((v,i)=>{let p=0;for(let j=0;j<i;j++)if(a[j].end<=v.start)p=j+1;let skip=f[i],take=f[p]+v.value+(boost[v.id]||0);f.push(Math.max(skip,take));plans.push(take>skip?[...plans[p],v.id]:plans[i]);trace.push({id:v.id,p,skip,take,value:f.at(-1),ids:plans.at(-1)})});return {value:f.at(-1),ids:plans.at(-1),trace}}
 function matrix(p){return [...p.A.map((r,i)=>[...r,...[0,1,2].map(j=>i===j?1:0),p.b[i]]),[-p.c[0],-p.c[1],0,0,0,0]]}
 function allocation(m,basis){let x=[0,0];basis.forEach((v,i)=>{if(v<2)x[v]=Math.max(0,m[i][5])});return x}
 function startAd(p){return {m:matrix(p),basis:[2,3,4],col:null,trace:[],requests:0}}
 function direction(ad,col){return ad.m.slice(0,3).map((r,i)=>({i,basis:ad.basis[i],remaining:r[5],use:r[col],ratio:r[col]>eps?Math.max(0,r[5])/r[col]:null}))}
 function pivot(ad,col,predicted){if(ad.basis.includes(col)||col<0||col>4)return null;const d=direction(ad,col),usable=d.filter(v=>v.ratio!==null);if(!usable.length)return null;const min=Math.min(...usable.map(v=>v.ratio)),ties=usable.filter(v=>Math.abs(v.ratio-min)<eps),row=(ties.find(v=>v.basis===predicted)||ties[0]).i;const r=ad.m[row].map(v=>v/ad.m[row][col]),m=ad.m.map((a,i)=>i===row?r:a.map((v,j)=>v-a[col]*r[j]));const basis=ad.basis.slice();basis[row]=col;const before=allocation(ad.m,ad.basis),x=allocation(m,basis);return {...ad,m,basis,col:null,requests:ad.requests+1,trace:[...ad.trace,{col,expected:predicted,actual:ad.basis[row],correct:ties.some(v=>v.basis===predicted),before,x,delta:m[3][5]-ad.m[3][5]}]}}
 function vertices(p){if(!p)return [{x:[0,0],v:0}];const A=[...p.A,[1,0],[0,1]],b=[...p.b,0,0],out=[];for(let i=0;i<A.length;i++)for(let j=i+1;j<A.length;j++){let [a,c]=A[i],[d,e]=A[j],det=a*e-c*d;if(Math.abs(det)<eps)continue;let x=[(b[i]*e-c*b[j])/det,(a*b[j]-b[i]*d)/det].map(v=>Math.abs(v)<eps?0:v);if(feasible(p,x)&&!out.some(v=>v.x.every((w,k)=>Math.abs(w-x[k])<eps)))out.push({x,v:p.c[0]*x[0]+p.c[1]*x[1]})}return out}
 function optimum(p){return vertices(p).reduce((a,b)=>b.v>a.v?b:a,{x:[0,0],v:0})}
 function reference(s){const a=cand(s);let best=null;for(let mask=1;mask<2**a.length;mask++){const ids=a.filter((_,i)=>mask>>i&1);if(!valid(ids))continue;for(const t of ids){const q={...s,selected:ids.map(v=>v.id),target:t.id};q.x=optimum(problem(q)).x;const f=forecast(q);if(f&&f.cost-F<=s.cash+eps&&(!best||f.profit>best.profit))best={...f,selected:q.selected,target:t.id,x:q.x}}}return best}
 function settle(s){const f=forecast(s);if(!f||!chosen(s).length||f.cost-F>s.cash+eps)throw Error("План нельзя оплатить.");const results=chosen(s).map(v=>{const base=Math.max(0,Math.min(s.capacity,v.demand+noise(s,v.id))),potential=v.id===s.target&&s.x.some(x=>x>eps)?Math.max(0,Math.round(v.rates[0]*s.x[0]+v.rates[1]*s.x[1]+noise(s,v.id+"ad"))):0,extra=Math.min(s.capacity-base,potential);return {...v,base,potential,extra,visitors:base+extra,revenue:(base+extra)*value(s)}}),revenue=results.reduce((n,v)=>n+v.revenue,0),profit=revenue-f.cost,avg=results.reduce((n,v)=>n+v.visitors,0)/(results.length*s.capacity),rep=Math.max(0,Math.min(100,s.rep+Math.round((avg-.5)*12)+results.length+(results.some(v=>v.start>=17)?1:-1)));
 const boost=s.memo?.boost||{},dp=bellman(cand(s),boost),memo=s.memo?.saved||[],errors=memo.map((ids,i)=>({i,ids,end:cand(s)[i]?.end,actual:score(cand(s).filter(v=>ids.includes(v.id)),boost),best:dp.trace[i]})).filter(v=>v.best&&v.actual<v.best.value-eps);
 return {week:s.week,capacity:s.capacity,price:s.price,results,revenue,profit,cash:s.cash+profit,rep,forecast:f,reference:reference(s),baseBest:bellman(cand(s)),dp,errors,memoCount:memo.length,adBest:optimum(problem(s)),adTrace:s.ad?.trace||[],adCost:cost(s.x),licenseCost:lc(s),selected:s.selected.slice(),target:s.target,x:s.x.slice(),drafts:s.drafts.slice()}}
 return {T,S,F,eps,initial,offers,licenses,lc,cand,chosen,compatible,valid,budget,hours,problem,cost,feasible,score,forecast,bellman,startAd,direction,pivot,allocation,vertices,optimum,reference,settle,value};
})();
if(typeof module!=="undefined")module.exports=Cinema;
