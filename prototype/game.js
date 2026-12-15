"use strict";
function makeEngine(){
 const EPS=1e-8, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const films=[
 {id:"l",name:"Последний рейс",genre:"Приключения",color:"#977849",cost:420,duration:2},
 {id:"s",name:"Город теней",genre:"Триллер",color:"#6b6487",cost:350,duration:3},
 {id:"m",name:"Летние истории",genre:"Комедия",color:"#547d77",cost:300,duration:2},
 {id:"o",name:"За горизонтом",genre:"Фантастика",color:"#537b9e",cost:450,duration:2}
 ];
 const weekSlots=[
 [["l",12,22,6,2,1],["s",13,35,3,1,2],["m",14,19,7,1,2],["l",16,29,4,2,1],["m",18,16,8,1,2]],
 [["m",12,14,8,1,2],["o",13,32,3,2,1],["s",14,26,6,1,2],["l",16,30,5,2,1],["m",17,27,6,1,2],["o",18,35,4,2,1],["s",19,25,7,1,2]]
 ];
 const PRICE=45, SERVICE=160, OVERHEAD=750, UNIT=30, STAFF=8, ADLIMIT=240, UPGRADE=650, TARGET=7000, REPTARGET=46;
 const initial=()=>({week:1,cash:5000,rep:35,capacity:40,upgraded:false});
 function catalog(state){return films.filter(f=>state.week===2||f.id!=="o")}
 function candidates(state,owned){
  return weekSlots[state.week-1].map(([film,start,base,rate,money,hours],i)=>{
    const f=films.find(x=>x.id===film), demand=clamp(base+Math.floor((state.rep-35)/5)+(state.upgraded?2:0),0,state.capacity);
    return {...f,id:`${state.week}-${i}`,film,start,end:start+f.duration,demand,rate,money,hours,cap:Math.max(0,(state.capacity-demand)/rate),value:demand*PRICE-SERVICE};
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
   return {money:Math.min(ADLIMIT,Math.max(0,state.cash-owned.reduce((n,id)=>n+films.find(f=>f.id===id).cost,0)-OVERHEAD))/UNIT,hours:STAFF,caps:slots.map(s=>s.cap)};
 }
 function linear(slots,lim){
   const n=slots.length,A=[slots.map(s=>s.money),slots.map(s=>s.hours),...slots.map((s,i)=>slots.map((_,j)=>i===j?1:0))],b=[lim.money,lim.hours,...lim.caps],c=slots.map(s=>s.rate*PRICE-UNIT*s.money);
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
 function calculate(state,owned,slots,x){
   if(!validSchedule(slots)||!feasible(slots,limits(state,owned,slots),x))throw Error("invalid plan");
   const shows=slots.map((s,i)=>{
     const extra=Math.min(state.capacity-s.demand,Math.round(s.rate*x[i])),visitors=s.demand+extra,ad=x[i]*s.money*UNIT;
     return {...s,extra,visitors,ad,revenue:visitors*PRICE,margin:visitors*PRICE-SERVICE-ad};
   });
   const licenses=owned.reduce((n,id)=>n+films.find(f=>f.id===id).cost,0),revenue=shows.reduce((n,s)=>n+s.revenue,0),ads=shows.reduce((n,s)=>n+s.ad,0),service=shows.length*SERVICE,profit=revenue-ads-service-licenses-OVERHEAD;
   const attendance=shows.reduce((n,s)=>n+s.visitors,0),avg=shows.length?attendance/(shows.length*state.capacity):0;
   const repChange=shows.length?Math.round((avg-.5)*12)+Math.min(3,shows.length):-5;
   return {shows,licenses,revenue,ads,service,profit,cash:state.cash+profit,rep:clamp(state.rep+repChange,0,100),repChange,avg,attendance};
 }
 function upgrade(s){if(s.upgraded||s.cash<UPGRADE)return null;return {...s,upgraded:true,capacity:s.capacity+12,cash:s.cash-UPGRADE}}
 return {films,PRICE,SERVICE,OVERHEAD,UNIT,STAFF,ADLIMIT,UPGRADE,TARGET,REPTARGET,initial,catalog,candidates,compatible,validSchedule,bellmanRows,bellman,limits,linear,tableau,ratios,pivot,solution,simplex,feasible,calculate,upgrade};
}
function feedback(E,state,owned,r){
 const cap=state.capacity,all=E.candidates(state,E.catalog(state).map(f=>f.id)),time=s=>`${s.start}:00`,money=n=>Math.round(n).toLocaleString("ru-RU")+" ₽",reviews=[],notes=[],shows=r.shows,played=new Set(shows.map(s=>s.id));
 const missed=all.filter(s=>!played.has(s.id)&&s.demand>=Math.ceil(cap*.7)).sort((a,b)=>b.demand-a.demand||b.start-a.start);
 for(const s of missed.slice(0,2)){
  const same=shows.some(t=>t.film===s.film),licensed=owned.includes(s.film),busy=shows.some(t=>!E.compatible(t,s));
  reviews.push({kind:"schedule",stars:2,film:s.name,time:time(s),quote:!licensed?`Ждали «${s.name}», но не нашли фильм в афише.`:same?`Хотели посмотреть «${s.name}» в ${time(s)}, но в это время показа не было.`:`Искали сеанс «${s.name}» в ${time(s)}, но его не оказалось в программе.`,fact:`Прогноз спроса: ${s.demand} зрителей. ${busy?"В это время зал был занят другим фильмом.":"Этот вариант не вошёл в расписание."} Это альтернативный прогноз, а не гарантированная потеря билетов.`});
 }
 for(const s of shows){
  const fill=s.visitors/cap,net=s.extra*E.PRICE-s.ad,film=s.name,at=time(s);
  if(s.visitors===cap)reviews.push({kind:"attendance",stars:5,film,time:at,quote:`На «${film}» полный зал! Успели взять билеты.`,fact:`Продано ${s.visitors} из ${cap} мест.`});
  else if(s.extra>0&&net>0)reviews.push({kind:"advertising",stars:fill>=.75?5:4,film,time:at,quote:`Увидели рекламу «${film}» и решили сходить на сеанс.`,fact:`Реклама привела ${s.extra} дополнительных зрителей: ${money(s.extra*E.PRICE)} за билеты при расходах ${money(s.ad)}.`});
  else if(fill<.5&&s.ad===0)reviews.push({kind:"advertising",stars:3,film,time:at,quote:`На «${film}» было много свободных кресел. Рекламы этого сеанса не встречали.`,fact:`Продано ${s.visitors} из ${cap} мест; рекламный бюджет сеанса — 0 ₽.`});
  else if(fill>=.75&&s.start>=16)reviews.push({kind:"schedule",stars:5,film,time:at,quote:`Удобно, что «${film}» поставили на вечер. Приятно видеть столько зрителей!`,fact:`Вечерний показ: ${s.visitors} из ${cap} мест.`});
  else reviews.push({kind:"attendance",stars:fill>=.75?5:fill<.5?3:4,film,time:at,quote:fill>=.75?`На «${film}» собралось много зрителей.`:fill<.5?`На «${film}» было много свободных кресел.`:`Сходили на «${film}», в зале ещё оставались места.`,fact:`Продано ${s.visitors} из ${cap} мест.`});
  if(s.ad>0&&net<=0)notes.push(`Реклама «${film}» в ${at} стоила ${money(s.ad)}, а дополнительные билеты принесли ${money(s.extra*E.PRICE)}. ${net<0?"Расходы не окупились.":"Прирост выручки только покрыл расходы."}`);
 }
 const used=shows.reduce((n,s)=>n+s.duration,0),idle=10-used;
 notes.unshift(`Зал работал ${used} ч из 10. ${idle?`${idle} ч оставались свободными; аренда и обязательные расходы ${money(E.OVERHEAD)} оплачены за всю неделю.`:"Свободных промежутков не осталось."}`);
 const unused=E.films.filter(f=>owned.includes(f.id)&&!shows.some(s=>s.film===f.id));
 if(unused.length)notes.push(`Лицензии на ${unused.map(f=>`«${f.name}»`).join(", ")} стоили ${money(unused.reduce((n,f)=>n+f.cost,0))}, но эти фильмы не показали.`);
 const adExtra=shows.reduce((n,s)=>n+s.extra,0),adNet=adExtra*E.PRICE-r.ads;
 if(r.ads>0)notes.push(`За счёт рекламы продано ещё ${adExtra} билетов. Дополнительная выручка ${money(adExtra*E.PRICE)}, расходы ${money(r.ads)}, разница ${money(adNet)}.`);
 else notes.push("Рекламных расходов не было; все продажи пришлись на базовый спрос.");
 const soldOut=shows.filter(s=>s.visitors===cap);
 if(soldOut.length)notes.push(`На ${soldOut.map(s=>`«${s.name}» (${time(s)})`).join(", ")} все места заняты. Дополнительные зрители в текущем зале уже не поместятся.`);
 const low=shows.filter(s=>s.visitors/cap<.5);
 if(low.length)notes.push(`На ${low.map(s=>`«${s.name}» (${time(s)})`).join(", ")} продано меньше половины мест.`);
 notes.push(`Репутация ${r.repChange>0?"выросла":r.repChange<0?"снизилась":"не изменилась"}${r.repChange?` на ${Math.abs(r.repChange)}`:""}: средняя заполненность зала ${Math.round(r.avg*100)}%, проведено ${shows.length} показов.`);
 return {reviews,notes,used,idle,adExtra,adNet};
}
function boot(){
 const E=makeEngine(),$=id=>document.getElementById(id),root=$("game"),fmt=n=>Math.round(n).toLocaleString("ru-RU")+" ₽",num=n=>Number(n.toFixed(2)).toLocaleString("ru-RU"),time=n=>`${n}:00`;
 let state,owned,selected,ads,phase,report,help,dp,tab,enter,notice,boost,previous,archive,learnedDP,learnedLP,lpMoves;
 const stageNames=["Лицензии","Афиша","Реклама","Итоги","Развитие"];
 function reset(){state=E.initial();owned=[];selected=[];ads={};phase=0;report=null;help=true;dp=null;tab=null;enter=null;notice="";boost={};previous=null;archive=[];learnedDP=false;learnedLP=false;lpMoves=0;render()}
 const slots=()=>E.candidates(state,owned),chosen=()=>slots().filter(s=>selected.includes(s.id)).sort((a,b)=>a.start-b.start),licCost=()=>E.catalog(state).filter(f=>owned.includes(f.id)).reduce((n,f)=>n+f.cost,0);
 const amounts=()=>chosen().map(s=>ads[s.id]??0);
 const btn=(label,action,cls="",disabled=false)=>`<button class="${cls}" data-action="${action}" ${disabled?"disabled":""}>${label}</button>`;
 const note=t=>`<div class="notice">${t}</div>`;
 const guide=(title,body,action="")=>`<aside class="guide"><div class="guide-avatar" aria-hidden="true">А</div><div><small>АННА · АДМИНИСТРАТОР ${state.week===1?"· ОБУЧЕНИЕ":""}</small><h3>${title}</h3><div>${body}</div>${action?`<div class="guide-actions">${action}</div>`:""}</div></aside>`;
 const training=()=>state.week===1&&help;
 const guidance=(title,body,action="")=>training()?guide(title,body,action):"";
 const mini=(label,value)=>`<div class="metric"><small>${label}</small><strong>${value}</strong></div>`;
 const check=(id)=>selected.includes(id);
 const selectedNames=()=>chosen().map(s=>`${s.name} ${time(s.start)}`).join(" · ");
 function invalidate(keepPrevious=false){ads={};boost={};tab=null;enter=null;dp=null;if(!keepPrevious)previous=null}
 function changeSchedule(ids){if(ids.slice().sort().join()!==selected.slice().sort().join()){selected=ids;invalidate(true)}}
 function seats(vis,cap){return `<div class="seats" role="img" aria-label="Занято ${vis} из ${cap} мест">${Array.from({length:Math.min(cap,52)},(_,i)=>`<i class="${i<vis?"full":""}"></i>`).join("")}</div>`}
 function header(){
  const cash=phase<=2?state.cash:report?.cash??state.cash,rep=phase<=2?state.rep:report?.rep??state.rep;
  $("week").textContent=phase===5?"Финал":`Неделя ${state.week} из 2`;
  $("stats").innerHTML=mini("Касса",fmt(phase===4||phase===5?state.cash:cash))+mini("Репутация",`${phase===4||phase===5?state.rep:rep}/100`)+mini("Зал",`${state.capacity} мест`)+mini("Цель за 2 недели",`${fmt(E.TARGET)} · репутация ${E.REPTARGET} · новые кресла`);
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
  root.dataset.phase=String(phase);
  if(oldPhase!==undefined&&oldPhase!==String(phase)&&typeof window!=="undefined")window.scrollTo(0,0);
 }
 function licences(){
  const last=state.week===2?archive.at(-1)?.feedback:null;
  root.innerHTML=`<div class="section-title"><div><small>ПРОКАТЧИК</small><h2>${state.week===1?"Откроем кинотеатр снова":"Новая афиша, новые зрители"}</h2></div><div class="tag">Аренда и расходы недели: ${fmt(E.OVERHEAD)}</div></div><p>${state.week===1?"Кинотеатр на грани закрытия. За две недели накопи 7 000 ₽, подними репутацию до 46 и обнови кресла.":"Спрос изменился. Теперь доступны новые фильмы и больше вариантов времени."}</p>${last?`<details class="last-week"><summary>Записки и отзывы с прошлой недели</summary>${last.reviews.slice(0,4).map(v=>`<p>«${v.quote}» <small>— ${v.film}, ${v.time}</small></p>`).join("")}${last.notes.map(n=>`<p class="muted">${n}</p>`).join("")}</details>`:""}${guidance("Начнём с фильмов",`<p>Нажми на карточку, чтобы купить лицензию. Она даёт право показывать фильм несколько раз за неделю. Повторное нажатие отменяет выбор. Один билет стоит ${E.PRICE} ₽; аренда и расходы недели — ${fmt(E.OVERHEAD)}.</p><p>${owned.length===0?"Для знакомства с расписанием попробуй выбрать два или три фильма разных жанров. Покупать все необязательно.":owned.length===1?"Один фильм выбран. Добавь ещё один, чтобы появились альтернативные сеансы, или переходи дальше.":"Отлично, теперь у тебя есть выбор сеансов. Нажми «Составить афишу»."}</p>`)}<div class="films">${E.catalog(state).map(f=>`<button class="film ${owned.includes(f.id)?"picked":""}" data-action="buy:${f.id}" style="--poster:${f.color}" aria-pressed="${owned.includes(f.id)}"><span class="poster">◈<small>${f.genre}</small></span><strong>${f.name}</strong><span>${f.duration} ч с уборкой · ${fmt(f.cost)}</span><b>${owned.includes(f.id)?"В афише ✓":"Купить лицензию"}</b></button>`).join("")}</div><div class="bottom"><span>Лицензии: <b>${fmt(licCost())}</b> · останется ${fmt(state.cash-licCost())}</span>${btn("Составить афишу →","schedule","primary",!owned.length)}</div>`;
 }
 function schedule(){
  const all=slots(),picks=chosen();
  root.innerHTML=`<div class="section-title"><div><small>КАБИНЕТ ДИРЕКТОРА</small><h2>Составь афишу</h2></div>${btn("Изменить лицензии","licenses","quiet")}</div><p>Зал один. Выбирай сеансы так, чтобы они не накладывались. Прогноз спроса зависит от времени и жанра.</p>${guidance("Как выбрать выгодные сеансы?",`<p>Нажми на строку фильма, чтобы поставить его на афишу. Нажми повторно, чтобы убрать. Серый сеанс пересекается с уже выбранным.</p><p>Число справа — ожидаемый доход от билетов минус ${fmt(E.SERVICE)} за проведение показа. Например, ${all[0]?`${all[0].demand} зрителей × ${E.PRICE} ₽ − ${E.SERVICE} ₽ = ${fmt(all[0].value)}`:"выбери фильм"}. Лицензии и аренда оплачиваются отдельно.</p><p>Не всегда выгодно брать один самый прибыльный показ: два коротких могут принести больше. ${learnedDP?"Ты уже попробовал планировщик. Можешь изменить афишу вручную.":"Давай сравним варианты вместе с планировщиком Беллмана."}</p>`,btn(learnedDP?"Повторить обучение Беллману":"Научиться составлять афишу →","teachDP","primary"))}${previous?`<p class="hint">Предыдущий рекламный черновик: ${previous.names} · чистый вклад ${fmt(previous.value)}. Сравни с новым планом после распределения рекламы.</p>`:""}<div id="dpTop">${dp&&training()?`<div class="lesson"><div id="dpArea"></div></div>`:""}</div><div class="timeline"><div class="hours">${Array.from({length:10},(_,i)=>`<span>${12+i}:00</span>`).join("")}</div><div class="track">${picks.map(s=>`<div class="block" style="grid-column:${s.start-11}/span ${s.duration};background:${s.color}" title="${s.name}">${s.name}</div>`).join("")}</div></div><div class="schedule-list">${all.map(s=>{const blocked=!check(s.id)&&picks.some(t=>!E.compatible(t,s));return `<button class="slot ${check(s.id)?"picked":""} ${blocked?"conflict":""}" data-action="slot:${s.id}" aria-pressed="${check(s.id)}"><span class="slot-time">${time(s.start)}–${time(s.end)}</span><span><b>${s.name}</b><small>${s.genre} · ${s.demand}/${state.capacity} ожидаемых зрителей</small></span><span>${fmt(s.value+(boost[s.id]||0))}<small>${check(s.id)?"В афише":blocked?"Пересекается":"Вклад"}</small></span></button>`}).join("")}</div><div class="bottom"><span>Показов: <b>${picks.length}</b> · ожидаемый вклад сеансов: ${fmt(picks.reduce((n,s)=>n+s.value+(boost[s.id]||0),0))}</span>${btn("Рекламный кабинет →","ads","primary",!picks.length)}</div>${dp&&training()?"":`<details id="dpBox" ${dp?"open":""}><summary>Планировщик афиши · принцип Беллмана</summary><div id="dpArea"></div></details>`}`;
  if(dp)drawDP();
 }
 function drawDP(){
   const area=$("dpArea"),rows=dp.rows,i=dp.i,done=i===rows.length;
   const trace=dp.steps.map((x,k)=>`<div class="trace"><span>${rows[k].s.name} ${time(rows[k].s.start)}</span><b>${x.choice==="take"?"Добавлен":"Пропущен"} · ${fmt(x.value)}</b></div>`).join("");
   let inner=`<small>ПЛАНИРОВЩИК · МЕТОД БЕЛЛМАНА</small><h3>Сравниваем варианты афиши</h3><p>${training()?"Мы идём по сеансам в порядке их окончания. На каждом шаге выбираем, сохранить прежний план или добавить новый фильм к сеансам, которые закончились до него. Сохраняем результат для следующих шагов.":"Сравни сохранённый план с добавлением сеанса к совместимому предыдущему плану."}</p><div class="small-row">${btn("Начать расчёт заново","dpReset","quiet")}${state.week===1?btn(help?"Подсказки: вкл.":"Подсказки: выкл.","help","quiet"):""}</div>${trace}`;
   if(!done){const r=rows[i],skip=dp.values[i],take=dp.values[r.p]+r.v;inner+=`<div class="panel2"><small>ШАГ ${i+1}/${rows.length}</small><h3>${r.s.name} · ${time(r.s.start)}–${time(r.s.end)}</h3><div class="choice-grid"><div><span>Оставить предыдущую афишу</span><strong>${fmt(skip)}</strong>${btn("Оставить","dp:skip")}</div><div><span>Добавить этот показ к совместимому плану (${r.p?`после шага ${r.p}`:"пустая афиша"})</span><strong>${fmt(dp.values[r.p])} + ${fmt(r.v)}</strong>${btn("Добавить","dp:take")}</div></div>${help?`<p class="hint">${r.p?`Показ не пересекается с планом после шага ${r.p}.`:"До этого сеанса совместимых показов нет."} Если оставить прежнюю афишу, получим ${fmt(skip)}. Если взять этот показ, получим ${fmt(dp.values[r.p])} + ${fmt(r.v)} = ${fmt(take)}. ${take>skip?"В этом случае добавление выгоднее.":take<skip?"В этом случае прежний план выгоднее.":"Оба варианта равноценны."} Попробуй выбрать; неверный выбор не блокирует игру.</p>`:""}</div>`}
   else inner+=`<div class="panel2">${training()?`<p class="hint">Готово! Ты последовательно сравнил варианты и запомнил их результаты. Так работает динамическое программирование: не нужно заново перебирать все комбинации. Перенеси свой план на афишу и посмотри, какие сеансы выбраны.</p>`:""}<b>Твой черновик: ${fmt(dp.values.at(-1))}</b><p>${dp.plans.at(-1).map(id=>rows.find(r=>r.s.id===id).s.name+" "+time(rows.find(r=>r.s.id===id).s.start)).join(" · ")||"Пустая афиша"}</p>${btn("Перенести мою афишу","applyDP","primary")}</div>`;
   area.innerHTML=inner;
 }
 function openDP(){dp={rows:E.bellmanRows(slots(),boost),i:0,values:[0],plans:[[]],steps:[]}}
 function adData(){const s=chosen(),lim=E.limits(state,owned,s);return {s,lim,x:amounts()}}
 function adPreview(t,x){if(!Number.isFinite(x)||x<0)return "Введи неотрицательное число.";const extra=Math.min(state.capacity-t.demand,Math.round(t.rate*x));return `Прогноз: ${t.demand+extra}/${state.capacity} зрителей · реклама ${fmt(x*t.money*E.UNIT)} · доп. доход за вычетом рекламы ${fmt(extra*E.PRICE-x*t.money*E.UNIT)}`}
 function advertising(){
  const {s,lim,x}=adData(),used=s.reduce((n,t,i)=>n+t.money*x[i],0),hours=s.reduce((n,t,i)=>n+t.hours*x[i],0),valid=E.feasible(s,lim,x);
  root.innerHTML=`<div class="section-title"><div><small>РЕКЛАМНЫЙ КАБИНЕТ</small><h2>Расскажи о показах</h2></div>${btn("Вернуться к афише","backSchedule","quiet")}</div><p>У рекламы есть цена и время сотрудников. У каждого сеанса — свой прирост зрителей и свободные места. Выбери объёмы рекламных пакетов.</p>${guidance("Зачем нужна реклама?",`<p>Реклама приводит дополнительных зрителей, но расходует деньги и время сотрудников. Увеличивай или уменьшай число пакетов кнопками «+» и «−». Один пакет можно купить частично.</p><p>${s[0]?`Например, для «${s[0].name}» в ${time(s[0].start)} один пакет стоит ${fmt(s[0].money*E.UNIT)}, занимает ${s[0].hours} ч и приносит около ${s[0].rate} зрителей. Это примерно ${fmt(s[0].rate*E.PRICE-s[0].money*E.UNIT)} дополнительного чистого дохода, если есть свободные места.`:""} Следи за обоими ресурсами и не превышай вместимость.</p><p>${learnedLP?"Ты уже попробовал рабочий лист. Можно менять распределение вручную.":"Чтобы понять, куда направить ограниченные ресурсы, попробуй симплекс-метод. Он помогает улучшать рекламный план шаг за шагом."}</p>`,btn(learnedLP?"Повторить обучение рекламе":"Научиться распределять рекламу →","teachLP","primary"))}<div id="lpTop">${tab&&training()?`<div class="lesson"><div id="lpArea"></div></div>`:""}</div><div class="resources" id="adResources">${mini("Бюджет рекламы",`${fmt(used*E.UNIT)} / ${fmt(lim.money*E.UNIT)}`)}${mini("Время команды",`${num(hours)} / ${lim.hours} ч`)}</div><div class="ad-list">${s.map((t,i)=>`<div class="ad-card"><div><b>${t.name} · ${time(t.start)}</b><small>${t.demand} зрителей без рекламы · свободно ${state.capacity-t.demand} мест</small><small>1 пакет: ${fmt(t.money*E.UNIT)} · ${t.hours} ч · +${t.rate} зрителей</small><small class="ad-preview" data-preview="${t.id}">${adPreview(t,x[i])}</small></div><div class="stepper">${btn("−","ad:"+t.id+":-","quiet",x[i]<=0)}<input aria-label="Рекламные пакеты ${t.name} ${time(t.start)}" data-ad="${t.id}" type="number" step="any" min="0" value="${Number.isFinite(x[i])?Number(x[i].toFixed(6)):""}">${btn("+","ad:"+t.id+":+","quiet")}</div></div>`).join("")}</div><div id="adWarning">${valid?"":note("План превышает бюджет, рабочее время или число свободных мест. Измени объёмы.")}</div><div class="bottom"><span id="adStatus">${valid?"План допустим.":"План пока недопустим."} Итоговые продажи увидишь после показов.</span>${btn("Открыть кинотеатр →","run","primary",!valid)}</div>${tab&&training()?"":`<details id="lpBox" ${tab?"open":""}><summary>Рабочий лист рекламного менеджера · симплекс-метод</summary><div id="lpArea"></div></details>`}<div class="small-row">${btn("Сравнить с другой афишей","compare","quiet",!valid)}${previous?`<span class="muted">Предыдущий черновик: ${previous.names} · прогноз чистого вклада ${fmt(previous.value)}</span>`:""}</div>`;
  if(tab)drawLP();
 }
 function variable(t,i){if(i<t.n)return "x"+(i+1);return "s"+(i-t.n+1)}
 function drawLP(){
  const area=$("lpArea"),{s}=adData(),t=tab,rr=enter===null?[]:E.ratios(t,enter),low=rr.length?Math.min(...rr.map(x=>x.ratio)):Infinity;
  const rows=["Бюджет","Часы",...s.map(v=>"Места "+time(v.start))];
  const improving=t.mat.at(-1).slice(0,-1).map((v,i)=>({v,i})).filter(z=>z.v< -1e-8&&!t.basis.includes(z.i));
  const recommended=improving.slice().sort((a,b)=>a.v-b.v)[0];
  const human=i=>i<t.n?`${s[i].name} · ${time(s[i].start)}`:rows[i-t.n];
  const easy=training()?`<div class="panel2 tutorial-lp"><small>ШАГ ${lpMoves+1} · ${enter===null?"ВЫБИРАЕМ НАПРАВЛЕНИЕ":"ИЩЕМ ОГРАНИЧЕНИЕ"}</small>${enter===null?(recommended?`<h3>Как увеличить доход?</h3><p>У ${human(recommended.i)} (${variable(t,recommended.i)}) самый большой возможный прирост цели на единицу — ${fmt(-recommended.v)}. Отрицательный коэффициент означает, что это направление улучшает план. Выбери один из вариантов:</p><div class="guide-actions">${improving.map(z=>btn(`${human(z.i)} (+${fmt(-z.v)})`,"enter:"+z.i,z.i===recommended.i?"primary":"quiet")).join("")}</div>`:`<h3>План больше нельзя улучшить одним симплекс-поворотом</h3><p>Все коэффициенты цели неотрицательны. Теперь можно перенести найденный план. Ты сам распределил ограниченные ресурсы.</p>`):`<h3>Что закончится первым?</h3><p>Для выбранного направления раздели остаток каждого ресурса на расход одной дополнительной единицы. Наименьшее отношение показывает, сколько ещё можно добавить, не нарушив ни одного ограничения.</p><div class="guide-actions">${rr.map(z=>btn(`${rows[z.i]}: ${num(z.ratio)}`,"pivot:"+z.i,z.ratio<=low+1e-8?"primary":"quiet")).join("")}</div><p class="hint">${rr.length?`Первым исчерпается ${rows[rr.find(z=>z.ratio<=low+1e-8).i]}; максимум ${num(low)} единиц по этому направлению. Выбери ограничение, чтобы пересчитать план.`:"Нет допустимого поворота."}</p>`}<p>Текущий дополнительный чистый доход: <b>${fmt(t.mat.at(-1).at(-1))}</b></p></div>`:"";
  area.innerHTML=`<small>РАБОЧИЙ ЛИСТ · СИМПЛЕКС-МЕТОД</small><h3>Улучшаем рекламный план</h3>${easy}<p>Начинаем с нулевой рекламы. x — объёмы пакетов, s — остатки ресурсов. Отрицательный коэффициент в строке цели показывает направление, которое может увеличить ожидаемый чистый вклад. Выбери столбец, затем строку с наименьшим допустимым отношением остатка к расходу.</p><div class="small-row">${btn("Новый лист","lpReset","quiet")}${state.week===1?btn(help?"Подсказки: вкл.":"Подсказки: выкл.","help","quiet"):""}</div><div class="legend">${s.map((v,i)=>`x${i+1} — ${v.name} ${time(v.start)}`).join(" · ")}</div><div class="scroll"><table class="simplex"><thead><tr><th>Базис</th>${Array.from({length:t.n+t.m},(_,i)=>`<th>${btn(variable(t,i),"enter:"+i,enter===i?"picked":"quiet",t.basis.includes(i))}</th>`).join("")}<th>Остаток</th>${enter===null?"":"<th>Отношение</th>"}</tr></thead><tbody>${t.mat.map((r,i)=>`<tr><th>${i===t.m?"Цель":variable(t,t.basis[i])+" · "+rows[i]}</th>${r.map((v,j)=>`<td class="${enter===j?"highlight":""}">${num(v)}</td>`).join("")}${enter===null?"":i===t.m?"<td>—</td>":`<td>${rr.some(z=>z.i===i)?btn(num(rr.find(z=>z.i===i).ratio),"pivot:"+i,"quiet"):"—"}</td>`}</tr>`).join("")}</tbody></table></div>${help?`<p class="hint">${enter===null?"Сначала выбери столбец с отрицательным коэффициентом в строке цели.":Number.isFinite(low)?`Минимальное отношение: ${num(low)}. Этот ресурс исчерпается первым.`:"Нет допустимого поворота."}</p>`:""}<p>Текущий план листа: ${E.solution(t).map((v,i)=>`x${i+1}=${num(v)}`).join(" · ")}</p>${btn("Перенести текущий план","applyLP","primary")}<small class="muted"> Можно остановиться на любом допустимом базисе.</small>`;
 }
 function openLP(){const {s,lim}=adData();tab=E.tableau(E.linear(s,lim));enter=null;lpMoves=0}
 function results(){
 const r=report,f=r.feedback||feedback(E,state,owned,r);
 root.innerHTML=`<div class="section-title"><div><small>КИНОТЕАТР · ВЕЧЕР ПОСЛЕ ПОКАЗОВ</small><h2>Итоги недели ${state.week}</h2><p>${r.profit>=0?"Касса закрылась с прибылью":"Расходы превысили доходы"}</p></div><div class="tag ${r.profit<0?"bad":""}">${r.profit>=0?"+":""}${fmt(r.profit)}</div></div><div class="resources">${mini("Выручка за билеты",fmt(r.revenue))}${mini("Прибыль",fmt(r.profit))}${mini("Касса",fmt(r.cash))}${mini("Репутация",`${r.rep}/100 (${r.repChange>=0?"+":""}${r.repChange})`)}</div><details class="receipt"><summary>Кассовый отчёт · доходы и расходы</summary>${[["Билеты",fmt(r.revenue)],["Лицензии","−"+fmt(r.licenses)],["Реклама","−"+fmt(r.ads)],["Проведение показов","−"+fmt(r.service)],["Аренда и обязательные расходы","−"+fmt(E.OVERHEAD)],["Итого",fmt(r.profit)]].map(([l,v])=>`<div class="receipt-row"><span>${l}</span><b>${v}</b></div>`).join("")}</details><h3 class="report-heading">Посещаемость сеансов</h3><div class="reports">${r.shows.map(s=>`<article class="panel2"><div class="report-title"><b>${s.name}</b><span>${time(s.start)} · ${s.visitors}/${state.capacity}</span></div><div class="occupancy" aria-label="Заполненность ${Math.round(s.visitors/state.capacity*100)} процентов"><span style="width:${100*s.visitors/state.capacity}%"></span></div><small>${Math.round(s.visitors/state.capacity*100)}% мест занято</small>${seats(s.visitors,state.capacity)}<div class="muted">Без рекламы: ${s.demand} · благодаря рекламе: +${s.extra}</div><div class="receipt-row"><span>Вклад сеанса</span><b>${fmt(s.margin)}</b></div></article>`).join("")}</div><h3 class="report-heading">Отзывы посетителей</h3><div class="reviews">${f.reviews.map(v=>`<article class="review"><div class="review-head"><span class="stars" aria-label="${v.stars} из 5">${"★".repeat(v.stars)}${"☆".repeat(5-v.stars)}</span><small>${v.film} · ${v.time}</small></div><p>«${v.quote}»</p><div class="review-fact">${v.fact}</div></article>`).join("")||"<p>Сегодня зрительских отзывов нет.</p>"}</div><div class="panel2 admin-note"><small>АННА · АДМИНИСТРАТОР</small><h3>Записка после закрытия кассы</h3>${f.notes.map(n=>`<p>${n}</p>`).join("")}</div><div class="bottom"><span>Касса после недели: <b>${fmt(r.cash)}</b></span>${btn(r.cash<0?"Завершить":"К развитию кинотеатра →","settle","primary")}</div>`;
}
 function development(){
  root.innerHTML=`<div class="section-title"><div><small>РАЗВИТИЕ</small><h2>${state.week===1?"Зал пора обновить":"Последняя проверка кассы"}</h2></div></div><p>Новые кресла добавят 12 мест и улучшат базовый спрос. Это изменит доступную вместимость и рекламные ограничения следующей недели.</p>${guidance("Вложение в будущее",`<p>${state.upgraded?"Кресла куплены: касса уменьшилась на 650 ₽, зато на следующей неделе можно принять больше зрителей. Теперь попробуй управлять кинотеатром самостоятельно.":`Кресла стоят ${fmt(E.UPGRADE)}. Если купить их сейчас, останется ${fmt(state.cash-E.UPGRADE)}, а в новом зале будет 52 места. Улучшение нужно для победы; его можно купить и после второй недели, но тогда оно не поможет следующей афише.`}</p>`)}<div class="panel2 upgrade"><div><b>Новые кресла</b><p>${state.upgraded?"Установлены. Зал на "+state.capacity+" мест.":"40 → 52 места · "+fmt(E.UPGRADE)}</p>${seats(state.capacity,state.capacity)}</div>${btn(state.upgraded?"Уже установлены":"Купить кресла","upgrade","primary",state.upgraded||state.cash<E.UPGRADE)}</div><div class="bottom"><span>Цель: ${fmt(E.TARGET)}, репутация ${E.REPTARGET}, улучшение.</span>${btn(state.week===1?"Следующая неделя →":"Подвести итоги →","next","primary")}</div>`;
 }
 function ending(){
  const win=state.cash>=E.TARGET&&state.rep>=E.REPTARGET&&state.upgraded;
  root.innerHTML=`<div class="section-title"><div><small>ДВЕ НЕДЕЛИ ПОЗАДИ</small><h2>${state.cash<0?"Кинотеатр закрылся":win?"Последний сеанс отменяется!":"Кинотеатр ещё не спасён"}</h2></div></div><p>${win?"Зал обновлён, зрители вернулись, а касса позволяет продолжать работу.":"Сравни недели и попробуй другую афишу или распределение рекламы в новой партии."}</p><div class="resources">${mini("Касса",fmt(state.cash))}${mini("Репутация",state.rep+"/100")}${mini("Кресла",state.upgraded?"Обновлены":"Старые")}</div><div class="panel2">${archive.map((r,i)=>`<p>Неделя ${i+1}: ${r.shows.length} показов, ${r.attendance} зрителей, прибыль ${fmt(r.profit)}</p>`).join("")}</div>${btn("Начать новую партию","reset","primary")}`;
 }
 function handle(action){
  notice="";const [a,id,dir]=action.split(":");
  if(a==="reset"){reset();return}
  if(a==="buy"&&phase===0){const f=E.catalog(state).find(f=>f.id===id);if(!f)return;if(owned.includes(id))owned=owned.filter(x=>x!==id);else if(licCost()+f.cost+E.OVERHEAD<=state.cash)owned.push(id);else notice="Не хватает денег на лицензию и обязательные расходы.";selected=[];invalidate()}
  if(a==="licenses"&&phase===1){phase=0;selected=[];invalidate()}
  if(a==="schedule"&&phase===0&&owned.length){phase=1}
  if(a==="slot"&&phase===1){const s=slots().find(x=>x.id===id);if(!s)return;if(check(id))changeSchedule(selected.filter(x=>x!==id));else if(chosen().some(t=>!E.compatible(t,s)))notice="Зал уже занят в это время. Сначала убери пересекающийся показ.";else changeSchedule([...selected,id])}
  if((a==="dpReset"||a==="teachDP")&&phase===1)openDP();
  if(a==="dp"&&dp&&dp.i<dp.rows.length){const i=dp.i,r=dp.rows[i],take=id==="take",value=take?dp.values[r.p]+r.v:dp.values[i];dp.values.push(value);dp.plans.push(take?[...dp.plans[r.p],r.s.id]:[...dp.plans[i]]);dp.steps.push({choice:id,value});dp.i++}
  if(a==="applyDP"&&dp&&dp.i===dp.rows.length){const ids=dp.plans.at(-1);changeSchedule(ids);learnedDP=true;dp=null;notice="Афиша перенесена. Проверь выбранные сеансы на временной шкале."}
  if(a==="help"&&state.week===1)help=!help;
  if(a==="ads"&&phase===1&&selected.length)phase=2;
  if(a==="backSchedule"&&phase===2){boost={};phase=1;dp=null}
  if(a==="compare"&&phase===2){const {s,lim,x}=adData();if(E.feasible(s,lim,x)){boost=Object.fromEntries(s.map((t,i)=>[t.id,(t.rate*E.PRICE-t.money*E.UNIT)*x[i]]));previous={names:selectedNames(),value:s.reduce((n,t)=>n+t.value+boost[t.id],0)};phase=1;dp=null;notice="Текущая афиша учитывает рекламу. При замене показов рекламный план будет сброшен."}}
  if(a==="ad"&&phase===2){ads[id]=Math.max(0,(ads[id]||0)+(dir==="+"?.25:-.25));tab=null;enter=null}
  if((a==="lpReset"||a==="teachLP")&&phase===2)openLP();
  if(a==="enter"&&tab){enter=Number(id)}
  if(a==="pivot"&&tab&&enter!==null){const next=E.pivot(tab,enter,Number(id));if(next){tab=next;enter=null;lpMoves++}else notice="Эта строка нарушит ограничение ресурса. Выбери строку с минимальным допустимым отношением."}
  if(a==="applyLP"&&tab){E.solution(tab).forEach((v,i)=>ads[chosen()[i].id]=v);learnedLP=learnedLP||lpMoves>0;tab=null;enter=null;notice="Рекламный план перенесён из рабочего листа. Проверь расходы и прогноз зрителей."}
  if(a==="run"&&phase===2){const {s,lim,x}=adData();if(E.feasible(s,lim,x)){report=E.calculate(state,owned,s,x);report.feedback=feedback(E,state,owned,report);archive.push(report);phase=3}}
  if(a==="settle"&&phase===3){state={...state,cash:report.cash,rep:report.rep};phase=state.cash<0?5:4}
  if(a==="upgrade"&&phase===4){const u=E.upgrade(state);if(u)state=u}
  if(a==="next"&&phase===4){if(state.week===2)phase=5;else{state={...state,week:2};owned=[];selected=[];invalidate();report=null;help=false;phase=0}}
  render();
 }
 document.addEventListener("click",ev=>{const b=ev.target.closest("[data-action]");if(b&&!b.disabled)handle(b.dataset.action)});
 root.addEventListener("input",ev=>{const el=ev.target;if(el.matches("[data-ad]")){const v=Number(el.value);ads[el.dataset.ad]=el.value.trim()!==""&&Number.isFinite(v)&&v>=0?v:NaN;tab=null;enter=null;const box=$("lpBox");if(box){box.open=false;$("lpArea").innerHTML=""}const top=$("lpTop");if(top)top.innerHTML="";const {s,lim,x}=adData();const preview=root.querySelector(`[data-preview="${el.dataset.ad}"]`);if(preview){const i=s.findIndex(t=>t.id===el.dataset.ad);if(i>=0)preview.textContent=adPreview(s[i],x[i])}const used=s.reduce((n,t,i)=>n+t.money*x[i],0),hours=s.reduce((n,t,i)=>n+t.hours*x[i],0),valid=E.feasible(s,lim,x)&&Number.isFinite(ads[el.dataset.ad]);$("adResources").innerHTML=mini("Бюджет рекламы",`${fmt(used*E.UNIT)} / ${fmt(lim.money*E.UNIT)}`)+mini("Время команды",`${num(hours)} / ${lim.hours} ч`);$("adWarning").innerHTML=valid?"":note("План превышает ограничения или содержит недопустимый объём.");$("adStatus").textContent=valid?"План допустим. Итоговые продажи увидишь после показов.":"План пока недопустим.";root.querySelector("[data-action=run]").disabled=!valid;root.querySelector("[data-action=compare]").disabled=!valid;}});
 root.addEventListener("toggle",ev=>{if(ev.target.id==="dpBox"&&ev.target.open&&!dp){openDP();drawDP()}if(ev.target.id==="lpBox"&&ev.target.open&&!tab){openLP();drawLP()}},true);
 reset();
}
if(typeof document!=="undefined")boot();
if(typeof module!=="undefined"){module.exports=makeEngine;module.exports.feedback=feedback;}
