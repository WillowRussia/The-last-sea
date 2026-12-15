"use strict";
function makeEngine(){
 const EPS=1e-8, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const films=[
 {id:"l",name:"Последний рейс",genre:"Приключения",color:"#977849",cost:420,duration:2},
 {id:"s",name:"Город теней",genre:"Триллер",color:"#6b6487",cost:350,duration:3},
 {id:"m",name:"Летние истории",genre:"Комедия",color:"#547d77",cost:300,duration:2},
 {id:"o",name:"За горизонтом",genre:"Фантастика",color:"#537b9e",cost:450,duration:2}, {id:"f",name:"Маленькие чудеса",genre:"Семейный",color:"#8c7160",cost:390,duration:2}, {id:"d",name:"Огни города",genre:"Драма",color:"#8b586b",cost:460,duration:3}, {id:"k",name:"Космическая станция",genre:"Фантастика",color:"#445c83",cost:530,duration:3}
 ];
 const weekSlots=[
 [["l",12,22,6,2,1],["s",13,35,3,1,2],["m",14,19,7,1,2],["l",16,29,4,2,1],["m",18,16,8,1,2]],
 [["m",12,14,8,1,2],["o",13,32,3,2,1],["s",14,26,6,1,2],["l",16,30,5,2,1],["m",17,27,6,1,2],["o",18,35,4,2,1],["s",19,25,7,1,2]]
 ];
 const PRICE=45, SERVICE=200, OVERHEAD=1050, UNIT=30, STAFF=8, ADLIMIT=240, UPGRADE=1050, BUFFET=1250, TARGET=15000, REPTARGET=60, WEEKS=8;
 const initial=(seed=20261215)=>({week:1,cash:5000,rep:35,capacity:40,upgraded:false,buffet:false,price:45,special:false,free:false,seed,observations:[],estimates:{}});
 function event(state){const types=[{name:"Возвращение кинотеатра",genre:"",bonus:0},{name:"Сарафанное радио",genre:"Фантастика",bonus:3},{name:"Семейные выходные",genre:"Семейный",bonus:7},{name:"Вечер триллеров",genre:"Триллер",bonus:7},{name:"Неделя комедий",genre:"Комедия",bonus:7},{name:"Фестиваль фантастики",genre:"Фантастика",bonus:8},{name:"Дождливые дни",genre:"",bonus:4},{name:"Последний шанс",genre:"Драма",bonus:6}];return types[(state.week-1)%types.length]}
 function catalog(state){if(state.week===1)return films.slice(0,3);if(state.week===2)return films.slice(0,4);return films.filter((f,i)=>f.genre===event(state).genre||i===0||i===2||((i+state.week)%3!==0)).map(f=>({...f,cost:f.cost+Math.max(0,state.week-2)%3*40}));}
 const licenseCost=(state,owned)=>catalog(state).filter(f=>owned.includes(f.id)).reduce((n,f)=>n+f.cost,0);
 const ticket=state=>state.price||PRICE;
 const perVisitor=state=>ticket(state)+(state.buffet?8:0);
 const overhead=state=>OVERHEAD+(state.week>=3?700:0)+(state.week>=5?400:0)+(state.special?180:0);
 function scenario(state){if(state.week<=2)return weekSlots[state.week-1];const list=catalog(state),ev=event(state);let rnd=(state.seed+state.week*9301)>>>0;const rand=n=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return (rnd>>>8)%n};const rows=[];for(let i=0;i<9;i++){const start=12+i,eligible=list.filter(f=>start+f.duration<=22);const f=eligible[rand(eligible.length)];const base=15+rand(18)+(f.genre===ev.genre||!ev.genre?ev.bonus:0)+(start>=17?3:0);rows.push([f.id,start,base,3+rand(6),1+rand(2),1+rand(2)])}for(const f of list){if(!rows.some(r=>r[0]===f.id))rows.push([f.id,14+rand(5),18+rand(12)+(f.genre===ev.genre?ev.bonus:0),4+rand(4),1+rand(2),1+rand(2)])}return rows;}
 function estimate(state,f,start,id,base,rate){
 const user=state.estimates?.[id]||{};
 if(state.week<=2)return {demand:base,rate};
 const history=state.observations||[],same=history.filter(h=>h.film===f.id),genre=history.filter(h=>h.genre===f.genre),near=arr=>arr.filter(h=>Math.abs(h.start-start)<=2),samples=near(same).length?near(same):same.length?same:near(genre).length?near(genre):genre;
 const recent=samples.slice(-4),avg=recent.length?recent.reduce((n,h)=>n+h.base*(state.capacity/h.capacity)*.85+h.base*.15+(h.price-(state.price||45))*.55,0)/recent.length:state.capacity*.5;
 const observed=(same.length?same:genre).filter(h=>Number.isFinite(h.response)).slice(-4),avgRate=observed.length?observed.reduce((n,h)=>n+h.response,0)/observed.length:4;
 return {demand:Math.max(0,Math.min(state.capacity,user.demand??Math.round(avg))),rate:Math.max(1,Math.min(12,user.rate??Math.round(avgRate)))};
}
 function candidates(state,owned){
  return scenario(state).map(([film,start,base,rate,money,hours],i)=>{
    const f=catalog(state).find(x=>x.id===film), demand=clamp(base+Math.floor((state.rep-35)/7)+(state.upgraded?2:0)+(state.special&&f.genre===event(state).genre?5:0)-Math.round((ticket(state)-45)*.55),0,state.capacity);
    const id=`${state.week}-${i}`,expected=estimate(state,f,start,id,demand,rate),cap=(ADLIMIT+(state.week>=5?60:0))/(money*UNIT);return {...f,id,film,start,end:start+f.duration,demand:expected.demand,rate:expected.rate,actualBase:demand,actualRate:rate,baseLow:Math.max(0,demand-4),baseHigh:Math.min(state.capacity,demand+4),rateLow:Math.max(1,rate-2),rateHigh:rate+2,money,hours,cap,planCap:Math.max(0,(state.capacity-expected.demand)/expected.rate),unitValue:perVisitor(state),value:expected.demand*perVisitor(state)-SERVICE};
  }).filter(s=>owned.includes(s.film)).sort((a,b)=>a.end-b.end||a.start-b.start);
 }
 const compatible=(a,b)=>a.end<=b.start||b.end<=a.start;
 const validSchedule=s=>s.every((a,i)=>s.slice(i+1).every(b=>compatible(a,b)));
 function bellmanRows(slots,boost={}){
   return slots.map((s,i)=>({s,p:slots.slice(0,i).reduce((p,t,k)=>t.end<=s.start?k+1:p,0),v:s.value+(boost[s.id]||0)}));
 }
 function bellman(slots,boost={}){
   const rows=bellmanRows(slots,boost),f=[0],plans=[[]];
   rows.forEach(({s,p,v},i)=>{const a=f[i],b=f[p]+v;f.push(Math.max(a,b));plans.push(b>a?[...plans[p],s.id]:[...plans[i]])});
   return {value:f.at(-1),ids:plans.at(-1),f};
 }
 function limits(state,owned,slots){
   return {money:Math.min(ADLIMIT+(state.week>=5?60:0),Math.max(0,state.cash-licenseCost(state,owned)-overhead(state)))/UNIT,hours:STAFF+(state.week>=5?2:0),caps:slots.map(s=>s.cap)};
 }
 function linear(slots,lim){
   const n=slots.length,A=[slots.map(s=>s.money),slots.map(s=>s.hours),...slots.map((s,i)=>slots.map((_,j)=>i===j?1:0))],b=[lim.money,lim.hours,...lim.caps.map((v,i)=>Math.min(v,slots[i].planCap))],c=slots.map(s=>s.rate*s.unitValue-UNIT*s.money);
   return {n,A,b,c};
 }
 function tableau({n,A,b,c}){
   const m=A.length,mat=A.map((row,i)=>[...row,...Array.from({length:m},(_,j)=>i===j?1:0),b[i]]);
   mat.push([...c.map(v=>-v),...Array(m).fill(0),0]);return {n,m,mat,basis:Array.from({length:m},(_,i)=>n+i)};
 }
 function ratios(t,col){
  if(col<0||col>=t.n+t.m||t.basis.includes(col))return [];
  return t.mat.slice(0,t.m).map((r,i)=>({i,ratio:r[col]>EPS?Math.max(0,r.at(-1))/r[col]:Infinity})).filter(x=>Number.isFinite(x.ratio));
 }
 function pivot(t,col,row){
  const rr=ratios(t,col); if(!rr.length||!rr.some(x=>x.i===row&&x.ratio<=Math.min(...rr.map(z=>z.ratio))+EPS))return null;
  const mat=t.mat.map(r=>r.slice()),p=mat[row][col];mat[row]=mat[row].map(x=>x/p);
  for(let i=0;i<mat.length;i++)if(i!==row){const k=mat[i][col];mat[i]=mat[i].map((x,j)=>Math.abs(x-k*mat[row][j])<EPS?0:x-k*mat[row][j])}
  const basis=t.basis.slice();basis[row]=col;return {...t,mat,basis};
 }
 function solution(t){const x=Array(t.n).fill(0);t.basis.forEach((v,i)=>{if(v<t.n)x[v]=Math.max(0,t.mat[i].at(-1))});return x}
 function simplex(problem){let t=tableau(problem);for(let k=0;k<200;k++){const col=t.mat.at(-1).slice(0,-1).findIndex(v=>v<-EPS);if(col===-1)return {x:solution(t),value:t.mat.at(-1).at(-1)};const rr=ratios(t,col).sort((a,b)=>a.ratio-b.ratio||t.basis[a.i]-t.basis[b.i]);if(!rr.length)throw Error("unbounded");t=pivot(t,col,rr[0].i)}throw Error("iteration limit")}
 function feasible(slots,lim,x){return x.length===slots.length&&x.every((v,i)=>Number.isFinite(v)&&v>=-EPS&&v<=lim.caps[i]+EPS)&&slots.reduce((s,r,i)=>s+r.money*x[i],0)<=lim.money+EPS&&slots.reduce((s,r,i)=>s+r.hours*x[i],0)<=lim.hours+EPS}
 function drawInt(seed,key,low,high){
 let h=(seed>>>0)^0x9e3779b9;for(const c of key){h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;}h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h=(h^(h>>>16))>>>0;return low+Math.floor(h/4294967296*(high-low+1));
}
 function calculate(state,owned,slots,x){
   if(!validSchedule(slots)||!feasible(slots,limits(state,owned,slots),x))throw Error("invalid plan");
   const shows=slots.map((s,i)=>{
     const demand=drawInt(state.seed,s.id+":base",s.baseLow,s.baseHigh),response=drawInt(state.seed,s.id+":ad",s.rateLow,s.rateHigh),potentialExtra=Math.round(response*x[i]),extra=Math.min(state.capacity-demand,potentialExtra),visitors=demand+extra,ad=x[i]*s.money*UNIT;
     return {...s,demand,extra,potentialExtra,packages:x[i],visitors,ad,revenue:visitors*ticket(state),buffet:state.buffet?visitors*8:0,margin:visitors*perVisitor(state)-SERVICE-ad};
   });
   const licenses=licenseCost(state,owned),revenue=shows.reduce((n,s)=>n+s.revenue,0),buffet=shows.reduce((n,s)=>n+s.buffet,0),ads=shows.reduce((n,s)=>n+s.ad,0),service=shows.length*SERVICE,fixed=overhead(state),profit=revenue+buffet-ads-service-licenses-fixed;
   const attendance=shows.reduce((n,s)=>n+s.visitors,0),avg=shows.length?attendance/(shows.length*state.capacity):0;
   const rawRep=shows.length?Math.round((avg-.5)*12)+Math.min(3,shows.length)-(ticket(state)===55?2:0):-5,rep=clamp(state.rep+rawRep,0,100),repChange=rep-state.rep;
   return {shows,licenses,revenue,buffet,ads,service,fixed,profit,cash:state.cash+profit,rep,repChange,avg,attendance};
 }
 function remember(state,r){const observations=[...(state.observations||[]),...r.shows.map(s=>({film:s.film,genre:s.genre,start:s.start,base:s.demand,capacity:state.capacity,price:ticket(state),response:s.packages>=1&&s.visitors<state.capacity?s.extra/s.packages:null}))].slice(-60);return {...state,observations};}
 function upgrade(s){if(s.upgraded||s.cash<UPGRADE)return null;return {...s,upgraded:true,capacity:s.capacity+12,cash:s.cash-UPGRADE}}
 function buyBuffet(s){return s.buffet||s.cash<BUFFET?null:{...s,buffet:true,cash:s.cash-BUFFET}}
 return {films,PRICE,SERVICE,OVERHEAD,UNIT,STAFF,ADLIMIT,UPGRADE,BUFFET,TARGET,REPTARGET,WEEKS,initial,catalog,event,licenseCost,ticket,perVisitor,overhead,candidates,compatible,validSchedule,bellmanRows,bellman,limits,linear,tableau,ratios,pivot,solution,simplex,feasible,calculate,remember,upgrade,buyBuffet};
}
function feedback(E,state,owned,r){
 const cap=state.capacity,all=E.candidates(state,E.catalog(state).map(f=>f.id)),time=s=>`${s.start}:00`,money=n=>Number(n.toFixed(2)).toLocaleString("ru-RU")+" ₽",reviews=[],notes=[],shows=r.shows,played=new Set(shows.map(s=>s.id)),kinds=new Set();
 const pick=(options,i)=>options[(state.week+i)%options.length];
 const add=(s,kind,stars,quote,person)=>{reviews.push({kind,stars,film:s.name,time:time(s),quote,person});kinds.add(kind)};
 const missed=all.filter(s=>!played.has(s.id)&&s.actualBase>=Math.ceil(cap*.65)).sort((a,b)=>b.demand-a.demand||b.start-a.start)[0];
 if(missed){const licensed=owned.includes(missed.film),same=shows.some(t=>t.film===missed.film);add(missed,"schedule",2,!licensed?`Давно ждали «${missed.name}». Обидно, что его нет в программе.`:same?`В ${time(missed)} мы могли прийти всей компанией, но «${missed.name}» тогда не показывали.`:`Заглянули в афишу в поисках «${missed.name}». На ${time(missed)} сеанса так и не нашли.`,"Зритель без билета")}
 shows.forEach((s,i)=>{
  const fill=s.visitors/cap,ad=s.extra>0,net=s.extra*E.perVisitor(state)-s.ad;
  if(s.visitors===cap&&!kinds.has("full"))add(s,"full",5,pick(["Еле успели взять последние билеты. Весь зал аплодировал!","Давно не видела столько людей в нашем кинотеатре. Как в старые времена!"],i),"Постоянный зритель");
  else if(ad&&!kinds.has("ad"))add(s,"ad",fill>=.75?5:4,pick([`Увидела афишу «${s.name}» и позвала подруг. Хорошо, что узнала заранее.`,`Попалась реклама «${s.name}» по дороге домой — решили зайти.`],i),"Новый зритель");
  else if(fill<.55&&!kinds.has("quiet"))add(s,"quiet",3,s.ad===0?`О «${s.name}» почти нигде не слышал. В зале оказалось совсем тихо.`:`Пришли на «${s.name}», а соседние ряды почти пустые.`,"Посетитель");
  else if(s.start>=16&&!kinds.has("evening"))add(s,"evening",fill>=.7?5:4,`После работы как раз успели на «${s.name}». Удобное время!`,"Зритель после работы");
  else if(state.buffet&&!kinds.has("buffet"))add(s,"buffet",5,"Теперь можно взять попкорн и не бежать в магазин перед фильмом.","Гость буфета");
  else if(state.upgraded&&!kinds.has("chairs"))add(s,"chairs",5,"Наконец-то кресла удобные. Можно спокойно досмотреть длинный фильм.","Постоянный зритель");
  else if(E.ticket(state)===55&&!kinds.has("price"))add(s,"price",3,"Фильм понравился, но с новой ценой не получится ходить каждую неделю.","Студент");
  else {const lines={"Комедия":"Хорошо посмеялись всей компанией, настроение поднялось.","Триллер":"Держал в напряжении до самых титров.","Приключения":"Приятно выбраться из дома на такое приключение.","Фантастика":"Люблю фантастику, спасибо за эту премьеру.","Семейный":"Дети обсуждали фильм всю дорогу домой.","Драма":"После фильма ещё долго обсуждали историю."};add(s,"genre",fill>=.75?5:4,`${lines[s.genre]||"Хороший вечер в кино."} «${s.name}» — ${time(s)}.`,"Гость кинотеатра")}
  if(s.ad>0&&net<=0)notes.push(`На «${s.name}» (${time(s)}) рекламу оплатили, но касса получила от новых билетов лишь ${money(s.extra*E.ticket(state))} при расходах ${money(s.ad)}.`);
 });
 const used=shows.reduce((n,s)=>n+s.duration,0),idle=10-used;
 notes.unshift(idle>=3?`Пока зал пустовал (${idle} ч), кассир всё равно был на смене. За неделю на содержание ушло ${money(r.fixed)}.`:`Зал работал ${used} ч из 10. Уборщики готовили кресла к следующему сеансу.`);
 const unused=E.catalog(state).filter(f=>owned.includes(f.id)&&!shows.some(s=>s.film===f.id));
 if(unused.length)notes.push(`Прокатчики прислали счёт на ${money(unused.reduce((n,f)=>n+f.cost,0))} за ${unused.map(f=>`«${f.name}»`).join(", ")}. Эти фильмы так и остались за рамками афиши.`);
 const adExtra=shows.reduce((n,s)=>n+s.extra,0),adNet=adExtra*E.perVisitor(state)-r.ads;
 if(r.ads>0){const strongest=shows.filter(s=>s.ad>0).sort((a,b)=>b.extra/Math.max(b.ad,.01)-a.extra/Math.max(a.ad,.01))[0],weakest=shows.filter(s=>s.ad>0&&s!==strongest).sort((a,b)=>a.extra/Math.max(a.ad,.01)-b.extra/Math.max(b.ad,.01))[0];notes.push(`После рекламной кампании на кассу пришло ещё ${adExtra} зрителей. ${strongest?`На «${strongest.name}» (${time(strongest)}) расходы ${money(strongest.ad)} привели ${strongest.extra} зрителей.`:""} ${weakest?`А на «${weakest.name}» (${time(weakest)}) — ${weakest.extra} зрителей при ${money(weakest.ad)}.`:""}`)}
 else notes.push("На этой неделе новых рекламных объявлений не размещали. Зрители пришли по обычной афише.");
 if(shows.some(s=>s.visitors===cap))notes.push("Кассир переворачивал табличку «Билетов нет». В нынешнем зале свободных мест уже не было.");
 const lost=shows.filter(s=>s.potentialExtra>s.extra);if(lost.length)notes.push(`На ${lost.map(s=>`«${s.name}» (${time(s)})`).join(", ")} реклама заинтересовала больше людей, чем было мест. Кассир не смог продать ещё ${lost.reduce((n,s)=>n+s.potentialExtra-s.extra,0)} билетов, а объявления уже оплачены.`);
 if(shows.some(s=>s.visitors/cap<.5))notes.push("После некоторых показов оставались пустыми целые ряды. Расходы на сеанс при этом не уменьшились.");
 if(state.buffet)notes.push(`В буфете после показов осталось ${money(r.buffet)} чистого дохода.`);
 notes.push(r.repChange>0?"Соседи стали чаще заглядывать в кинотеатр. Похоже, район снова привыкает к нашей афише.":r.repChange<0?"Знакомые лица стали появляться реже. Надо вернуть доверие зрителей.":"Посетители пока не изменили своего отношения к залу.");
 return {reviews,notes,used,idle,adExtra,adNet};
}
 function boot(){
 const E=makeEngine(),$=id=>document.getElementById(id),root=$("game"),fmt=n=>Math.round(n).toLocaleString("ru-RU")+" ₽",num=n=>Number(n.toFixed(2)).toLocaleString("ru-RU"),time=n=>`${n}:00`;
 let state,owned,selected,ads,phase,report,help,dp,tab,enter,notice,boost,previous,archive,learnedDP,learnedLP,lpMoves,demo; const saveKey="last-sea-campaign-v1";
 const stageNames=["Лицензии","Афиша","Реклама","Итоги","Развитие"];
 function reset(){state=E.initial(Math.floor(Math.random()*4294967296));owned=[];selected=[];ads={};phase=0;report=null;help=true;dp=null;tab=null;enter=null;notice="";boost={};previous=null;archive=[];learnedDP=false;learnedLP=false;lpMoves=0;demo=null;render()}
 const slots=()=>E.candidates(state,owned),chosen=()=>slots().filter(s=>selected.includes(s.id)).sort((a,b)=>a.start-b.start),licCost=()=>E.catalog(state).filter(f=>owned.includes(f.id)).reduce((n,f)=>n+f.cost,0);
 const amounts=()=>chosen().map(s=>ads[s.id]??0);
 const btn=(label,action,cls="",disabled=false)=>`<button class="${cls}" data-action="${action}" ${disabled?"disabled":""}>${label}</button>`;
 const note=t=>`<div class="notice">${t}</div>`;
 const guide=(title,body,action="")=>`<aside class="guide"><div class="guide-avatar" aria-hidden="true">А</div><div><small>АННА · АДМИНИСТРАТОР ${state.week<=2?"· ОБУЧЕНИЕ":""}</small><h3>${title}</h3><div>${body}</div>${action?`<div class="guide-actions">${action}</div>`:""}</div></aside>`;
 const training=()=>state.week<=2&&help;
 const guidance=(title,body,action="")=>training()?guide(title,body,action):"";
 const mini=(label,value)=>`<div class="metric"><small>${label}</small><strong>${value}</strong></div>`;
 const check=(id)=>selected.includes(id);
 const selectedNames=()=>chosen().map(s=>`${s.name} ${time(s.start)}`).join(" · ");
 function invalidate(keepPrevious=false){ads={};boost={};tab=null;enter=null;dp=null;if(!keepPrevious)previous=null}
 function changeSchedule(ids){if(ids.slice().sort().join()!==selected.slice().sort().join()){selected=ids;invalidate(true)}}
 function seats(vis,cap){return `<div class="seats" role="img" aria-label="Занято ${vis} из ${cap} мест">${Array.from({length:Math.min(cap,52)},(_,i)=>`<i class="${i<vis?"full":""}"></i>`).join("")}</div>`}
 function header(){
  const cash=phase<=2?state.cash:report?.cash??state.cash,rep=phase<=2?state.rep:report?.rep??state.rep;
  $("week").textContent=phase===5?"Финал":state.free?`Свободная игра · неделя ${state.week}`:`Неделя ${state.week} из ${E.WEEKS}`;
  $("stats").innerHTML=mini("Касса",fmt(phase===4||phase===5?state.cash:cash))+mini("Репутация",`${phase===4||phase===5?state.rep:rep}/100`)+mini("Зал",`${state.capacity} мест`)+mini("Цель кампании",`${fmt(E.TARGET)} · репутация ${E.REPTARGET} · ${Number(state.upgraded)+Number(state.buffet)}/2 улучшения`);
  $("steps").innerHTML=stageNames.map((x,i)=>`<span class="${phase===i?"active":phase>i?"done":""}">${i+1}. ${x}</span>`).join("");
  $("message").textContent=notice;
 }
 function render(){
  const oldPhase=root.dataset.phase;
  header();
  if(phase===0)licences();
  if(phase===1)schedule();
  if(phase===2)advertising();
  if(phase===3)results();
  if(phase===4)development();
  if(phase===5)ending();
  if(phase===6)menu();
  root.dataset.phase=String(phase);
  if(oldPhase!==undefined&&oldPhase!==String(phase)&&typeof window!=="undefined")window.scrollTo(0,0);
  if(phase!==6)save();
 }
 function licences(){
  const last=state.week>1?archive.at(-1)?.feedback:null;
  root.innerHTML=`<div class="section-title"><div><small>ПРОКАТЧИК</small><h2>${state.week===1?"Откроем кинотеатр снова":"Новая афиша, новые зрители"}</h2></div><div class="tag">Аренда и расходы недели: ${fmt(E.overhead(state))}</div></div><p>${state.week===1?"Кинотеатр на грани закрытия. За восемь недель накопи 15 000 ₽, доведи репутацию до 60 и купи два улучшения.":"Спрос и предложения прокатчиков меняются каждую неделю. Следи за расходами на содержание: с третьей недели заканчивается льготная аренда, а с пятой растут расходы на персонал."}</p>${last?`<details class="last-week"><summary>Записки и отзывы с прошлой недели</summary>${last.reviews.slice(0,4).map(v=>`<p>«${v.quote}» <small>— ${v.film}, ${v.time}</small></p>`).join("")}${last.notes.map(n=>`<p class="muted">${n}</p>`).join("")}</details>`:""}${guidance("Начнём с фильмов",`<p>Нажми на карточку, чтобы купить лицензию. Она даёт право показывать фильм несколько раз за неделю. Повторное нажатие отменяет выбор. Один билет стоит ${E.ticket(state)} ₽; аренда и расходы недели — ${fmt(E.overhead(state))}.</p><p>${owned.length===0?"Для знакомства с расписанием попробуй выбрать два или три фильма разных жанров. Покупать все необязательно.":owned.length===1?"Один фильм выбран. Добавь ещё один, чтобы появились альтернативные сеансы, или переходи дальше.":"Отлично, теперь у тебя есть выбор сеансов. Нажми «Составить афишу»."}</p>`)}<div class="panel2 week-event"><small>СОБЫТИЕ НЕДЕЛИ</small><h3>${E.event(state).name}</h3><p>${E.event(state).genre?`Зрители особенно интересуются жанром: ${E.event(state).genre.toLowerCase()}.`:"Обычная неделя: спрос зависит от времени и репутации."}</p>${state.week>=3?`<div class="small-row">Цена билета: ${[35,45,55].map(p=>btn(fmt(p),"price:"+p,state.price===p?"primary":"quiet")).join("")}</div><small>Дешевле — больше зрителей; дороже — больше выручка с билета, но меньше спрос и возможное снижение репутации.</small>`:""}${state.week>=5&&E.event(state).genre?`<div class="small-row">${btn(state.special?"Отменить тематическую программу":"Организовать тематическую программу · 180 ₽","special",state.special?"primary":"quiet")}</div><small>Дополнительный спрос на фильмы недели; расходы оплачиваются вместе с арендой.</small>`:""}</div><div class="films">${E.catalog(state).map(f=>`<button class="film ${owned.includes(f.id)?"picked":""}" data-action="buy:${f.id}" style="--poster:${f.color}" aria-pressed="${owned.includes(f.id)}"><span class="poster">◈<small>${f.genre}</small></span><strong>${f.name}</strong><span>${f.duration} ч с уборкой · ${fmt(f.cost)}</span><b>${owned.includes(f.id)?"В афише ✓":"Купить лицензию"}</b></button>`).join("")}</div><div class="bottom"><span>Лицензии: <b>${fmt(licCost())}</b> · останется ${fmt(state.cash-licCost())}</span><div class="small-row">${btn("Оставить кинотеатр закрытым на неделю","skipWeek","quiet")}${btn("Составить афишу →","schedule","primary",!owned.length)}</div></div>`;
 }
 function journal(){
 const past=archive.slice(-3);if(!past.length)return "";
 return `<details class="last-week"><summary>Журнал кинотеатра · отзывы и прошлые продажи</summary>${past.map((r,i)=>`<div class="history-week"><b>Неделя ${state.week-past.length+i}</b><p>Прибыль: ${fmt(r.profit)} · зрителей: ${r.attendance}</p>${r.shows.map(s=>`<div class="receipt-row"><span>${s.name} · ${time(s.start)}</span><span>${s.visitors} билетов · реклама ${fmt(s.ad)} · пришло благодаря ей +${s.extra}</span></div>`).join("")}${(r.feedback?.reviews||[]).map(v=>`<p>«${v.quote}» <small>— ${v.person||"Зритель"}</small></p>`).join("")}${(r.feedback?.notes||[]).map(n=>`<p class="muted">${n}</p>`).join("")}</div>`).join("")}</details>`;
}
 function estimatesPanel(list,mode){
 if(state.week<=2)return `<p class="muted">Рабочие оценки — середины учебных диапазонов, а не гарантированные продажи.</p>`;
 return `<details class="estimate-panel"><summary>Мои оценки для расчёта (не прогноз игры)</summary><p>Возьми за основу прошлые продажи из журнала. Для незнакомого фильма начальная оценка нейтральная. Измени её, если отзывы или события недели дают основания. Эти числа не меняют реальную посещаемость.</p>${list.map(s=>`<div class="receipt-row"><span>${s.name} · ${time(s.start)}</span><span>${mode==="dp"?`${btn("−","estimate:demand:"+s.id+":-","quiet")} ${s.demand} зр. ${btn("+","estimate:demand:"+s.id+":+","quiet")}`:`${btn("−","estimate:rate:"+s.id+":-","quiet")} ${s.rate} зр./пакет ${btn("+","estimate:rate:"+s.id+":+","quiet")}`}</span></div>`).join("")}</details>`;
}
 function schedule(){
  const all=slots(),picks=chosen();
  root.innerHTML=`<div class="section-title"><div><small>КАБИНЕТ ДИРЕКТОРА</small><h2>Составь афишу</h2></div>${btn("Изменить лицензии","licenses","quiet")}</div><p>Зал один. Выбирай сеансы так, чтобы они не накладывались. ${state.week<=2?"Диапазон показывает возможную посещаемость, но не обещает точный результат.":"Ориентируйся на отзывы, прошлую афишу и интересы зрителей на этой неделе."}</p>${journal()}${guidance("Как выбрать выгодные сеансы?",`<p>Нажми на строку фильма, чтобы поставить его на афишу. Нажми повторно, чтобы убрать. Серый сеанс пересекается с уже выбранным.</p><p>Справа указан диапазон возможных продаж без рекламы. Расходы на проведение одного показа — ${fmt(E.SERVICE)}. В планировщике можно сравнить приблизительные доходы, но итог узнаешь только после показов.</p><p>Не всегда выгодно брать один самый прибыльный показ: два коротких могут принести больше. ${learnedDP?"Ты уже попробовал планировщик. Можешь изменить афишу вручную.":"Давай сравним варианты вместе с планировщиком Беллмана."}</p>`,btn(learnedDP?"Повторить обучение Беллману":"Научиться составлять афишу →","teachDP","primary"))}${previous?`<p class="hint">Предыдущий рекламный черновик: ${previous.names}${state.week<=2?` · оценка вклада ${fmt(previous.value)}`:""}. Можно сравнить состав афиши и изменить распределение рекламы.</p>`:""}<div id="dpTop">${dp&&training()?`<div class="lesson"><div id="dpArea"></div></div>`:""}</div><div class="timeline"><div class="hours">${Array.from({length:10},(_,i)=>`<span>${12+i}:00</span>`).join("")}</div><div class="track">${picks.map(s=>`<div class="block" style="grid-column:${s.start-11}/span ${s.duration};background:${s.color}" title="${s.name}">${s.name}</div>`).join("")}</div></div><div class="schedule-list">${all.map(s=>{const blocked=!check(s.id)&&picks.some(t=>!E.compatible(t,s));return `<button class="slot ${check(s.id)?"picked":""} ${blocked?"conflict":""}" data-action="slot:${s.id}" aria-pressed="${check(s.id)}"><span class="slot-time">${time(s.start)}–${time(s.end)}</span><span><b>${s.name}</b><small>${s.genre}${state.week<=2?` · ориентир ${s.baseLow}–${s.baseHigh} зрителей`:""}</small></span><span>${state.week<=2?`${s.baseLow}–${s.baseHigh} чел.`:s.genre===E.event(state).genre?"Тема недели":""}<small>${check(s.id)?"В афише":blocked?"Пересекается":"Свободное время"}</small></span></button>`}).join("")}</div><div class="bottom"><span>Показов: <b>${picks.length}</b> · занято ${picks.reduce((n,s)=>n+s.duration,0)} ч из 10</span>${btn("Рекламный кабинет →","ads","primary",!picks.length)}</div>${dp&&training()?"":`<details id="dpBox" ${dp?"open":""}><summary>Планировщик афиши · принцип Беллмана</summary><div id="dpArea"></div></details>`}`;
  if(dp)drawDP();
 }
 function drawDP(){
   const area=$("dpArea"),rows=dp.rows,i=dp.i,done=i===rows.length;
   const trace=dp.steps.map((x,k)=>`<div class="trace"><span>${rows[k].s.name} ${time(rows[k].s.start)}</span><b>${x.choice==="take"?"Добавлен":"Пропущен"} · ${fmt(x.value)}</b></div>`).join("");
   let inner=`<small>ПЛАНИРОВЩИК · МЕТОД БЕЛЛМАНА</small><h3>Сравниваем варианты афиши</h3>${estimatesPanel(slots(),"dp")}<p>${training()?"Мы идём по сеансам в порядке их окончания. На каждом шаге выбираем, сохранить прежний план или добавить новый фильм к сеансам, которые закончились до него. Сохраняем результат для следующих шагов.":"Сравни сохранённый план с добавлением сеанса к совместимому предыдущему плану."}</p><div class="small-row">${btn("Начать расчёт заново","dpReset","quiet")}${state.week<=2?btn(help?"Подсказки: вкл.":"Подсказки: выкл.","help","quiet"):""}</div>${trace}`;
   if(!done){const r=rows[i],skip=dp.values[i],take=dp.values[r.p]+r.v;inner+=`<div class="panel2"><small>ШАГ ${i+1}/${rows.length}</small><h3>${r.s.name} · ${time(r.s.start)}–${time(r.s.end)}</h3><div class="choice-grid"><div><span>Оставить предыдущую афишу</span><strong>${fmt(skip)}</strong>${btn("Оставить","dp:skip")}</div><div><span>Добавить этот показ к совместимому плану (${r.p?`после шага ${r.p}`:"пустая афиша"})</span><strong>${fmt(dp.values[r.p])} + ${fmt(r.v)}</strong>${btn("Добавить","dp:take")}</div></div>${help?`<p class="hint">${r.p?`Показ не пересекается с планом после шага ${r.p}.`:"До этого сеанса совместимых показов нет."} По нашим оценкам, если оставить прежнюю афишу, получим ${fmt(skip)}. Если взять этот показ, получим ${fmt(dp.values[r.p])} + ${fmt(r.v)} = ${fmt(take)}. ${take>skip?"В этом случае добавление выгоднее.":take<skip?"В этом случае прежний план выгоднее.":"Оба варианта равноценны."} Попробуй выбрать; неверный выбор не блокирует игру.</p>`:""}</div>`}
   else inner+=`<div class="panel2">${training()?`<p class="hint">Готово! Ты последовательно сравнил варианты и запомнил их результаты. Так работает динамическое программирование: не нужно заново перебирать все комбинации. Перенеси свой план на афишу и посмотри, какие сеансы выбраны.</p>`:""}<b>Твой черновик · расчётная оценка: ${fmt(dp.values.at(-1))}</b><p>${dp.plans.at(-1).map(id=>rows.find(r=>r.s.id===id).s.name+" "+time(rows.find(r=>r.s.id===id).s.start)).join(" · ")||"Пустая афиша"}</p>${btn("Перенести мою афишу","applyDP","primary")}</div>`;
   area.innerHTML=inner;
 }
 function openDP(){dp={rows:E.bellmanRows(slots(),boost),i:0,values:[0],plans:[[]],steps:[]}}
 function adData(){const s=chosen(),lim=E.limits(state,owned,s);return {s,lim,x:amounts()}}
 function adResources(s,lim,x){
 const used=s.reduce((n,t,i)=>n+t.money*x[i],0),hours=s.reduce((n,t,i)=>n+t.hours*x[i],0);
 const meter=(name,used,total,suffix)=>`<div class="metric"><small>${name}</small><strong>${num(Math.max(0,total-used))} ${suffix} осталось</strong><div class="occupancy"><span style="width:${Math.max(0,Math.min(100,total?100*used/total:0))}%"></span></div><small>Израсходовано ${num(used)} из ${num(total)} ${suffix}</small></div>`;
 return meter("Деньги на рекламу",used*E.UNIT,lim.money*E.UNIT,"₽")+meter("Время команды",hours,lim.hours,"ч");
}
 function adPreview(t,x){
 if(!Number.isFinite(x)||x<0)return "Укажи неотрицательный объём.";
 const cost=x*t.money*E.UNIT;
 const lo=Math.min(state.capacity,t.baseLow+Math.round(t.rateLow*x)),hi=Math.min(state.capacity,t.baseHigh+Math.round(t.rateHigh*x));
 return `<div class="ad-line"><span>Расход <b>${fmt(cost)}</b></span><span>Работа команды <b>${num(x*t.hours)} ч</b></span>${state.week<=2?`<span>Возможная посещаемость <b>${lo}–${hi} из ${state.capacity}</b></span>`:""}</div>${state.week<=2?`<div class="ad-seats" aria-label="Учебный диапазон ${lo}–${hi} мест"><span class="base" style="width:${100*lo/state.capacity}%"></span><span class="new" style="width:${100*(hi-lo)/state.capacity}%"></span></div><small>Это диапазон, а не обещание продаж.</small>`:""}`;
}
 function adStatus(s,lim,x){if(!E.feasible(s,lim,x))return "Рекламный заказ превышает доступные ресурсы.";const spend=s.reduce((n,t,i)=>n+t.money*E.UNIT*x[i],0),hours=s.reduce((n,t,i)=>n+t.hours*x[i],0);return `Заказано рекламы на ${fmt(spend)} · ${num(hours)} ч работы. Продажи и прибыль станут известны после показов.`}
 function advertising(){
 const {s,lim,x}=adData(),valid=E.feasible(s,lim,x);
 root.innerHTML=`<div class="section-title"><div><small>РЕКЛАМНЫЙ КАБИНЕТ</small><h2>Привлеки зрителей</h2></div>${btn("Вернуться к афише","backSchedule","quiet")}</div><p>Выбери, о каких показах рассказать городу. Рекламный пакет — оплаченная работа команды, например размещение афиш и объявлений. Продажи не гарантированы.</p>${journal()}${training()?guide("Распредели настоящий бюджет",`<p>Выбирай объём рекламы реальных сеансов ниже. Сравни стоимость пакета, часы сотрудников, примерный отклик и вместимость. Один пакет может привести разное число людей; часть рекламы может оказаться лишней, если зал заполнится. Не обязательно тратить всё. После показов увидишь, что сработало.</p><p>Планировщик помогает сравнить варианты с ограничениями денег и времени, но его расчёт — лишь ориентир.</p>`,btn("Открыть планировщик рекламы","teachLP","quiet")):""}<div id="lpTop">${tab?`<div class="lesson"><div id="lpArea"></div></div>`:""}</div><div class="resources" id="adResources">${adResources(s,lim,x)}</div><div class="ad-list">${s.map((t,i)=>`<div class="ad-card"><div class="ad-main"><b>${t.name} · ${time(t.start)}</b><small>За 1 пакет: ${fmt(t.money*E.UNIT)} · ${t.hours} ч${state.week<=2?` · ориентир ${t.rateLow}–${t.rateHigh} новых зрителей`:""}</small><div class="ad-preview" data-preview="${t.id}">${adPreview(t,x[i])}</div></div><div class="ad-control"><label>Рекламные пакеты</label><div class="stepper">${btn("−","ad:"+t.id+":-","quiet",x[i]<=0)}<input aria-label="Рекламные пакеты ${t.name} ${time(t.start)}" data-ad="${t.id}" type="number" step="any" min="0" value="${Number.isFinite(x[i])?Number(x[i].toFixed(6)):""}">${btn("+","ad:"+t.id+":+","quiet")}</div><input type="range" min="0" max="${t.cap}" step="any" data-range="${t.id}" value="${Number.isFinite(x[i])?Math.min(t.cap,x[i]):0}" aria-label="Объём рекламы ${t.name} ${time(t.start)}"></div></div>`).join("")}</div><div id="adWarning">${valid?"":note("Не хватает денег или времени команды. Уменьши объёмы рекламы.")}</div><div class="panel2"><b>Рекламный заказ</b><p id="adStatus">${adStatus(s,lim,x)}</p>${previous?`<p>Сохранённая афиша: ${previous.names}</p>`:""}</div><div class="bottom">${btn("Сохранить для сравнения и вернуться к афише","compare","quiet",!valid)}${btn("Провести показы →","run","primary",!valid)}</div>${!tab?btn("Рабочий лист · симплекс-метод","teachLP","quiet"):""}`;
 if(tab)drawLP();
}
 function variable(t,i){if(i<t.n)return "x"+(i+1);return "s"+(i-t.n+1)}
 function drawLP(){
  const area=$("lpArea"),{s}=adData(),t=tab,rr=enter===null?[]:E.ratios(t,enter),low=rr.length?Math.min(...rr.map(x=>x.ratio)):Infinity;
  const rows=["Бюджет","Часы",...s.map(v=>"Места "+time(v.start))];
  const improving=t.mat.at(-1).slice(0,-1).map((v,i)=>({v,i})).filter(z=>z.v< -1e-8&&!t.basis.includes(z.i));
  const recommended=improving.slice().sort((a,b)=>a.v-b.v)[0];
  const human=i=>i<t.n?`${s[i].name} · ${time(s[i].start)}`:`Освободить ресурс: ${rows[i-t.n]}`;
  const easy=`<div class="panel2 tutorial-lp"><small>ШАГ ${lpMoves+1} · ${enter===null?"ВЫБИРАЕМ НАПРАВЛЕНИЕ":"ИЩЕМ ОГРАНИЧЕНИЕ"}</small>${enter===null?(recommended?`<h3>Как увеличить доход?</h3><p>${training()?`У ${human(recommended.i)} (${variable(t,recommended.i)}) самый большой прирост цели на единицу — ${fmt(-recommended.v)}. Но проверь, какой ресурс закончится первым.`:"Выбери направление перераспределения ресурсов. Сравни возможный прирост и ограничения."}</p><div class="guide-actions">${improving.map(z=>btn(`${human(z.i)} (+${fmt(-z.v)})`,"enter:"+z.i,training()&&z.i===recommended.i?"primary":"quiet")).join("")}</div>`:`<h3>План больше нельзя улучшить одним симплекс-поворотом</h3><p>Все коэффициенты цели неотрицательны. Теперь можно перенести найденный план. Ты сам распределил ограниченные ресурсы.</p>`):`<h3>Что закончится первым?</h3><p>Для выбранного направления раздели остаток каждого ресурса на расход одной дополнительной единицы. Наименьшее отношение показывает, сколько ещё можно добавить, не нарушив ни одного ограничения.</p><div class="guide-actions">${rr.map(z=>btn(`${rows[z.i]}: ${num(z.ratio)}`,"pivot:"+z.i,training()&&z.ratio<=low+1e-8?"primary":"quiet")).join("")}</div>${training()?`<p class="hint">${rr.length?`Первым исчерпается ${rows[rr.find(z=>z.ratio<=low+1e-8).i]}; максимум ${num(low)} единиц по этому направлению. Выбери ограничение, чтобы пересчитать план.`:"Нет допустимого поворота."}</p>`:""}` }<p>Расчётный прирост по твоим оценкам: <b>${fmt(t.mat.at(-1).at(-1))}</b></p></div>`;
  area.innerHTML=`<small>РАБОЧИЙ ЛИСТ · СИМПЛЕКС-МЕТОД</small><h3>Улучшаем рекламный план</h3>${estimatesPanel(s,"lp")}${easy}<p>Планировщик работает с оценками, а не с будущими продажами. Начинаем с нулевой рекламы. x — объёмы пакетов, s — остатки ресурсов. Отрицательный коэффициент в строке цели показывает направление, которое может увеличить ожидаемый чистый вклад. Выбери столбец, затем строку с наименьшим допустимым отношением остатка к расходу.</p><div class="small-row">${btn("Новый лист","lpReset","quiet")}${state.week<=2?btn(help?"Подсказки: вкл.":"Подсказки: выкл.","help","quiet"):""}</div><div class="legend">${s.map((v,i)=>`x${i+1} — ${v.name} ${time(v.start)}`).join(" · ")}</div><details><summary>Математическая таблица (дополнительно)</summary><div class="scroll"><table class="simplex"><thead><tr><th>Базис</th>${Array.from({length:t.n+t.m},(_,i)=>`<th>${btn(variable(t,i),"enter:"+i,enter===i?"picked":"quiet",t.basis.includes(i))}</th>`).join("")}<th>Остаток</th>${enter===null?"":"<th>Отношение</th>"}</tr></thead><tbody>${t.mat.map((r,i)=>`<tr><th>${i===t.m?"Цель":variable(t,t.basis[i])+" · "+rows[i]}</th>${r.map((v,j)=>`<td class="${enter===j?"highlight":""}">${num(v)}</td>`).join("")}${enter===null?"":i===t.m?"<td>—</td>":`<td>${rr.some(z=>z.i===i)?btn(num(rr.find(z=>z.i===i).ratio),"pivot:"+i,"quiet"):"—"}</td>`}</tr>`).join("")}</tbody></table></div></details>${training()?`<p class="hint">${enter===null?"Сначала выбери столбец с отрицательным коэффициентом в строке цели.":Number.isFinite(low)?`Минимальное отношение: ${num(low)}. Этот ресурс исчерпается первым.`:"Нет допустимого поворота."}</p>`:""}<p>Текущий план листа: ${E.solution(t).map((v,i)=>`x${i+1}=${num(v)}`).join(" · ")}</p>${btn("Перенести текущий план","applyLP","primary")}<small class="muted"> Можно остановиться на любом допустимом базисе.</small>`;
 }
 function openLP(){const {s,lim}=adData();tab=E.tableau(E.linear(s,lim));enter=null;lpMoves=0}
 function results(){
 const r=report,f=r.feedback||feedback(E,state,owned,r);
 root.innerHTML=`<div class="section-title"><div><small>КИНОТЕАТР · ВЕЧЕР ПОСЛЕ ПОКАЗОВ</small><h2>Итоги недели ${state.week}</h2><p>${r.profit>=0?"Касса закрылась с прибылью":"Расходы превысили доходы"}</p></div><div class="tag ${r.profit<0?"bad":""}">${r.profit>=0?"+":""}${fmt(r.profit)}</div></div><div class="resources">${mini("Билеты и буфет",fmt(r.revenue+r.buffet))}${mini("Прибыль",fmt(r.profit))}${mini("Касса",fmt(r.cash))}${mini("Репутация",`${r.rep}/100 (${r.repChange>=0?"+":""}${r.repChange})`)}</div><details class="receipt"><summary>Кассовый отчёт · доходы и расходы</summary>${[["Билеты",fmt(r.revenue)],["Буфет (чистый доход)",fmt(r.buffet)],["Лицензии","−"+fmt(r.licenses)],["Реклама","−"+fmt(r.ads)],["Проведение показов","−"+fmt(r.service)],["Аренда и обязательные расходы","−"+fmt(r.fixed)],["Итого",fmt(r.profit)]].map(([l,v])=>`<div class="receipt-row"><span>${l}</span><b>${v}</b></div>`).join("")}</details><h3 class="report-heading">Посещаемость сеансов</h3><div class="reports">${r.shows.map(s=>`<article class="panel2"><div class="report-title"><b>${s.name}</b><span>${time(s.start)} · ${s.visitors}/${state.capacity}</span></div><div class="occupancy" aria-label="Заполненность ${Math.round(s.visitors/state.capacity*100)} процентов"><span style="width:${100*s.visitors/state.capacity}%"></span></div><small>${Math.round(s.visitors/state.capacity*100)}% мест занято</small>${seats(s.visitors,state.capacity)}<div class="muted">Без рекламы: ${s.demand} · благодаря рекламе: +${s.extra}</div><div class="receipt-row"><span>Вклад сеанса</span><b>${fmt(s.margin)}</b></div></article>`).join("")}</div><h3 class="report-heading">Отзывы посетителей</h3><div class="reviews">${f.reviews.map(v=>`<article class="review"><div class="review-head"><span class="stars" aria-label="${v.stars} из 5">${"★".repeat(v.stars)}${"☆".repeat(5-v.stars)}</span><small>${v.film} · ${v.time}</small></div><p>«${v.quote}»</p><div class="review-fact">${v.person}</div></article>`).join("")||"<p>Сегодня зрительских отзывов нет.</p>"}</div><div class="panel2 admin-note"><small>АННА · АДМИНИСТРАТОР</small><h3>Записка после закрытия кассы</h3>${f.notes.map(n=>`<p>${n}</p>`).join("")}</div><div class="bottom"><span>Касса после недели: <b>${fmt(r.cash)}</b></span>${btn(r.cash<0?"Завершить":"К развитию кинотеатра →","settle","primary")}</div>`;
}
 function development(){
 root.innerHTML=`<div class="section-title"><div><small>РАЗВИТИЕ КИНОТЕАТРА</small><h2>Вложи прибыль в будущее</h2></div></div><p>Улучшения действуют с будущей недели. Они необратимы и оплачиваются из кассы.</p><div class="panel2 upgrade"><div><b>Удобные кресла</b><p>${state.upgraded?"Установлены · 52 места":`40 → 52 места · ${fmt(E.UPGRADE)}. Повышают вместимость и базовый спрос.`}</p>${seats(state.capacity,state.capacity)}</div>${btn(state.upgraded?"Уже установлены":"Купить кресла","upgrade","primary",state.upgraded||state.cash<E.UPGRADE)}</div><div class="panel2 upgrade"><div><b>Буфет</b><p>${state.buffet?"Открыт. Приносит дополнительный доход с посетителей.":`Открыть буфет · ${fmt(E.BUFFET)}. Дополнительная чистая маржа 8 ₽ с каждого зрителя.`}</p></div>${btn(state.buffet?"Уже открыт":"Открыть буфет","buffet","primary",state.buffet||state.cash<E.BUFFET||state.week<3)}${state.week<3?"<small>Доступен с 3-й недели</small>":""}</div><div class="bottom"><span>Улучшения: ${Number(state.upgraded)+Number(state.buffet)}/2</span>${btn(!state.free&&state.week===E.WEEKS?"Подвести итоги →":"Следующая неделя →","next","primary")}</div>`;
}
 function ending(){
 const win=state.cash>=E.TARGET&&state.rep>=E.REPTARGET&&state.upgraded&&state.buffet;
 root.innerHTML=`<div class="section-title"><div><small>${state.free?"СВОБОДНАЯ ИГРА":"ИТОГ КАМПАНИИ"}</small><h2>${state.cash<0?"Кинотеатр закрылся":win?"Последний сеанс отменяется!":"Договор аренды не продлён"}</h2></div></div><p>${win?"Соседи снова ходят в кино. Кинотеатр заработал право продолжить работу.":"Арендодатель ждёт устойчивой кассы, доверия зрителей и обновлённого зала. Можно попробовать другую стратегию."}</p><div class="resources">${mini("Касса",fmt(state.cash)+" / "+fmt(E.TARGET))}${mini("Репутация",state.rep+" / "+E.REPTARGET)}${mini("Улучшения",`${Number(state.upgraded)+Number(state.buffet)}/2`)}</div><div class="panel2"><h3>История кинотеатра</h3>${archive.slice(-12).map((r,i)=>`<p>Неделя ${Math.max(0,archive.length-12)+i+1}: ${r.shows.length} показов, ${r.attendance} зрителей, прибыль ${fmt(r.profit)}</p>`).join("")}</div><div class="small-row">${win&&state.cash>=0?btn("Продолжить в свободном режиме","free","primary"):""}${btn("Новая кампания","reset","quiet")}</div>`;
}
 function save(){try{localStorage.setItem(saveKey,JSON.stringify({state,owned,selected,ads,phase,report,help,previous,archive:archive.slice(-50),learnedDP,learnedLP}))}catch{}}
 function load(){try{const d=JSON.parse(localStorage.getItem(saveKey));if(!d||!d.state||!Number.isInteger(d.state.week)||d.state.week<1||d.phase<0||d.phase>5||!Array.isArray(d.archive))return false;({state,owned,selected,ads,phase,report,help,previous,archive,learnedDP,learnedLP}=d);state.observations=state.observations||[];state.estimates=state.estimates||{};help=state.week<=2&&help;dp=null;tab=null;enter=null;boost={};notice="";demo=null;lpMoves=0;render();return true}catch{return false}}
 function menu(){let has=false;try{has=!!localStorage.getItem(saveKey)}catch{}root.innerHTML=`<div class="panel2"><small>РАЙОННЫЙ КИНОТЕАТР · 8 НЕДЕЛЬ ДО ЗАКРЫТИЯ</small><h2>Сможешь ли ты спасти «Последний сеанс»?</h2><p>Управляй афишей, распределяй рекламу, слушай зрителей и развивай кинотеатр. Первые две недели Анна поможет разобраться, затем решения за тобой.</p><div class="small-row">${btn("Начать новую кампанию","reset","primary")}${has?btn("Продолжить сохранённую игру","load","quiet"):""}</div></div>`}
 function handle(action){
  notice="";const [a,id,dir,delta]=action.split(":");
  if(a==="reset"){if(phase!==6&&typeof window!=="undefined"&&!window.confirm("Начать новую кампанию? Текущая партия будет заменена."))return;reset();return}
  if(a==="load"&&phase===6){if(!load()){notice="Сохранение недоступно.";render()}return}
  if(a==="menu"){if(phase!==6)save();phase=6;render();return}
  
  if(a==="skipWeek"&&phase===0){if(typeof window==="undefined"||window.confirm("Не проводить показы? Расходы на содержание всё равно будут списаны.")){owned=[];selected=[];invalidate();report=E.calculate(state,[],[],[]);report.feedback=feedback(E,state,[],report);archive.push(report);phase=3}}
  if(a==="estimate"&&state.week>2){const target=slots().find(t=>t.id===dir);if(target){const key=id==="demand"?"demand":"rate",step=key==="demand"?3:1,val=Math.max(key==="demand"?0:1,Math.min(key==="demand"?state.capacity:12,target[key]+(delta==="+"?step:-step)));state.estimates={...(state.estimates||{}),[dir]:{...(state.estimates?.[dir]||{}),[key]:val}};boost={};if(phase===1)openDP();if(phase===2)openLP();notice="Рабочая оценка изменена; расчёт начат заново."}}
  if(a==="price"&&phase===0&&[35,45,55].includes(Number(id))){state={...state,price:Number(id)};selected=[];invalidate()}
  if(a==="special"&&phase===0&&state.week>=5){if(state.special||state.cash>=E.licenseCost(state,owned)+E.overhead(state)+180){state={...state,special:!state.special};selected=[];invalidate()}else notice="Не хватает денег на тематическую программу."}
  if(a==="buy"&&phase===0){const f=E.catalog(state).find(f=>f.id===id);if(!f)return;if(owned.includes(id))owned=owned.filter(x=>x!==id);else if(licCost()+f.cost+E.overhead(state)<=state.cash)owned.push(id);else notice="Не хватает денег на лицензию и обязательные расходы.";selected=[];invalidate()}
  if(a==="licenses"&&phase===1){phase=0;selected=[];invalidate()}
  if(a==="schedule"&&phase===0&&owned.length){phase=1}
  if(a==="slot"&&phase===1){const s=slots().find(x=>x.id===id);if(!s)return;if(check(id))changeSchedule(selected.filter(x=>x!==id));else if(chosen().some(t=>!E.compatible(t,s)))notice="Зал уже занят в это время. Сначала убери пересекающийся показ.";else changeSchedule([...selected,id])}
  if((a==="dpReset"||a==="teachDP")&&phase===1)openDP();
  if(a==="dp"&&dp&&dp.i<dp.rows.length){const i=dp.i,r=dp.rows[i],take=id==="take",value=take?dp.values[r.p]+r.v:dp.values[i];dp.values.push(value);dp.plans.push(take?[...dp.plans[r.p],r.s.id]:[...dp.plans[i]]);dp.steps.push({choice:id,value});dp.i++}
  if(a==="applyDP"&&dp&&dp.i===dp.rows.length){const ids=dp.plans.at(-1);changeSchedule(ids);learnedDP=true;dp=null;notice="Афиша перенесена. Проверь выбранные сеансы на временной шкале."}
  if(a==="help"&&state.week<=2)help=!help;
  if(a==="ads"&&phase===1&&selected.length)phase=2;
  if(a==="backSchedule"&&phase===2){boost={};phase=1;dp=null}
  if(a==="compare"&&phase===2){const {s,lim,x}=adData();if(E.feasible(s,lim,x)){boost=Object.fromEntries(s.map((t,i)=>[t.id,(t.rate*E.perVisitor(state)-t.money*E.UNIT)*x[i]]));previous={names:selectedNames(),value:s.reduce((n,t)=>n+t.value+boost[t.id],0)};phase=1;dp=null;notice="Текущая афиша учитывает рекламу. При замене показов рекламный план будет сброшен."}}
  if(a==="ad"&&phase===2){const s=chosen().find(t=>t.id===id);if(s)ads[id]=Math.max(0,Math.min(s.cap,(ads[id]||0)+(dir==="+"?.25:-.25)));tab=null;enter=null}
  if((a==="lpReset"||a==="teachLP")&&phase===2)openLP();
  if(a==="enter"&&tab){enter=Number(id)}
  if(a==="pivot"&&tab&&enter!==null){const next=E.pivot(tab,enter,Number(id));if(next){tab=next;enter=null;lpMoves++}else notice="Эта строка нарушит ограничение ресурса. Выбери строку с минимальным допустимым отношением."}
  if(a==="applyLP"&&tab){E.solution(tab).forEach((v,i)=>ads[chosen()[i].id]=v);learnedLP=learnedLP||lpMoves>0;tab=null;enter=null;notice="Рекламный план перенесён из рабочего листа. Проверь расходы и время команды."}
  if(a==="run"&&phase===2){const {s,lim,x}=adData();if(E.feasible(s,lim,x)){report=E.calculate(state,owned,s,x);report.feedback=feedback(E,state,owned,report);archive.push(report);phase=3}}
  if(a==="settle"&&phase===3){state=E.remember({...state,cash:report.cash,rep:report.rep},report);phase=state.cash<0?5:4}
  if(a==="upgrade"&&phase===4){const u=E.upgrade(state);if(u)state=u}
  if(a==="buffet"&&phase===4&&state.week>=3){const u=E.buyBuffet(state);if(u)state=u}
  if((a==="next"&&phase===4)||(a==="free"&&phase===5&&state.cash>=E.TARGET&&state.rep>=E.REPTARGET&&state.upgraded&&state.buffet)){if(a==="next"&&!state.free&&state.week===E.WEEKS)phase=5;else{state={...state,week:state.week+1,special:false,free:state.free||a==="free",estimates:{}};owned=[];selected=[];invalidate();report=null;help=state.week<=2;demo=null;phase=0}}
  render();
 }
 document.addEventListener("click",ev=>{const b=ev.target.closest("[data-action]");if(b&&!b.disabled)handle(b.dataset.action)});
 root.addEventListener("input",function inputHandler(ev){
 const el=ev.target;if(!el.matches("[data-ad],[data-range]"))return;
 const id=el.dataset.ad||el.dataset.range,v=Number(el.value);
 ads[id]=el.value.trim()!==""&&Number.isFinite(v)&&v>=0?v:NaN;tab=null;enter=null;
 const top=$("lpTop");if(top)top.innerHTML="";
 const {s,lim,x}=adData(),i=s.findIndex(t=>t.id===id),valid=E.feasible(s,lim,x);
 const other=root.querySelector(el.dataset.ad?`[data-range="${id}"]`:`[data-ad="${id}"]`);
 if(other&&Number.isFinite(v))other.value=String(v);
 const preview=root.querySelector(`[data-preview="${id}"]`);if(preview&&i>=0)preview.innerHTML=adPreview(s[i],x[i]);
 $("adResources").innerHTML=adResources(s,lim,x);$("adWarning").innerHTML=valid?"":note("Не хватает денег или времени команды, либо объём введён неверно.");
 $("adStatus").textContent=adStatus(s,lim,x);
 root.querySelector("[data-action=run]").disabled=!valid;root.querySelector("[data-action=compare]").disabled=!valid;save();
});
 root.addEventListener("toggle",ev=>{if(ev.target.id==="dpBox"&&ev.target.open&&!dp){openDP();drawDP()}if(ev.target.id==="lpBox"&&ev.target.open&&!tab){openLP();drawLP()}},true);
 state=E.initial();owned=[];selected=[];ads={};phase=6;report=null;help=true;dp=null;tab=null;enter=null;notice="";boost={};previous=null;archive=[];learnedDP=false;learnedLP=false;lpMoves=0;demo=null;render();
}
if(typeof document!=="undefined")boot();
if(typeof module!=="undefined"){module.exports=makeEngine;module.exports.feedback=feedback;}
