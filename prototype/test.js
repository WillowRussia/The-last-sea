"use strict";
const assert=require("node:assert/strict");const makeEngine=require("./game.js"),E=makeEngine(),feedback=makeEngine.feedback;
let checks=0,wins=0;for(let seed=1;seed<=20;seed++){let s=E.initial(seed);for(let week=1;week<=8;week++){s={...s,week,decision:E.incident({...s,week})?.choices[0].id||null,estimates:{}};const all=E.catalog(s).map(f=>f.id),slots=E.candidates(s,all),ids=E.bellman(slots).ids,p=slots.filter(t=>ids.includes(t.id)),owned=[...new Set(p.map(t=>t.film))];if(E.licenseCost(s,owned)+E.overhead(s)>s.cash)break;const o=E.adOptions(s,p),lim=E.adLimits(s,owned,o),problem=E.adLinear(o,lim),sol=E.simplex(problem);assert(E.feasible(o,lim,sol.x));assert(problem.A.every((r,i)=>r.reduce((n,v,j)=>n+v*sol.x[j],0)<=problem.b[i]+1e-6));const r=E.runWeek(s,owned,p,o,sol.x),f=feedback(E,s,owned,r);assert(r.shows.every(t=>t.visitors<=s.capacity&&t.segments.reduce((a,b)=>a+b,0)===t.visitors&&t.orders.reduce((a,b)=>a+b.extra,0)===t.extra));assert(Math.abs(r.cash-s.cash-r.profit)<1e-7);assert.deepEqual(r,E.runWeek(s,owned,p,o,sol.x));assert.equal(new Set(f.reviews.map(v=>v.quote)).size,f.reviews.length);s=E.remember({...s,cash:r.cash,rep:r.rep},r);if(week===1)s=E.buyImprovement(s,"upgraded")||s;if(week===3)s=E.buyImprovement(s,"buffet")||s;checks++}if(E.won(s))wins++}assert(wins>=10);console.log({checks,wins});
const example=E.simplex({n:2,A:[[2,1],[1,2],[1,0],[0,1]],b:[8,8,4,4],c:[120,100]});assert(Math.abs(example.value-586.6666666667)<1e-6);
for(let week=1;week<=8;week++){const s={...E.initial(),week},all=E.catalog(s).map(f=>f.id),slots=E.candidates(s,all);let max=0;for(let mask=0;mask<2**slots.length;mask++){const p=slots.filter((_,i)=>mask&(1<<i));if(E.validSchedule(p))max=Math.max(max,p.reduce((a,b)=>a+b.value,0))}assert.equal(E.bellman(slots).value,max)}

const testState={...E.initial(5),week:3},testOwned=E.catalog(testState).map(f=>f.id),testPick=E.candidates(testState,testOwned).slice(0,1),testOpts=E.adOptions(testState,testPick),edited={...testState,estimates:{[testPick[0].id]:{demand:1},[testOpts[0].id]:{rate:15}}},editedPick=E.candidates(edited,testOwned).slice(0,1);assert.equal(E.runWeek(testState,testOwned,testPick,testOpts,[1,1,0,0]).profit,E.runWeek(edited,testOwned,editedPick,E.adOptions(edited,editedPick),[1,1,0,0]).profit);const covered=new Set();for(let seed=1;seed<=400;seed++){const s={...E.initial(seed),week:3},inc=E.incident(s);covered.add(inc.id);assert.equal(E.overhead({...s,decision:inc.choices[1].id})-E.overhead(s),inc.choices[1].cost)}assert.equal(covered.size,12);console.log("All incident types and independent estimates verified");

const archived=E.initial(5),archiveOwned=E.catalog(archived).map(f=>f.id),archiveShow=E.candidates(archived,archiveOwned)[0],archiveOptions=E.adOptions(archived,[archiveShow]);assert.equal(archiveShow.demand,E.oldDemand(archiveShow,archiveShow.start));assert(archiveOptions.every(t=>t.rate===E.oldAdRate(archiveShow,E.channels.find(c=>c.id===t.channel))));const observed={...archived,observations:[{film:archiveShow.film,genre:archiveShow.genre,start:archiveShow.start,base:18,capacity:40,price:45,week:1},{channel:archiveOptions[0].channel,genre:archiveShow.genre,response:9,week:1}]},observedShow=E.candidates(observed,archiveOwned).find(t=>t.id===archiveShow.id);assert.equal(observedShow.demand,18);assert.equal(E.adOptions(observed,[observedShow])[0].rate,9);console.log("Archive and observation sources verified");

for(let seed=1;seed<=200;seed++){
 const s=E.initial(seed),ids=Array.from({length:36},(_,i)=>E.incident({...s,week:i+3}).id);
 assert.equal(new Set(ids.slice(0,6)).size,6);
 for(let i=0;i<36;i+=12)assert.equal(new Set(ids.slice(i,i+12)).size,12);
 assert(ids.every((id,i)=>i===0||id!==ids[i-1]));
 assert.deepEqual(ids,Array.from({length:36},(_,i)=>E.incident({...s,week:i+3}).id));
}
const legacy={...E.initial(8),week:5,decision:"ignore"};delete legacy.incidentDeckVersion;
const migrated=E.migrateIncidents(legacy,[{incident:"Конкурент по соседству"},{incident:"Письмо от киномеханика"}],0);
const before=new Set(migrated.incidentAnchor.used);
for(let week=6;week<=8;week++){const id=E.incident({...migrated,week}).id;assert(!before.has(id));before.add(id)}
assert.equal(E.incident(migrated).id,migrated.incidentAnchor.id);
console.log("200 event sequences, no repeats, legacy migration verified");
