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
function boot(){
 const E=makeEngine(),$=id=>document.getElementById(id),root=$("game"),fmt=n=>Math.round(n).toLocaleString("ru-RU")+" ₽",num=n=>Number(n.toFixed(2)).toLocaleString("ru-RU"),time=n=>`${n}:00`;
 let state,owned,selected,ads,phase,report,help,dp,tab,enter,notice,boost,previous,archive;
 const stageNames=["Лицензии","Афиша","Реклама","Итоги","Развитие"];
 function reset(){state=E.initial();owned=[];selected=[];ads={};phase=0;report=null;help=true;dp=null;tab=null;enter=null;notice="";boost={};previous=null;archive=[];render()}
 const slots=()=>E.candidates(state,owned),chosen=()=>slots().filter(s=>selected.includes(s.id)).sort((a,b)=>a.start-b.start),licCost=()=>E.catalog(state).filter(f=>owned.includes(f.id)).reduce((n,f)=>n+f.cost,0);
 const amounts=()=>chosen().map(s=>ads[s.id]??0);
 const btn=(label,action,cls="",disabled=false)=>`<button class="${cls}" data-action="${action}" ${disabled?"disabled":""}>${label}</button>`;
 const note=t=>`<div class="notice">${t}</div>`;
 const mini=(label,value)=>`<div class="metric"><small>${label}</small><strong>${value}</strong></div>`;
 const check=(id)=>selected.includes(id);
 const selectedNames=()=>chosen().map(s=>`${s.name} ${time(s.start)}`).join(" · ");
 function invalidate(keepPrevious=false){ads={};boost={};tab=null;enter=null;dp=null;if(!keepPrevious)previous=null}
 function changeSchedule(ids){if(ids.slice().sort().join()!==selected.slice().sort().join()){selected=ids;invalidate(true)}}
 function seats(vis,cap){return `<div class="seats" role="img" aria-label="Занято ${vis} из ${cap} мест">${Array.from({length:Math.min(cap,52)},(_,i)=>`<i class="${i<vis?"full":""}"></i>`).join("")}</div>`}
 function header(){
  const cash=phase<=2?state.cash:report?.cash??state.cash,rep=phase<=2?state.rep:report?.rep??state.rep;
  $("week").textContent=phase===5?"Финал":`Неделя ${state.week} из 2`;
  $("stats").innerHTML=mini("Касса",fmt(phase===4||phase===5?state.cash:cash))+mini("Репутация",`${phase===4||phase===5?state.rep:rep}/100`)+mini("Зал",`${state.capacity} мест`)+mini("Цель прототипа",`${fmt(E.TARGET)} · ${E.REPTARGET} реп. · улучшение`);
  $("steps").innerHTML=stageNames.map((x,i)=>`<span class="${phase===i?"active":phase>i?"done":""}">${i+1}. ${x}</span>`).join("");
  $("message").textContent=notice;
 }
 function render(){
  header();
  if(phase===0)licences();
  if(phase===1)schedule();
  if(phase===2)advertising();
  if(phase===3)results();
  if(phase===4)development();
  if(phase===5)ending();
 }
 function licences(){
  root.innerHTML=`<div class="section-title"><div><small>ПРОКАТЧИК</small><h2>${state.week===1?"Откроем кинотеатр снова":"Новая афиша, новые зрители"}</h2></div><div class="tag">Аренда и расходы недели: ${fmt(E.OVERHEAD)}</div></div><p>${state.week===1?"Старому залу нужна новая афиша. Купи права хотя бы на один фильм; один договор разрешает несколько показов.":"Спрос изменился. Теперь доступны новые фильмы и больше вариантов времени."}</p><div class="films">${E.catalog(state).map(f=>`<button class="film ${owned.includes(f.id)?"picked":""}" data-action="buy:${f.id}" style="--poster:${f.color}" aria-pressed="${owned.includes(f.id)}"><span class="poster">◈<small>${f.genre}</small></span><strong>${f.name}</strong><span>${f.duration} ч с уборкой · ${fmt(f.cost)}</span><b>${owned.includes(f.id)?"В афише ✓":"Купить лицензию"}</b></button>`).join("")}</div><div class="bottom"><span>Лицензии: <b>${fmt(licCost())}</b> · останется ${fmt(state.cash-licCost())}</span>${btn("Составить афишу →","schedule","primary",!owned.length)}</div>`;
 }
 function schedule(){
  const all=slots(),picks=chosen();
  root.innerHTML=`<div class="section-title"><div><small>КАБИНЕТ ДИРЕКТОРА</small><h2>Составь афишу</h2></div>${btn("Изменить лицензии","licenses","quiet")}</div><p>Зал один. Выбирай сеансы так, чтобы они не накладывались. Прогноз спроса зависит от времени и жанра.</p>${previous?`<p class="hint">Предыдущий рекламный черновик: ${previous.names} · чистый вклад ${fmt(previous.value)}. Сравни с новым планом после распределения рекламы.</p>`:""}<div class="timeline"><div class="hours">${Array.from({length:10},(_,i)=>`<span>${12+i}:00</span>`).join("")}</div><div class="track">${picks.map(s=>`<div class="block" style="grid-column:${s.start-11}/span ${s.duration};background:${s.color}" title="${s.name}">${s.name}</div>`).join("")}</div></div><div class="schedule-list">${all.map(s=>{const blocked=!check(s.id)&&picks.some(t=>!E.compatible(t,s));return `<button class="slot ${check(s.id)?"picked":""} ${blocked?"conflict":""}" data-action="slot:${s.id}" aria-pressed="${check(s.id)}"><span class="slot-time">${time(s.start)}–${time(s.end)}</span><span><b>${s.name}</b><small>${s.genre} · ${s.demand}/${state.capacity} ожидаемых зрителей</small></span><span>${fmt(s.value+(boost[s.id]||0))}<small>${check(s.id)?"В афише":blocked?"Пересекается":"Вклад"}</small></span></button>`}).join("")}</div><div class="bottom"><span>Показов: <b>${picks.length}</b> · вклад без новых лицензий и аренды: ${fmt(picks.reduce((n,s)=>n+s.value+(boost[s.id]||0),0))}</span>${btn("Рекламный кабинет →","ads","primary",!picks.length)}</div><details id="dpBox" ${dp?"open":""}><summary>Планировщик афиши · принцип Беллмана</summary><div id="dpArea"></div></details>`;
  if(dp)drawDP();
 }
 function drawDP(){
   const area=$("dpArea"),rows=dp.rows,i=dp.i,done=i===rows.length;
   const trace=dp.steps.map((x,k)=>`<div class="trace"><span>${rows[k].s.name} ${time(rows[k].s.start)}</span><b>${x.choice==="take"?"Добавлен":"Пропущен"} · ${fmt(x.value)}</b></div>`).join("");
   let inner=`<p>Для каждого сеанса сравни два способа: оставить лучший из уже рассмотренных планов или взять этот сеанс вместе с совместимым предыдущим планом. Это принцип Беллмана.</p><div class="small-row">${btn("Начать расчёт заново","dpReset","quiet")}${state.week===1?btn(help?"Подсказки: вкл.":"Подсказки: выкл.","help","quiet"):""}</div>${trace}`;
   if(!done){const r=rows[i],skip=dp.values[i],take=dp.values[r.p]+r.v;inner+=`<div class="panel2"><small>ШАГ ${i+1}/${rows.length}</small><h3>${r.s.name} · ${time(r.s.start)}–${time(r.s.end)}</h3><div class="choice-grid"><div><span>Оставить предыдущую афишу</span><strong>${fmt(skip)}</strong>${btn("Оставить","dp:skip")}</div><div><span>Добавить этот показ к совместимому плану (${r.p?`после шага ${r.p}`:"пустая афиша"})</span><strong>${fmt(dp.values[r.p])} + ${fmt(r.v)}</strong>${btn("Добавить","dp:take")}</div></div>${help?`<p class="hint">Сравни итог двух ветвей: ${fmt(skip)} и ${fmt(take)}. Более высокий вклад выгоднее для этой части афиши; выбор сохраняется в следующем шаге.</p>`:""}</div>`}
   else inner+=`<div class="panel2"><b>Твой черновик: ${fmt(dp.values.at(-1))}</b><p>${dp.plans.at(-1).map(id=>rows.find(r=>r.s.id===id).s.name+" "+time(rows.find(r=>r.s.id===id).s.start)).join(" · ")||"Пустая афиша"}</p>${btn("Перенести мою афишу","applyDP","primary")}</div>`;
   area.innerHTML=inner;
 }
 function openDP(){dp={rows:E.bellmanRows(slots(),boost),i:0,values:[0],plans:[[]],steps:[]}}
 function adData(){const s=chosen(),lim=E.limits(state,owned,s);return {s,lim,x:amounts()}}
 function advertising(){
  const {s,lim,x}=adData(),used=s.reduce((n,t,i)=>n+t.money*x[i],0),hours=s.reduce((n,t,i)=>n+t.hours*x[i],0),valid=E.feasible(s,lim,x);
  root.innerHTML=`<div class="section-title"><div><small>РЕКЛАМНЫЙ КАБИНЕТ</small><h2>Расскажи о показах</h2></div>${btn("Вернуться к афише","backSchedule","quiet")}</div><p>У рекламы есть цена и время сотрудников. У каждого сеанса — свой прирост зрителей и свободные места. Выбери объёмы рекламных пакетов.</p><div class="resources" id="adResources">${mini("Бюджет рекламы",`${fmt(used*E.UNIT)} / ${fmt(lim.money*E.UNIT)}`)}${mini("Время команды",`${num(hours)} / ${lim.hours} ч`)}</div><div class="ad-list">${s.map((t,i)=>`<div class="ad-card"><div><b>${t.name} · ${time(t.start)}</b><small>${t.demand} зрителей без рекламы · свободно ${state.capacity-t.demand} мест</small><small>Пакет: ${fmt(t.money*E.UNIT)}, ${t.hours} ч, около +${t.rate} зрителей</small></div><div class="stepper">${btn("−","ad:"+t.id+":-","quiet",x[i]<=0)}<input aria-label="Рекламные пакеты ${t.name} ${time(t.start)}" data-ad="${t.id}" type="number" step="any" min="0" value="${Number.isFinite(x[i])?Number(x[i].toFixed(6)):""}">${btn("+","ad:"+t.id+":+","quiet")}</div></div>`).join("")}</div><div id="adWarning">${valid?"":note("План превышает бюджет, рабочее время или число свободных мест. Измени объёмы.")}</div><div class="bottom"><span id="adStatus">${valid?"План допустим.":"План пока недопустим."} Итоговые продажи увидишь после показов.</span>${btn("Открыть кинотеатр →","run","primary",!valid)}</div><details id="lpBox" ${tab?"open":""}><summary>Рабочий лист рекламного менеджера · симплекс-метод</summary><div id="lpArea"></div></details><div class="small-row">${btn("Сравнить с другой афишей","compare","quiet",!valid)}${previous?`<span class="muted">Предыдущий черновик: ${previous.names} · прогноз чистого вклада ${fmt(previous.value)}</span>`:""}</div>`;
  if(tab)drawLP();
 }
 function variable(t,i){if(i<t.n)return "x"+(i+1);return "s"+(i-t.n+1)}
 function drawLP(){
  const area=$("lpArea"),{s}=adData(),t=tab,rr=enter===null?[]:E.ratios(t,enter),low=rr.length?Math.min(...rr.map(x=>x.ratio)):Infinity;
  const rows=["Бюджет","Часы",...s.map(v=>"Места "+time(v.start))];
  area.innerHTML=`<p>Начинаем с нулевой рекламы. x — объёмы пакетов, s — остатки ресурсов. Отрицательный коэффициент в строке цели показывает направление, которое может увеличить ожидаемый чистый вклад. Выбери столбец, затем строку с наименьшим допустимым отношением остатка к расходу.</p><div class="small-row">${btn("Новый лист","lpReset","quiet")}${state.week===1?btn(help?"Подсказки: вкл.":"Подсказки: выкл.","help","quiet"):""}</div><div class="legend">${s.map((v,i)=>`x${i+1} — ${v.name} ${time(v.start)}`).join(" · ")}</div><div class="scroll"><table class="simplex"><thead><tr><th>Базис</th>${Array.from({length:t.n+t.m},(_,i)=>`<th>${btn(variable(t,i),"enter:"+i,enter===i?"picked":"quiet",t.basis.includes(i))}</th>`).join("")}<th>Остаток</th>${enter===null?"":"<th>Отношение</th>"}</tr></thead><tbody>${t.mat.map((r,i)=>`<tr><th>${i===t.m?"Цель":variable(t,t.basis[i])+" · "+rows[i]}</th>${r.map((v,j)=>`<td class="${enter===j?"highlight":""}">${num(v)}</td>`).join("")}${enter===null?"":i===t.m?"<td>—</td>":`<td>${rr.some(z=>z.i===i)?btn(num(rr.find(z=>z.i===i).ratio),"pivot:"+i,"quiet"):"—"}</td>`}</tr>`).join("")}</tbody></table></div>${help?`<p class="hint">${enter===null?"Сначала выбери столбец с отрицательным коэффициентом в строке цели.":Number.isFinite(low)?`Минимальное отношение: ${num(low)}. Этот ресурс исчерпается первым.`:"Нет допустимого поворота."}</p>`:""}<p>Текущий план листа: ${E.solution(t).map((v,i)=>`x${i+1}=${num(v)}`).join(" · ")}</p>${btn("Перенести текущий план","applyLP","primary")}<small class="muted"> Можно остановиться на любом допустимом базисе.</small>`;
 }
 function openLP(){const {s,lim}=adData();tab=E.tableau(E.linear(s,lim));enter=null}
 function results(){
  const r=report;
  const missing=slots().filter(s=>!selected.includes(s.id)&&s.demand>=Math.ceil(state.capacity*.7)&&!r.shows.some(t=>t.film===s.film&&t.start===s.start)).sort((a,b)=>b.demand-a.demand)[0];
  const idle=10-r.shows.reduce((n,s)=>n+s.duration,0);
  root.innerHTML=`<div class="section-title"><div><small>ВЕЧЕР ПОСЛЕ ПОКАЗОВ</small><h2>${r.profit>=0?"Касса закрылась с прибылью":"Неделя вышла в минус"}</h2></div><div class="tag ${r.profit<0?"bad":""}">${r.profit>=0?"+":""}${fmt(r.profit)}</div></div><div class="resources">${mini("Билеты",fmt(r.revenue))}${mini("Реклама",fmt(r.ads))}${mini("Лицензии, показы и аренда",fmt(r.licenses+r.service+E.OVERHEAD))}${mini("Репутация",`${r.repChange>=0?"+":""}${r.repChange}`)}</div><div class="reports">${r.shows.map(s=>`<article class="panel2"><div class="report-title"><b>${s.name}</b><span>${time(s.start)} · ${s.visitors}/${state.capacity}</span></div>${seats(s.visitors,state.capacity)}<div class="muted">До рекламы: ${s.demand} · пришло дополнительно: ${s.extra} · затраты ${fmt(s.ad)}.</div><p>${s.visitors===state.capacity?"«Еле успели купить последние билеты!»":s.visitors>=state.capacity*.75?"«Хороший показ, в зале почти не осталось мест».":s.visitors<state.capacity*.5?"«В зале было непривычно пусто».":"«На сеансе было достаточно свободных мест»."}</p>${s.extra===0&&s.visitors<state.capacity?`<small>Администратор: на этот показ не пришло дополнительных зрителей из рекламы.</small>`:s.extra>0?`<small>Администратор: реклама принесла ${fmt(s.extra*E.PRICE)} выручки при затратах ${fmt(s.ad)}.</small>`:""}</article>`).join("")}</div><div class="panel2"><b>Записка администратора</b><p>${missing?`На ${missing.name} в ${time(missing.start)} ожидался высокий спрос, но этого показа не было в афише. `:""}Зал был занят ${10-idle} из 10 доступных часов. ${idle>5?"Часть времени зал простаивал, хотя аренда оплачена целиком.":"Время зала использовано плотно."} ${r.avg>=.75?"Посетители хорошо отреагировали на программу.":"Есть запас для роста посещаемости."}</p></div><div class="bottom"><span>Касса после недели: <b>${fmt(r.cash)}</b></span>${btn(r.cash<0?"Завершить":"К развитию кинотеатра →","settle","primary")}</div>`;
 }
 function development(){
  root.innerHTML=`<div class="section-title"><div><small>РАЗВИТИЕ</small><h2>${state.week===1?"Зал пора обновить":"Последняя проверка кассы"}</h2></div></div><p>Новые кресла добавят 12 мест и улучшат базовый спрос. Это изменит доступную вместимость и рекламные ограничения следующей недели.</p><div class="panel2 upgrade"><div><b>Новые кресла</b><p>${state.upgraded?"Установлены. Зал на "+state.capacity+" мест.":"40 → 52 места · "+fmt(E.UPGRADE)}</p>${seats(state.capacity,state.capacity)}</div>${btn(state.upgraded?"Уже установлены":"Купить кресла","upgrade","primary",state.upgraded||state.cash<E.UPGRADE)}</div><div class="bottom"><span>Цель: ${fmt(E.TARGET)}, репутация ${E.REPTARGET}, улучшение.</span>${btn(state.week===1?"Следующая неделя →":"Подвести итоги →","next","primary")}</div>`;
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
  if(a==="dpReset"&&phase===1)openDP();
  if(a==="dp"&&dp&&dp.i<dp.rows.length){const i=dp.i,r=dp.rows[i],take=id==="take",value=take?dp.values[r.p]+r.v:dp.values[i];dp.values.push(value);dp.plans.push(take?[...dp.plans[r.p],r.s.id]:[...dp.plans[i]]);dp.steps.push({choice:id,value});dp.i++}
  if(a==="applyDP"&&dp&&dp.i===dp.rows.length){const ids=dp.plans.at(-1);changeSchedule(ids)}
  if(a==="help"&&state.week===1)help=!help;
  if(a==="ads"&&phase===1&&selected.length)phase=2;
  if(a==="backSchedule"&&phase===2){boost={};phase=1;dp=null}
  if(a==="compare"&&phase===2){const {s,lim,x}=adData();if(E.feasible(s,lim,x)){boost=Object.fromEntries(s.map((t,i)=>[t.id,(t.rate*E.PRICE-t.money*E.UNIT)*x[i]]));previous={names:selectedNames(),value:s.reduce((n,t)=>n+t.value+boost[t.id],0)};phase=1;dp=null;notice="Текущая афиша учитывает рекламу. При замене показов рекламный план будет сброшен."}}
  if(a==="ad"&&phase===2){ads[id]=Math.max(0,(ads[id]||0)+(dir==="+"?.25:-.25));tab=null;enter=null}
  if(a==="lpReset"&&phase===2)openLP();
  if(a==="enter"&&tab){enter=Number(id)}
  if(a==="pivot"&&tab&&enter!==null){const next=E.pivot(tab,enter,Number(id));if(next){tab=next;enter=null}else notice="Эта строка нарушит ограничение ресурса. Выбери строку с минимальным допустимым отношением."}
  if(a==="applyLP"&&tab){E.solution(tab).forEach((v,i)=>ads[chosen()[i].id]=v);notice="Рекламный план перенесён из рабочего листа."}
  if(a==="run"&&phase===2){const {s,lim,x}=adData();if(E.feasible(s,lim,x)){report=E.calculate(state,owned,s,x);archive.push(report);phase=3}}
  if(a==="settle"&&phase===3){state={...state,cash:report.cash,rep:report.rep};phase=state.cash<0?5:4}
  if(a==="upgrade"&&phase===4){const u=E.upgrade(state);if(u)state=u}
  if(a==="next"&&phase===4){if(state.week===2)phase=5;else{state={...state,week:2};owned=[];selected=[];invalidate();report=null;help=false;phase=0}}
  render();
 }
 document.addEventListener("click",ev=>{const b=ev.target.closest("[data-action]");if(b&&!b.disabled)handle(b.dataset.action)});
 root.addEventListener("input",ev=>{const el=ev.target;if(el.matches("[data-ad]")){const v=Number(el.value);ads[el.dataset.ad]=el.value.trim()!==""&&Number.isFinite(v)&&v>=0?v:NaN;tab=null;enter=null;const box=$("lpBox");if(box){box.open=false;$("lpArea").innerHTML=""}const {s,lim,x}=adData();const used=s.reduce((n,t,i)=>n+t.money*x[i],0),hours=s.reduce((n,t,i)=>n+t.hours*x[i],0),valid=E.feasible(s,lim,x)&&Number.isFinite(ads[el.dataset.ad]);$("adResources").innerHTML=mini("Бюджет рекламы",`${fmt(used*E.UNIT)} / ${fmt(lim.money*E.UNIT)}`)+mini("Время команды",`${num(hours)} / ${lim.hours} ч`);$("adWarning").innerHTML=valid?"":note("План превышает ограничения или содержит недопустимый объём.");$("adStatus").textContent=valid?"План допустим. Итоговые продажи увидишь после показов.":"План пока недопустим.";root.querySelector("[data-action=run]").disabled=!valid;root.querySelector("[data-action=compare]").disabled=!valid;}});
 root.addEventListener("toggle",ev=>{if(ev.target.id==="dpBox"&&ev.target.open&&!dp){openDP();drawDP()}if(ev.target.id==="lpBox"&&ev.target.open&&!tab){openLP();drawLP()}},true);
 reset();
}
if(typeof document!=="undefined")boot();
if(typeof module!=="undefined")module.exports=makeEngine;
