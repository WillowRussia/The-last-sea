function compatible(ids){
 return ids.every(i=>ids.every(j=>i===j||films[i][2]<=films[j][1]||films[j][2]<=films[i][1]))
}
function best(ids,value){
 const a=ids.slice().sort((i,j)=>films[i][2]-films[j][2]), dp=[0]
 a.forEach((i,k)=>{
  let p=k
  while(p&&films[a[p-1]][2]>films[i][1])p--
  dp.push(Math.max(dp[k],dp[p]+value(i)))
 })
 return dp.at(-1)
}
// Two media quantities followed by four slack variables and RHS.
function quote(i,d=s.day+1){
 const rates=i%2?[1,2]:[2,1]
 const rows=[[12,28,112],[2,1,8+4*has(6)],[1,1,5+3*has(7)],[...rates,cap()-demand(i,d)]]
 return {i,rates,base:[2,3,4,5],m:rows.map(([a,b,c],k)=>[a,b,...[0,1,2,3].map(j=>+(j===k)),c])}
}
function amounts(q){
 return Array.from({length:6},(_,j)=>q.m[q.base.indexOf(j)]?.[6]||0)
}
function move(q,j){
 if(q.base.includes(j))return
 let k=-1,t=Infinity
 q.m.forEach((r,i)=>{if(r[j]>1e-8&&r[6]/r[j]<t){k=i;t=r[6]/r[j]}})
 if(k<0)return
 const p=q.m[k].map(x=>x/q.m[k][j]),base=q.base.slice()
 base[k]=j
 return {...q,base,m:q.m.map((r,i)=>i===k?p:r.map((x,h)=>x-r[j]*p[h]))}
}
function impact(q){
 const [x,y]=amounts(q)
 return {cost:Math.round(12*x+28*y),reach:q.rates[0]*x+q.rates[1]*y}
}
function adBest(q,unit,seen=new Set()){
 const id=q.base.join()
 if(seen.has(id))return 0
 seen.add(id)
 let result=impact(q).reach*unit-impact(q).cost
 for(let j=0;j<6;j++){
 const next=move(q,j)
 if(next)result=Math.max(result,adBest(next,unit,seen))
 }
 return Math.round(result)
}
