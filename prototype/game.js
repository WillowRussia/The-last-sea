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
 const initial=(seed=20261215)=>({week:1,cash:5000,rep:35,capacity:40,upgraded:false,buffet:false,price:45,special:false,free:false,seed,observations:[],estimates:{},decision:null,incidentDeckVersion:1,projector:false,facade:false,sound:false,lobby:false});
 
 const groups=[
 {id:"students",name:"Студенты",person:"Студент",genres:["Комедия","Фантастика"],channels:{social:1.6,poster:.85,paper:.35,flyer:1.2}},
 {id:"families",name:"Семьи",person:"Родитель",genres:["Семейный","Приключения","Комедия"],channels:{social:1.1,poster:1.3,paper:.8,flyer:1.2}},
 {id:"workers",name:"Работающие взрослые",person:"Зритель после работы",genres:["Триллер","Драма","Приключения"],channels:{social:1.15,poster:1.45,paper:1,flyer:.7}},
 {id:"regulars",name:"Постоянные гости",person:"Постоянный зритель",genres:["Драма","Приключения"],channels:{social:.45,poster:1,paper:1.8,flyer:1.05}}];
 const channels=[
 {id:"social",name:"Соцсети",money:1,hours:2,scale:1.15,desc:"Публикации и обсуждения в городских сообществах."},
 {id:"poster",name:"Уличные афиши",money:2,hours:1,scale:1.35,desc:"Плакаты рядом с остановками и магазинами."},
 {id:"paper",name:"Районная газета",money:1.5,hours:1,scale:1.1,desc:"Объявление в местной газете."},
 {id:"flyer",name:"Листовки",money:1,hours:2.5,scale:1.25,desc:"Раздача листовок на улицах района."}];
 const improvements=[
 {id:"upgraded",name:"Удобные кресла",cost:1050,week:1,desc:"12 дополнительных мест и комфорт."},
 {id:"buffet",name:"Буфет",cost:1250,week:3,desc:"Дополнительная чистая маржа 8 ₽ с посетителя."},
 {id:"projector",name:"Новый проектор",cost:1800,week:3,desc:"Снижает риск технического сбоя и привлекает любителей кино."},
 {id:"facade",name:"Обновление фасада",cost:1400,week:3,desc:"Прохожие чаще замечают кинотеатр и афиши."},
 {id:"sound",name:"Акустика",cost:1600,week:4,desc:"Привлекает поклонников приключений и фантастики."},
 {id:"lobby",name:"Ремонт фойе",cost:1200,week:3,desc:"Повышает лояльность семей и постоянных гостей."}];
 const incidents=[
 {id:"competitor",title:"Конкурент по соседству",news:"Новый кинотеатр объявил скидки на билеты.",choices:[{id:"ignore",label:"Оставить всё как есть",cost:0,text:"Часть чувствительных к цене зрителей может уйти."},{id:"loyalty",label:"Раздать купоны постоянным гостям",cost:150,text:"Поможет удержать привычную аудиторию."},{id:"promo",label:"Договориться о продвижении в районе",cost:210,text:"Больше возможностей для рекламы на этой неделе."}]},
 {id:"school",title:"Предложение школьного клуба",news:"Родительский комитет ищет кинотеатр для совместного похода.",choices:[{id:"ignore",label:"Отказаться",cost:0,text:"Обычная программа недели."},{id:"group",label:"Подготовить семейную программу",cost:120,text:"Семьи особенно заинтересуются дневными сеансами."}]},
 {id:"technical",title:"Письмо от киномеханика",news:"Старый проектор начал работать с перебоями.",choices:[{id:"ignore",label:"Пока отложить ремонт",cost:0,text:"Возможны проблемы во время одного из показов."},{id:"service",label:"Провести обслуживание",cost:350,text:"Техническая проблема будет устранена."}]},
 {id:"staff",title:"Сотрудник заболел",news:"На этой неделе рекламная команда работает в сокращённом составе.",choices:[{id:"ignore",label:"Справиться своими силами",cost:0,text:"Меньше времени на размещение объявлений."},{id:"hire",label:"Нанять помощника",cost:180,text:"Восстановит рабочее время команды."}]},
 {id:"club",title:"Письмо местного киноклуба",news:"Клуб предлагает рассказать своим участникам о тематических показах.",choices:[{id:"ignore",label:"Не участвовать",cost:0,text:"Обычный спрос."},{id:"partner",label:"Поддержать встречу киноклуба",cost:160,text:"Поклонники жанра недели охотнее придут на сеансы."}]},
 {id:"roadworks",title:"Ремонт улицы",news:"Возле кинотеатра начались дорожные работы. Привычный вход со стороны остановки закрыт.",choices:[{id:"ignore",label:"Оставить вход без изменений",cost:0,text:"Части прохожих будет трудно найти дорогу."},{id:"signs",label:"Разместить указатели к боковому входу",cost:140,text:"Поможет посетителям найти кинотеатр."}]},
 {id:"university",title:"Студенческая неделя",news:"Университет организует неделю культурного досуга. Студсовет ищет партнёров для вечерних мероприятий.",choices:[{id:"ignore",label:"Работать по обычной программе",cost:0,text:"Дополнительной поддержки студсовета не будет."},{id:"campus",label:"Договориться со студсоветом",cost:130,text:"Вечерние комедии и фантастика заинтересуют больше студентов."}]},
 {id:"radio",title:"Эфир местного радио",news:"Радиостанция предлагает рассказать о кинотеатре в культурной рубрике.",choices:[{id:"ignore",label:"Отказаться от эфира",cost:0,text:"Продвижение останется прежним."},{id:"broadcast",label:"Заказать интервью о репертуаре",cost:170,text:"О кинотеатре услышат новые жители, особенно будущие вечерние посетители."}]},
 {id:"printer",title:"Предложение типографии",news:"Местная типография освобождает тиражные мощности и предлагает скидку на печать.",choices:[{id:"ignore",label:"Сохранить обычные тарифы",cost:0,text:"Стоимость рекламных материалов не изменится."},{id:"printdeal",label:"Оплатить доступ к льготному тиражу",cost:45,text:"Уличные афиши и листовки будут дешевле на этой неделе."}]},
 {id:"volunteers",title:"Помощь жителей района",news:"Активисты готовы помочь распространять афиши и объявления, если кинотеатр возьмёт на себя организацию.",choices:[{id:"ignore",label:"Поблагодарить и отказаться",cost:0,text:"Рекламная команда работает в обычном режиме."},{id:"volunteer",label:"Организовать работу добровольцев",cost:80,text:"У команды появится дополнительное время для продвижения."}]},
 {id:"fair",title:"Ярмарка на городской площади",news:"Днём в районе пройдёт ярмарка. Многие семьи собираются провести время на улице.",choices:[{id:"ignore",label:"Не участвовать в ярмарке",cost:0,text:"Дневные показы могут потерять часть зрителей."},{id:"fairbooth",label:"Открыть стенд кинотеатра",cost:150,text:"Посетители ярмарки узнают о кино; появится интерес к более поздним показам."}]},
 {id:"blogger",title:"Визит городского блогера",news:"Автор местного культурного сообщества предлагает рассказать о возрождении кинотеатра.",choices:[{id:"ignore",label:"Не приглашать блогера",cost:0,text:"Продвижение в интернете останется прежним."},{id:"blogvisit",label:"Организовать встречу и обзор афиши",cost:120,text:"Публикации кинотеатра в соцсетях получат больший отклик."}]}];
 function incident(s){
 if(s.week<3)return null;
 const anchor=s.incidentAnchor;
 if(anchor&&s.week===anchor.week)return incidents.find(v=>v.id===anchor.id)||null;
 let remaining=incidents.filter(v=>!anchor?.used.includes(v.id)),last=anchor?.id||null,picked=null;
 const first=anchor?Math.max(3,anchor.week+1):3;
 for(let week=first;week<=s.week;week++){
  if(!remaining.length)remaining=incidents.slice();
  const eligible=remaining.filter(v=>v.id!==last);
  const pool=eligible.length?eligible:remaining;
  picked=pool[drawInt(s.seed,"incident-deck:"+week,0,pool.length-1)];
  remaining=remaining.filter(v=>v.id!==picked.id);last=picked.id;
 }
 return picked;
 }
 function migrateIncidents(s,history,phase){
 if(s.incidentDeckVersion===1)return s;
 if(s.week<3)return {...s,incidentDeckVersion:1};
 // Preserve the event from the previous release for a week already in progress.
 const old=incidents[drawInt(s.seed,"incident:"+s.week,0,4)];
 const past=history.slice(0,([3,4,5,7].includes(phase)&&history.length)?-1:history.length);
 const used=[...new Set([...past.map(r=>incidents.find(v=>v.title===r.incident)?.id).filter(Boolean),old.id])];
 return {...s,incidentDeckVersion:1,incidentAnchor:{week:s.week,id:old.id,used}};
 }
 function incidentDemand(s,f,start){
 const id=incident(s)?.id,choice=decision(s)?.id;
 if(id==="roadworks")return choice==="signs"?0:-4;
 if(id==="university"&&choice==="campus"&&start>=16&&["Комедия","Фантастика"].includes(f.genre))return 6;
 if(id==="radio"&&choice==="broadcast")return start>=16?5:2;
 if(id==="fair")return start<16?(choice==="fairbooth"?-1:-5):(choice==="fairbooth"?5:0);
 return 0;
 }
 function decision(s){const inc=incident(s);return inc?.choices.find(c=>c.id===s.decision)||inc?.choices[0]||null}
 function has(s,id){return !!s[id]}
 function upgradeCount(s){return improvements.filter(u=>has(s,u.id)).length}
 function buyImprovement(s,id){const u=improvements.find(x=>x.id===id);if(!u||has(s,id)||s.week<u.week||s.cash<u.cost)return null;return {...s,[id]:true,cash:s.cash-u.cost,capacity:s.capacity+(id==="upgraded"?12:0)}}
 function won(s){return s.cash>=TARGET&&s.rep>=REPTARGET&&upgradeCount(s)>=2}
 function budget(s){return ADLIMIT+(s.week>=5?60:0)+(s.decision==="promo"?90:0)}
 function workHours(s){return STAFF+(s.week>=5?2:0)-(incident(s)?.id==="staff"&&s.decision!=="hire"?3:0)+(s.decision==="volunteer"?4:0)}
 function audienceWeights(s,f,start){return groups.map(g=>{let w=g.genres.includes(f.genre)?1.65:.75;if(g.id==="families")w*=start<16?1.6:.55;if(g.id==="workers")w*=start>=16?1.65:.65;if(g.id==="students")w*=start>=16?1.25:.9;if(g.id==="regulars")w*=start<17?1.15:.85;if(ticket(s)===55&&["students","families"].includes(g.id))w*=.7;if(ticket(s)===35&&g.id==="students")w*=1.3;if(s.buffet&&g.id==="families")w*=1.2;if(s.lobby&&["families","regulars"].includes(g.id))w*=1.25;if(s.decision==="group"&&g.id==="families"&&start<16)w*=1.6;if(s.decision==="loyalty"&&g.id==="regulars")w*=1.3;return w})}
 function split(total,weights){const sum=weights.reduce((a,b)=>a+b,0);if(!sum)return weights.map(()=>0);const raw=weights.map(w=>total*w/sum),out=raw.map(Math.floor);let left=total-out.reduce((a,b)=>a+b,0);for(const i of raw.map((v,i)=>i).sort((a,b)=>(raw[b]-out[b])-(raw[a]-out[a])||a-b)){if(left--<=0)break;out[i]++}return out}
 function filmType(f){return ["l","d"].includes(f.id)?"Классика":["s","o","k"].includes(f.id)?"Премьера":"Независимое кино"}
 function popularity(s,f){const history=(s.observations||[]).filter(h=>h.film===f.id),times=history.length,last=history.at(-1),type=filmType(f),age=Math.max(0,s.week-({s:1,o:2,k:3}[f.id]||1)),fatigue=Math.min(11,Math.floor(times*(type==="Классика"?.7:1.55))),returning=last&&s.week-(last.week||s.week)>=3?4:0,buzz=type==="Независимое кино"?Math.min(5,history.filter(h=>h.fill>=.75).length*2):0,novelty=type==="Премьера"?Math.max(-5,5-age*2):0;return -fatigue+returning+buzz+novelty}
 function demandAdjustment(s,f,start){const weights=audienceWeights(s,f,start);return Math.round((weights.reduce((a,b)=>a+b,0)-4.5)*2)+popularity(s,f)+(s.facade?2:0)+(s.projector?1:0)+(s.sound&&["Приключения","Фантастика"].includes(f.genre)?4:0)+(s.lobby?1:0)+(incident(s)?.id==="competitor"&&!s.decision||incident(s)?.id==="competitor"&&s.decision==="ignore"?-3:0)+(s.decision==="partner"&&event(s).genre===f.genre?5:0)+incidentDemand(s,f,start)}
 function adOptions(state,slots){return slots.flatMap(s=>channels.filter(c=>state.week>2||c.id==="social"||c.id==="poster").map(c=>{
 const weights=audienceWeights(state,s,s.start),affinity=weights.reduce((n,w,i)=>n+w*groups[i].channels[c.id],0)/weights.reduce((a,b)=>a+b,0);
 const actualRate=clamp(Math.round(s.actualRate*c.scale*affinity+(state.facade&&c.id==="poster"?2:0)+(state.decision==="blogvisit"&&c.id==="social"?3:0)),1,13),id=s.id+"~"+c.id,money=state.decision==="printdeal"&&["poster","flyer"].includes(c.id)?c.money*.5:c.money;
 const h=(state.observations||[]).filter(h=>h.channel===c.id&&Number.isFinite(h.response)),same=h.filter(h=>h.genre===s.genre),recent=(same.length?same:h).slice(-5);
 const manual=state.estimates?.[id]?.rate,prior=oldAdRate(s,c),estimated=clamp(manual??(recent.length?Math.round(recent.reduce((n,h)=>n+h.response,0)/recent.length):prior),1,15),rateSource=manual!==undefined?"Твоя оценка":recent.length?`Журнал рекламы · ${same.length?"этот жанр":"другие жанры"} · ${recent.length} наблюд.`:"Записи прежнего рекламного менеджера",rateReference=recent.length?recent.map(h=>Number(h.response.toFixed(1))).join(", ")+" зр./пакет":prior+" зр./пакет в старых записях";
 return {...s,id,showId:s.id,channel:c.id,channelName:c.name,channelDesc:c.desc,money,hours:c.hours,rate:estimated,rateSource,rateReference,adForecastLow:Math.max(1,estimated-3),adForecastHigh:estimated+3,actualRate,rateLow:Math.max(1,actualRate-2),rateHigh:actualRate+2,cap:budget(state)/(money*UNIT),groupWeights:weights.map((w,i)=>w*groups[i].channels[c.id])}
 }))}
 function adLimits(state,owned,opts){return {money:Math.min(budget(state),Math.max(0,state.cash-licenseCost(state,owned)-overhead(state)))/UNIT,hours:workHours(state),caps:opts.map(o=>o.cap)}}
 function adLinear(opts,lim){const ids=[...new Set(opts.map(o=>o.showId))],n=opts.length;return {n,A:[opts.map(o=>o.money),opts.map(o=>o.hours),...ids.map(id=>opts.map(o=>o.showId===id?o.rate:0))],b:[lim.money,lim.hours,...ids.map(id=>{const o=opts.find(o=>o.showId===id);return Math.max(0,o.unitCapacity-o.demand)})],c:opts.map(o=>o.rate*o.unitValue-o.money*UNIT)}}
 function runWeek(state,owned,slots,opts,x){
 if(!validSchedule(slots)||!feasible(opts,adLimits(state,owned,opts),x))throw Error("invalid plan");
 const shows=slots.map((s,si)=>{
 const weights=audienceWeights(state,s,s.start),base=drawInt(state.seed,s.id+":base",s.baseLow,s.baseHigh);
 const orders=opts.map((o,i)=>({o,x:x[i]})).filter(z=>z.o.showId===s.id&&z.x>EPS).map(({o,x})=>({channel:o.channel,channelName:o.channelName,packages:x,cost:x*o.money*UNIT,potential:Math.round(drawInt(state.seed,o.id+":ad",o.rateLow,o.rateHigh)*x),weights:o.groupWeights}));
 const potentialExtra=orders.reduce((n,o)=>n+o.potential,0);
 const failed=incident(state)?.id==="technical"&&state.decision!=="service"&&!state.projector&&si===0&&drawInt(state.seed,"fault:"+state.week,0,3)===0;
 const demand=failed?0:base,extra=failed?0:Math.min(state.capacity-demand,potentialExtra),accepted=split(extra,orders.map(o=>o.potential)),segments=split(demand,weights);
 orders.forEach((o,i)=>{o.extra=accepted[i];o.segments=split(o.extra,o.weights);o.segments.forEach((v,j)=>segments[j]+=v);delete o.weights});
 const visitors=demand+extra,ad=orders.reduce((n,o)=>n+o.cost,0);
 return {...s,demand,extra,potentialExtra,packages:orders.reduce((n,o)=>n+o.packages,0),orders,segments,failed,visitors,ad,revenue:visitors*ticket(state),buffet:state.buffet?visitors*8:0,margin:visitors*perVisitor(state)-SERVICE-ad};
 });
 const licenses=licenseCost(state,owned),revenue=shows.reduce((n,s)=>n+s.revenue,0),buffet=shows.reduce((n,s)=>n+s.buffet,0),ads=shows.reduce((n,s)=>n+s.ad,0),service=shows.length*SERVICE,fixed=overhead(state),profit=revenue+buffet-ads-service-licenses-fixed;
 const attendance=shows.reduce((n,s)=>n+s.visitors,0),avg=shows.length?attendance/(shows.length*state.capacity):0,raw=shows.length?Math.round((avg-.5)*12)+Math.min(3,shows.length)-(ticket(state)===55?2:0)+(state.lobby?1:0)-shows.filter(s=>s.failed).length*3:-5,rep=clamp(state.rep+raw,0,100);
 return {shows,licenses,revenue,buffet,ads,service,fixed,profit,cash:state.cash+profit,rep,repChange:rep-state.rep,avg,attendance,incident:incident(state)?.title||"",incidentId:incident(state)?.id||"",decision:decision(state)?.label||""};
 }

 function event(state){const types=[{name:"Возвращение кинотеатра",genre:"",bonus:0},{name:"Сарафанное радио",genre:"Фантастика",bonus:3},{name:"Семейные выходные",genre:"Семейный",bonus:7},{name:"Вечер триллеров",genre:"Триллер",bonus:7},{name:"Неделя комедий",genre:"Комедия",bonus:7},{name:"Фестиваль фантастики",genre:"Фантастика",bonus:8},{name:"Дождливые дни",genre:"",bonus:4},{name:"Последний шанс",genre:"Драма",bonus:6}];return types[(state.week-1)%types.length]}
 function catalog(state){if(state.week===1)return films.slice(0,3);if(state.week===2)return films.slice(0,4);return films.filter((f,i)=>f.genre===event(state).genre||i===0||i===2||((i+state.week)%3!==0)).map(f=>({...f,cost:f.cost+Math.max(0,state.week-2)%3*40}));}
 const licenseCost=(state,owned)=>catalog(state).filter(f=>owned.includes(f.id)).reduce((n,f)=>n+f.cost,0);
 const ticket=state=>state.price||PRICE;
 const perVisitor=state=>ticket(state)+(state.buffet?8:0);
 const overhead=state=>OVERHEAD+(state.week>=3?700:0)+(state.week>=5?400:0)+(state.special?180:0)+(decision(state)?.cost||0);
 function scenario(state){if(state.week<=2)return weekSlots[state.week-1].map(([id,start,,,money,hours])=>{const f=films.find(v=>v.id===id);return [id,start,marketBase(state,f,start),marketRate(state,f,start),money,hours]});const list=catalog(state),ev=event(state);let rnd=(state.seed+state.week*9301)>>>0;const rand=n=>{rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return (rnd>>>8)%n};const rows=[];for(let i=0;i<9;i++){const start=12+i,eligible=list.filter(f=>start+f.duration<=22);const f=eligible[rand(eligible.length)];const base=marketBase(state,f,start);rows.push([f.id,start,base,marketRate(state,f,start),1+rand(2),1+rand(2)])}for(const f of list){if(!rows.some(r=>r[0]===f.id)){const start=14+rand(5);rows.push([f.id,start,marketBase(state,f,start),marketRate(state,f,start),1+rand(2),1+rand(2)])}}return rows;}
 
 const oldLedger=[
 {genre:"Приключения",day:23,evening:30},{genre:"Триллер",day:25,evening:33},
 {genre:"Комедия",day:22,evening:31},{genre:"Фантастика",day:25,evening:32},
 {genre:"Семейный",day:30,evening:22},{genre:"Драма",day:23,evening:28}];
 const oldAds=[
 {id:"social",usual:6,genres:["Комедия","Фантастика"],note:"Молодёжь делилась публикациями о комедиях и фантастике."},
 {id:"poster",usual:6,genres:["Триллер","Приключения","Драма"],note:"Афиши у остановок замечали по дороге с работы."},
 {id:"paper",usual:4,genres:["Драма","Приключения"],note:"Районную газету читали давние гости кинотеатра."},
 {id:"flyer",usual:5,genres:["Семейный","Комедия"],note:"Листовки около магазинов и школ интересовали семьи."}];
 const oldDemand=(f,start)=>oldLedger.find(v=>v.genre===f.genre)[start<16?"day":"evening"];
 function oldAdRate(f,c){const row=oldAds.find(v=>v.id===c.id);return row.usual+(row.genres.includes(f.genre)?1:0)}
 const localTaste={"Приключения":[24,29],"Триллер":[26,34],"Комедия":[23,30],"Фантастика":[25,33],"Семейный":[31,22],"Драма":[24,29]};
 function marketBase(s,f,start){const trend=event(s);return localTaste[f.genre][start<16?0:1]+drawInt(s.seed,"film-taste:"+f.id,-2,2)+drawInt(s.seed,"market:"+s.week+":"+f.genre,-2,2)+(trend.genre===f.genre||!trend.genre?trend.bonus:0)}
 function marketRate(s,f,start){return clamp(5+drawInt(s.seed,"film-response:"+f.id,-1,1)+(start>=16?1:0)+drawInt(s.seed,"response-week:"+s.week+":"+f.genre,-1,1),2,9)}
 function adjustRecord(s,h){return h.base*(s.capacity/h.capacity)*.85+h.base*.15+(h.price-ticket(s))*.55}
 function estimate(state,f,start,id){
 const user=state.estimates?.[id]||{},history=(state.observations||[]).filter(h=>Number.isFinite(h.base)&&h.capacity>0),same=history.filter(h=>h.film===f.id),genre=history.filter(h=>h.genre===f.genre),near=arr=>arr.filter(h=>Math.abs(h.start-start)<=2);
 const choices=[[near(same),"История этого фильма · близкое время"],[same,"История этого фильма · другое время"],[near(genre),"История жанра · близкое время"],[genre,"История жанра · другое время"]];
 const match=choices.find(([arr])=>arr.length),recent=match?match[0].slice(-4):[],prior=oldDemand(f,start)+(45-ticket(state))*.55+(state.capacity-40)*.2;
 const avg=recent.length?recent.reduce((n,h)=>n+adjustRecord(state,h),0)/recent.length:prior;
 const value=clamp(Math.round(user.demand??avg),0,state.capacity);
 return {demand:value,rate:4,source:user.demand!==undefined?"Твоя оценка":match?match[1]+" · "+recent.length+" наблюд.":"Старая кассовая книга · жанр и время",reference:recent.length?recent.map(h=>Math.round(adjustRecord(state,h))).join(", ")+" зр. (с поправками)":oldDemand(f,start)+" зр. в среднем до закрытия",forecastLow:Math.max(0,value-6),forecastHigh:Math.min(state.capacity,value+6)};
 }

 function candidates(state,owned){
  return scenario(state).map(([film,start,base,rate,money,hours],i)=>{
    const f=catalog(state).find(x=>x.id===film), demand=clamp(base+Math.floor((state.rep-35)/7)+(state.upgraded?2:0)+(state.special&&f.genre===event(state).genre?5:0)-Math.round((ticket(state)-45)*.55)+demandAdjustment(state,f,start),0,state.capacity);
    const id=`${state.week}-${i}`,expected=estimate(state,f,start,id,demand,rate),cap=(ADLIMIT+(state.week>=5?60:0))/(money*UNIT);return {...f,id,film,start,end:start+f.duration,demand:expected.demand,rate:expected.rate,estimateSource:expected.source,estimateReference:expected.reference,forecastLow:expected.forecastLow,forecastHigh:expected.forecastHigh,actualBase:demand,actualRate:rate,baseLow:Math.max(0,demand-4),baseHigh:Math.min(state.capacity,demand+4),rateLow:Math.max(1,rate-2),rateHigh:rate+2,money,hours,cap,planCap:Math.max(0,(state.capacity-expected.demand)/expected.rate),unitCapacity:state.capacity,unitValue:perVisitor(state),value:expected.demand*perVisitor(state)-SERVICE};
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
 function remember(state,r){const observations=[...(state.observations||[]),...r.shows.filter(s=>!s.failed).map(s=>({film:s.film,genre:s.genre,start:s.start,week:state.week,fill:s.visitors/state.capacity,base:s.demand,capacity:state.capacity,price:ticket(state),response:s.packages>=1&&s.visitors<state.capacity?s.extra/s.packages:null})),...r.shows.filter(s=>!s.failed).flatMap(s=>(s.orders||[]).filter(o=>o.packages>=.5&&s.visitors<state.capacity).map(o=>({channel:o.channel,genre:s.genre,response:o.extra/o.packages,week:state.week})))].slice(-120);return {...state,observations};}
 function upgrade(s){if(s.upgraded||s.cash<UPGRADE)return null;return {...s,upgraded:true,capacity:s.capacity+12,cash:s.cash-UPGRADE}}
 function buyBuffet(s){return s.buffet||s.cash<BUFFET?null:{...s,buffet:true,cash:s.cash-BUFFET}}
 return {films,PRICE,SERVICE,OVERHEAD,UNIT,STAFF,ADLIMIT,UPGRADE,BUFFET,TARGET,REPTARGET,WEEKS,initial,catalog,event,licenseCost,ticket,perVisitor,overhead,candidates,compatible,validSchedule,bellmanRows,bellman,limits,linear,tableau,ratios,pivot,solution,simplex,feasible,calculate,remember,upgrade,buyBuffet,groups,channels,improvements,incident,decision,buyImprovement,upgradeCount,won,filmType,adOptions,adLimits,adLinear,runWeek,budget,workHours,oldLedger,oldAds,oldDemand,oldAdRate,incidents,migrateIncidents,incidentDemand};
}
function feedback(E,state,owned,r){
 const cap=state.capacity,all=E.candidates(state,E.catalog(state).map(f=>f.id)),time=s=>`${s.start}:00`,money=n=>Math.round(n).toLocaleString("ru-RU")+" ₽",reviews=[],notes=[],shows=r.shows,played=new Set(shows.map(s=>s.id)),kinds=new Set();
 const add=(s,kind,stars,quote,person)=>{if(!reviews.some(v=>v.quote===quote)){reviews.push({kind,stars,film:s.name,time:time(s),quote,person});kinds.add(kind)}};
 const missed=all.filter(s=>!played.has(s.id)&&s.actualBase>=Math.ceil(cap*.65)).sort((a,b)=>b.actualBase-a.actualBase)[0];
 if(missed)add(missed,"request",2,`Хотели сходить на «${missed.name}» в ${time(missed)}, но в афише такого сеанса не оказалось.`,"Посетитель без билета");
 const people={students:["С подругами давно искали что-нибудь на вечер.","Приятно выбраться в кино после пар."],families:["Дети обсуждали фильм всю дорогу домой.","Хорошо, что успели сходить всей семьёй."],workers:["После работы как раз успели на сеанс.","Хороший повод отдохнуть после трудного дня."],regulars:["Радует, что наш районный кинотеатр снова живёт.","Давно не заглядывали сюда, теперь хочется возвращаться."]};
 const phrases={social:"Увидели объявление в городском сообществе и договорились встретиться в кино.",poster:"Заметили афишу у остановки. Раньше даже не знали про этот сеанс.",paper:"Прочитали о показе в районной газете за завтраком.",flyer:"Получили листовку на улице и решили зайти."};
 shows.forEach((s,i)=>{
 const fill=s.visitors/cap,group=E.groups[(s.segments||[]).indexOf(Math.max(...(s.segments||[0])))]||E.groups[0],person=group.person;
 if(s.failed){add(s,"fault",1,`Пришли на «${s.name}», а показ отменили. Очень жаль потраченного времени.`,person);return}
 const source=(s.orders||[]).filter(o=>o.extra>0&&!kinds.has("ad-"+o.channel)).sort((a,b)=>b.extra-a.extra)[0];
 if(source){const from=source.segments?E.groups[source.segments.indexOf(Math.max(...source.segments))]?.person:person;add(s,"ad-"+source.channel,fill>=.7?5:4,phrases[source.channel],from||person);}
 else if(fill<.5)add(s,"empty",3,s.ad===0?`Про «${s.name}» почти нигде не слышали. Удивились, как мало людей в зале.`:`На «${s.name}» было непривычно тихо, целые ряды пустовали.`,person);
 else if(s.visitors===cap&&!kinds.has("full"))add(s,"full",5,"Еле успели купить последние билеты. В следующий раз придём пораньше!",person);
 else if(group.id==="families"&&s.start<16&&!kinds.has("family"))add(s,"family",5,"Удобный дневной сеанс — дети не уснули по дороге домой.",person);
 else if(group.id==="workers"&&s.start>=16&&!kinds.has("evening"))add(s,"evening",5,"Наконец-то успели на кино после работы. Дневные сеансы нам совсем не подходят.",person);
 else if(group.genres.includes(s.genre)&&!kinds.has("genre-"+group.id)){const line={students:"Друзья любят этот жанр. Хорошо, что нашлось время сходить.",families:"Такие истории можно смотреть вместе с детьми, не всегда находим их в афише.",workers:"Нравятся такие фильмы — после работы есть что обсудить.",regulars:"Люблю, когда в афише появляются знакомые жанры и хорошие истории."};add(s,"genre-"+group.id,fill>=.7?5:4,`${line[group.id]} «${s.name}», ${time(s)}.`,person)}else add(s,"group",fill>=.7?5:4,`${people[group.id][(state.week+i)%2]} «${s.name}», ${time(s)}.`,person);
 if(s.potentialExtra>s.extra&&!s.failed&&!kinds.has("no-seats"))add(s,"no-seats",2,`Увидели рекламу «${s.name}», но к нашему приходу билетов уже не осталось.`,"Зритель без билета");
 if(E.ticket(state)===55&&group.id==="students"&&!kinds.has("price"))add(s,"price",3,"За такую цену не получится ходить в кино каждую неделю.","Студент");
 });
 const featured=shows.find(s=>s.visitors>0);
 if(featured&&state.buffet&&!kinds.has("buffet"))add(featured,"buffet",5,"Теперь можно взять попкорн и не искать магазин перед сеансом.","Гость буфета");
 if(featured&&state.lobby)add(featured,"lobby",5,"Приятно ждать начала фильма в обновлённом фойе.","Постоянный зритель");
 if(featured&&state.sound&&shows.some(s=>["Приключения","Фантастика"].includes(s.genre)&&s.visitors>0)){const s=shows.find(s=>["Приключения","Фантастика"].includes(s.genre)&&s.visitors>0);add(s,"sound",5,"Звук в зале стал гораздо объёмнее, особенно во время зрелищных сцен.","Любитель кино")}
 if(featured&&state.upgraded)add(featured,"chairs",5,"Теперь удобно сидеть даже на длинном фильме.","Постоянный зритель");
 const used=shows.filter(s=>!s.failed).reduce((n,s)=>n+s.duration,0),idle=10-used;
 notes.push(idle>=3?`Пока зал пустовал (${idle} ч), персонал всё равно был на смене.`:`Зал работал ${used} ч из 10.`);
 const unused=E.catalog(state).filter(f=>owned.includes(f.id)&&!shows.some(s=>s.film===f.id));
 if(unused.length)notes.push(`Оплачены лицензии на ${unused.map(f=>`«${f.name}»`).join(", ")}, но фильмов в афише не было.`);
 if(r.incident){
 const id=E.incident(state)?.id,c=E.decision(state)?.id;
 const details={
 roadworks:c==="signs"?"У бокового входа установили указатели; проход остался доступен.":"Привычный вход был закрыт, посетителям приходилось искать обход.",
 university:c==="campus"?"Студсовет включил вечерние сеансы в свою программу.":"Студсовет не размещал нашу афишу в своей программе.",
 radio:c==="broadcast"?"Интервью о репертуаре вышло в эфир.":"В эфире местного радио нашей афиши не было.",
 printer:c==="printdeal"?"Типография выставила счета за афиши и листовки по льготному тарифу.":"Печатные материалы заказывали по обычным тарифам.",
 volunteers:c==="volunteer"?"Добровольцы помогли с рекламой, команда получила четыре дополнительных часа.":"Рекламные задачи выполняла штатная команда.",
 fair:c==="fairbooth"?"На ярмарке работал наш стенд с афишей.":"Днём многие жители проводили время на ярмарке.",
 blogger:c==="blogvisit"?"В городском сообществе вышел обзор кинотеатра.":"Обзора кинотеатра в городском сообществе не было.",
 technical:shows.some(s=>s.failed)?"Один показ пришлось отменить.":"Технических отмен не было."
 };
 notes.push(r.incident+": "+(r.decision||"решение не принято")+". "+(details[id]||""));
 }
 const totals=E.channels.map(c=>({name:c.name,cost:shows.flatMap(s=>s.orders||[]).filter(o=>o.channel===c.id).reduce((n,o)=>n+o.cost,0),extra:shows.flatMap(s=>s.orders||[]).filter(o=>o.channel===c.id).reduce((n,o)=>n+o.extra,0)})).filter(c=>c.cost>0);
 for(const c of totals)notes.push(`${c.name}: на размещение ушло ${money(c.cost)}, касса зафиксировала ${c.extra} новых зрителей.`);
 const adExtra=shows.reduce((n,s)=>n+s.extra,0),adNet=adExtra*E.perVisitor(state)-r.ads;
 if(!totals.length)notes.push("Рекламных объявлений не размещали; зрители пришли по обычной афише.");
 if(shows.some(s=>s.potentialExtra>s.extra&&!s.failed))notes.push("Несколько человек не смогли купить билеты после рекламы: свободные места закончились, а объявления уже оплачены.");
 const repeated=shows.find(s=>(state.observations||[]).filter(h=>h.film===s.film).length>=4&&s.visitors<cap*.7);
 if(repeated)add(repeated,"repeat",3,`«${repeated.name}» уже видели несколько раз. Хотелось бы чего-нибудь нового.`,"Постоянный зритель");
 const buzz=shows.find(s=>E.filmType(s)==="Независимое кино"&&s.visitors>=cap*.75&&!s.failed);if(buzz)add(buzz,"buzz",5,`Не ожидали, что «${buzz.name}» так понравится. Посоветуем знакомым!`,"Гость кинотеатра");
 return {reviews,notes,used,idle,adExtra,adNet};
}
 function boot(){
 const E=makeEngine(),$=id=>document.getElementById(id),root=$("game"),fmt=n=>Math.round(n).toLocaleString("ru-RU")+" ₽",num=n=>Number(n.toFixed(2)).toLocaleString("ru-RU"),time=n=>`${n}:00`;
 let state,owned,selected,ads,phase,report,help,dp,tab,enter,notice,boost,previous,archive,learnedDP,learnedLP,lpMoves,demo; const saveKey="last-sea-campaign-v2";
 const stages=[{p:8,n:"Газета"},{p:0,n:"Лицензии"},{p:1,n:"Афиша"},{p:2,n:"Реклама"},{p:7,n:"Показы"},{p:3,n:"Итоги и отзывы"},{p:4,n:"Развитие"}]; let showIndex=0;
 function reset(){showIndex=0;state=E.initial(Math.floor(Math.random()*4294967296));owned=[];selected=[];ads={};phase=8;report=null;help=true;dp=null;tab=null;enter=null;notice="";boost={};previous=null;archive=[];learnedDP=false;learnedLP=false;lpMoves=0;demo=null;render()}
 const slots=()=>E.candidates(state,owned),chosen=()=>slots().filter(s=>selected.includes(s.id)).sort((a,b)=>a.start-b.start),licCost=()=>E.catalog(state).filter(f=>owned.includes(f.id)).reduce((n,f)=>n+f.cost,0);
 const amounts=()=>E.adOptions(state,chosen()).map(s=>ads[s.id]??0);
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
 function financialTerms(){
 const area=$("financialTerms");
 if(phase===6||phase===5){area.innerHTML="";return}
 const planning=phase>=0&&phase<=2,price=E.ticket(state),fixed=E.overhead(state),eventCost=E.decision(state)?.cost||0,theme=state.special?180:0,maintenance=fixed-eventCost-theme;
 const line=(label,value)=>`<div class="term"><span>${label}</span><b>${value}</b></div>`;
 const picks=planning?chosen():[],opts=planning?E.adOptions(state,picks):[],lim=planning?E.adLimits(state,owned,opts):null;
 let plan="";
 if(planning){
 const x=opts.map(t=>ads[t.id]??0),ad=x.every(v=>Number.isFinite(v)&&v>=0)?opts.reduce((n,t,i)=>n+t.money*E.UNIT*x[i],0):null,lic=E.licenseCost(state,owned),service=picks.length*E.SERVICE,total=ad===null?null:fixed+lic+service+ad;
 const charges=(label,value)=>`<div class="plan-charge"><span>${label}</span><b>${value}</b></div>`;
 plan=`<div class="term-plan"><b>Расходы по плану</b><div class="plan-charges">${charges("Содержание",fmt(maintenance))}${charges("Лицензии",fmt(lic))}${charges(`Показы (${picks.length})`,fmt(service))}${charges("Реклама",ad===null?"—":fmt(ad))}${eventCost?charges("Городское событие",fmt(eventCost)):""}${theme?charges("Тематическая программа",fmt(theme)):""}<div class="plan-charge plan-total"><span>Итого за неделю</span><b>${total===null?"—":fmt(total)}</b></div></div>${total!==null&&total>state.cash?'<small>Расходы по плану превышают текущую кассу без учёта продаж.</small>':""}${state.week<=2?'<small>Лицензия оплачивается за фильм, проведение — за каждый показ. Будущие продажи неизвестны.</small>':""}</div>`;
 }
 area.innerHTML=`<section class="financial-terms compact-terms${phase===8?" morning-terms":""}" aria-label="Финансовые условия недели"><div class="term-heading"><b>Условия работы кинотеатра</b></div><div class="term-grid">${line("Билет",fmt(price))}${line("Проведение сеанса",fmt(E.SERVICE))}${line("Содержание за неделю",fmt(maintenance))}${line(planning?"Бюджет рекламы":"Лимит рекламы",fmt(planning?lim.money*E.UNIT:E.budget(state)))}${line("Время команды",num(E.workHours(state))+" ч")}${state.buffet?line("Буфет · доход с гостя",fmt(E.perVisitor(state)-price)):""}${!planning&&eventCost?line("Городское событие",fmt(eventCost)):""}${!planning&&theme?line("Тематическая программа",fmt(theme)):""}</div>${plan}</section>`;
}
 function header(){
  const cash=phase<=2||phase===7||phase===8?state.cash:report?.cash??state.cash,rep=phase<=2||phase===7||phase===8?state.rep:report?.rep??state.rep;
  $("week").textContent=phase===5?"Финал":state.free?`Свободная игра · неделя ${state.week}`:`Неделя ${state.week} из ${E.WEEKS}`;
  $("stats").innerHTML=mini("Касса",fmt(phase===4||phase===5?state.cash:cash))+mini("Репутация",`${phase===4||phase===5?state.rep:rep}/100`)+mini("Зал",`${state.capacity} мест`)+mini("Цель кампании",`${fmt(E.TARGET)} · репутация ${E.REPTARGET} · ${E.upgradeCount(state)}/2 улучшения`);
  const active=stages.findIndex(x=>x.p===phase);$("steps").innerHTML=phase===6?"":stages.map((x,i)=>`<span class="${phase===x.p?"active":(active>i||phase===5)?"done":""}" ${phase===x.p?'aria-current="step"':""}>${i+1}. ${x.n}</span>`).join("");
  $("message").textContent=notice;
  financialTerms();
 }
 function animatedMetric(label,value,suffix=" ₽",start=0,tail=""){
 const final=suffix===" ₽"?fmt(value):Math.round(value)+suffix+tail;
 return `<div class="metric animated-metric"><small>${label}</small><strong aria-label="${final}"><span aria-hidden="true" data-count="${value}" data-from="${start}" data-suffix="${suffix}" data-tail="${tail}">${final}</span></strong></div>`;
 }

 let motionMode="system",sceneSerial=0,frameId=null,completeAnimation=null;
 const motionKey="last-sea-motion";
 try{const saved=localStorage.getItem(motionKey);if(["system","full","reduced"].includes(saved))motionMode=saved}catch{}
 function canAnimate(){return typeof window!=="undefined"&&typeof window.requestAnimationFrame==="function"&&motionMode!=="reduced"&&(motionMode==="full"||!window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches)}
 function syncMotion(){if(document.body?.dataset)document.body.dataset.motion=motionMode;const b=$("motionControl");if(b){b.textContent="Анимации: "+({system:"авто",full:"все",reduced:"мин."}[motionMode]);b.title="Авто — системная настройка; все — полные эффекты; мин. — без движения. Нажми для смены режима."}}
 function finishAnimation(){if(frameId!==null&&typeof window!=="undefined"&&window.cancelAnimationFrame)window.cancelAnimationFrame(frameId);frameId=null;if(completeAnimation){const finish=completeAnimation;completeAnimation=null;finish()}}
 function cycleMotion(){motionMode=({system:"full",full:"reduced",reduced:"system"})[motionMode];try{localStorage.setItem(motionKey,motionMode)}catch{}syncMotion();if(!canAnimate()){finishAnimation();root.classList?.remove("scene-enter");$("sceneTransition")?.classList?.remove("transition-play")}}
 function animateScene(){
 if(!root.querySelectorAll||!canAnimate())return;
 const serial=sceneSerial,items=Array.from(root.querySelectorAll("[data-count]")),seatNodes=Array.from(root.querySelectorAll("[data-arrival]")),counter=root.querySelector("[data-ticket-counter]"),bar=root.querySelector("[data-ticket-progress]"),stage=root.querySelector("[data-show-stage]"),hall=root.querySelector(".live-hall");
 if(!items.length&&!hall)return;
 const start=window.performance?.now?.()||0,show=phase===7?report.shows[showIndex]:null,capacity=state.capacity,end=hall?3600:2200;
 function draw(elapsed){
 items.forEach((el,i)=>{const t=Math.max(0,Math.min(1,(elapsed-650-i*100)/1150)),ease=1-(1-t)**3,n=Number(el.dataset.from)+(Number(el.dataset.count)-Number(el.dataset.from))*ease;el.textContent=el.dataset.suffix===" ₽"?fmt(n):Math.round(n)+el.dataset.suffix+el.dataset.tail});
 if(hall&&show){let sold=0;for(const seat of seatNodes){const filled=elapsed>=Number(seat.dataset.arrival);seat.classList.toggle("occupied",filled);if(filled)sold++}
 if(counter)counter.textContent=sold+" / "+capacity;if(bar)bar.style.width=100*sold/capacity+"%";if(stage)stage.textContent=elapsed<700?"Двери открываются":elapsed<3150?"Зрители занимают места":show.visitors===capacity?"Аншлаг · все билеты проданы":"Свет погас · сеанс начался";hall.classList.toggle("show-complete",elapsed>=end)}
 }
 completeAnimation=()=>draw(end);draw(0);
 function tick(now){if(serial!==sceneSerial)return;const elapsed=Math.max(0,now-start);draw(Math.min(end,elapsed));if(elapsed<end)frameId=window.requestAnimationFrame(tick);else{frameId=null;completeAnimation=null}}
 frameId=window.requestAnimationFrame(tick);
 }
 function showTransition(){if(!canAnimate())return;const layer=$("sceneTransition");if(!layer?.classList)return;const names={8:"Утро · районная газета",0:"Прокатная контора",1:"Составление афиши",2:"Рекламный кабинет",7:"Кинозал · показ "+(showIndex+1),3:"Закрытие кассы",4:"Развитие кинотеатра",5:"Последний акт",6:"Главное меню"};layer.textContent=names[phase]||"";layer.classList.remove("transition-play");void layer.offsetWidth;layer.classList.add("transition-play")}
 function moveToScene(){if(typeof window==="undefined"||!root.getBoundingClientRect)return;const top=root.getBoundingClientRect().top+(window.scrollY||0)-16;try{window.scrollTo({top:Math.max(0,top),behavior:"instant"})}catch{window.scrollTo(0,Math.max(0,top))}}
 
 // Keep interactive disclosure state across redraws of the same scene.
 function capturePanels(){
  const panels=new Map();
  if(root.querySelectorAll)for(const el of root.querySelectorAll("details[data-ui-panel]")){
   const scroll=el.querySelector(".scroll");
   panels.set(el.dataset.uiPanel,{open:el.open,scrollLeft:scroll?.scrollLeft||0});
  }
  const active=document.activeElement,math=active?.closest?.('details[data-ui-panel="lp-math"]');
  return {panels,action:math?active.dataset?.action:null,scrollY:typeof window!=="undefined"?window.scrollY:null};
 }
 function restorePanels(snapshot){
  if(!snapshot||!root.querySelectorAll)return;
  for(const el of root.querySelectorAll("details[data-ui-panel]")){
   const previous=snapshot.panels.get(el.dataset.uiPanel);
   if(!previous)continue;
   if(el.open!==previous.open)el.open=previous.open;
   const scroll=el.querySelector(".scroll");
   if(scroll&&previous.open)scroll.scrollLeft=previous.scrollLeft;
  }
  const math=root.querySelector?.('details[data-ui-panel="lp-math"]');
  if(math?.open&&snapshot.panels.get("lp-math")?.open){
   if(snapshot.action){const replacement=Array.from(math.querySelectorAll("[data-action]")).find(el=>el.dataset.action===snapshot.action&&!el.disabled);
    if(replacement?.focus)try{replacement.focus({preventScroll:true})}catch{}
   }
   if(typeof window!=="undefined"&&Number.isFinite(snapshot.scrollY)&&Math.abs(window.scrollY-snapshot.scrollY)>1)try{window.scrollTo({top:snapshot.scrollY,behavior:"instant"})}catch{window.scrollTo(0,snapshot.scrollY)}
  }
 }
 function render(){
 const oldPhase=root.dataset.phase,oldScene=root.dataset.scene;
 const targetScene=state.week+":"+phase+(phase===7?":"+showIndex:""),panelState=oldScene===targetScene?capturePanels():null;
 finishAnimation();sceneSerial++;root.classList?.remove("scene-enter");
 header();
 if(phase===0)licences();if(phase===1)schedule();if(phase===2)advertising();if(phase===3)results();if(phase===4)development();if(phase===5)ending();if(phase===6)menu();if(phase===7)screening();if(phase===8)newspaper();
 root.dataset.phase=String(phase);const scene=state.week+":"+phase+(phase===7?":"+showIndex:"");root.dataset.scene=scene;restorePanels(panelState);root.dataset.mood=phase===3?(report.profit>=0?"good":"bad"):phase===5?(E.won(state)?"good":"bad"):phase===7?(report.shows[showIndex]?.failed?"bad":report.shows[showIndex]?.visitors===state.capacity?"full":"normal"):"normal";
 if(oldScene!==scene){
 if(oldPhase!==undefined){moveToScene();showTransition()}
 if(canAnimate()){
  if(root.classList){void root.offsetWidth;root.classList.add("scene-enter")}
  animateScene();
  // Release fill-mode transforms after entry so hover and press work normally.
  const currentSerial=sceneSerial;
  if(typeof window.setTimeout==="function")window.setTimeout(()=>{if(sceneSerial===currentSerial)root.classList?.remove("scene-enter")},phase===5?3700:phase===3?2000:phase===8?1250:1400);
 }
}
 if(phase!==6)save();
 }
 function paperIllustration(week){
 const motifs=[
 ["Улица у кинотеатра",'<path d="M25 92V38H86V92M19 38L55 15L92 38M107 92V30H252V92M101 30L179 7L258 30M269 92V45H334V92M264 45L302 23L339 45M123 44H236V61H123ZM145 92V69H171V92M189 92V69H215V92"/><text x="179" y="55" font-size="9" text-anchor="middle" fill="currentColor" stroke="none">КИНОТЕАТР</text>'],
 ["В городском сообществе",'<circle cx="170" cy="48" r="32"/><ellipse cx="170" cy="48" rx="66" ry="15" transform="rotate(-18 170 48)"/><path d="M55 20L65 32L78 23L68 38L82 44L66 43L63 57L59 42L44 43L55 35Z M265 22l6 10 13 3-13 3-6 10-3-10-12-3 12-3Z"/>'],
 ["Семейный выходной",'<circle cx="120" cy="29" r="13"/><circle cx="190" cy="35" r="11"/><circle cx="155" cy="52" r="9"/><path d="M97 91L103 51Q120 44 137 51L144 91M168 91L174 54Q190 47 206 54L216 91M142 91L144 65Q155 59 166 65L169 91M103 58L143 72M207 60L168 72M45 91V52M45 55Q13 42 45 16Q77 42 45 55M290 92V55M290 55Q259 42 290 19Q322 42 290 55"/>'],
 ["Встреча киноклуба",'<rect x="73" y="15" width="214" height="62" rx="4"/><path d="M85 28H275M85 35H160M85 42H193M99 77L78 94M260 77L280 94"/><circle cx="120" cy="83" r="10"/><circle cx="180" cy="83" r="10"/><circle cx="240" cy="83" r="10"/><path d="M105 102Q120 88 135 102M165 102Q180 88 195 102M225 102Q240 88 255 102"/>'],
 ["Встреча друзей",'<path d="M65 20Q120 4 175 20V56Q120 76 65 56ZM185 40Q240 25 295 40V76Q240 95 185 76Z M105 32Q110 23 115 32M135 32Q140 23 145 32M107 43Q125 59 143 43M225 55Q230 46 235 55M255 55Q260 46 265 55M227 65Q245 81 263 65M95 64L80 85L120 68M260 84L285 100L275 80"/>'],
 ["Фестиваль фантастики",'<path d="M180 10Q220 35 218 67L199 85H161L142 67Q140 35 180 10Z M161 85L152 98M199 85L208 98M142 48L121 76L146 70M218 48L239 76L214 70M168 91L180 108L192 91"/><circle cx="180" cy="47" r="13"/><path d="M75 26L84 42L103 44L89 56L94 74L75 64L57 74L61 56L47 44L66 42Z"/>'],
 ["Дождь над районом",'<path d="M63 40Q55 24 76 18Q95 0 119 16Q145 10 151 36H63M180 34Q178 16 200 15Q222 0 243 15Q265 12 272 34ZM72 49L62 67M105 48L95 66M138 49L128 67M190 44L180 62M223 44L213 62M255 44L245 62M113 82Q180 11 247 82H113M180 82V97Q180 110 192 104"/>'],
 ["Вечерняя вывеска",'<path d="M80 99V34H280V99M66 34L180 7L294 34M99 46H261V69H99ZM125 99V78H154V99M206 99V78H235V99M91 39H269"/><text x="180" y="61" text-anchor="middle" font-size="11" fill="currentColor" stroke="none">ПОСЛЕДНИЙ СЕАНС</text>']
 ];
 const [caption,shapes]=motifs[(week-1)%8];
 return `<div class="paper-illustration illustrated" aria-hidden="true"><svg viewBox="0 0 360 112" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="358" height="110" fill="#bba88122" stroke="currentColor" stroke-width=".6"/><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round">${shapes}<path d="M10 109H350"/></g></svg><span>${caption} · рисунок редакции</span></div>`;
}
 function newspaperContent(){
 const editions=[
 ["Старый кинотеатр снова открывает двери","После долгого затишья в районе вновь зажглась вывеска «Последнего сеанса». Жители надеются, что у них появится место для встреч и вечернего отдыха.","Встреча после работы","Соседи вспоминают, как ходили в кино вместе после рабочего дня. В районных беседах обсуждают возвращение привычного досуга.","Прокатчики подготовили первые предложения для нового директора."],
 ["Город обсуждает новые фильмы","В городских сообществах всё чаще говорят о фантастике. Зрители делятся впечатлениями от премьер и собираются на совместные походы в кино.","В компании веселее","Молодые жители района договариваются о встречах через социальные сети.","В прокате появятся новые названия."],
 ["Семьи строят планы на выходные","Родители ищут занятия для школьников. Многие хотели бы провести свободный день вместе с детьми, не выезжая за пределы района.","Досуг рядом с домом","В семейных чатах обсуждают дневные развлечения и удобные места, где можно перекусить.","Заканчивается период льготной аренды кинотеатра."],
 ["Киноклуб выбирает триллеры","На встречах местного киноклуба обсуждают детективы и напряжённые истории. Любители жанра ждут новых поводов собраться вместе.","Вечерние встречи","Участники клуба обычно свободны после рабочего дня.","Кинотеатр продолжает искать постоянную аудиторию."],
 ["Горожане хотят немного посмеяться","Жители района обсуждают лёгкие фильмы, которые можно посмотреть в компании друзей. В кафе и студенческих беседах всё чаще вспоминают комедии.","Новые расходы","С этой недели увеличиваются затраты на персонал, а рекламная команда получает дополнительные ресурсы.","Культурные площадки готовят тематические программы."],
 ["Фестиваль фантастики собирает поклонников","В городе пройдут встречи любителей фантастики. Участники обсуждают космические истории и зрелищные фильмы.","Встреча единомышленников","Городские сообщества активно обсуждают программу фестиваля.","Организаторы рекомендуют следить за местными афишами."],
 ["Дождливые дни меняют планы жителей","На выходные ожидается дождь. Многие горожане пересматривают планы прогулок и ищут развлечения в помещении.","В тепле и сухости","В районных беседах обсуждают места, где можно провести время с друзьями и семьёй.","Местные площадки продолжают работать по своему расписанию."],
 ["Район обсуждает будущее кинотеатра","Приближается окончание срока аренды. Жители вспоминают любимые истории на большом экране, а поклонники драм делятся рекомендациями.","Последний шанс","Арендодатель ожидает устойчивой работы кинотеатра. Посетители надеются, что двери не закроются.","Впереди итоговое решение о судьбе кинотеатра."]];
 let e=editions[(state.week-1)%8];if(state.free)e=[E.event(state).name,e[1].replace(/Приближается окончание срока аренды\./,"Кинотеатр продолжает работу."),e[2]==="Последний шанс"?"Новая глава":e[2],e[3].replace(/Арендодатель ожидает устойчивой работы кинотеатра\./,""),"Следите за местной афишей."];const inc=E.incident(state);
 return `<article class="newspaper" aria-label="Районный вестник, выпуск ${state.week}"><div class="paper-kicker"><span>Независимая районная газета</span><span>Выпуск № ${String(state.week).padStart(2,"0")}</span></div><div class="paper-masthead">Районный вестник</div><div class="paper-motto">✦ &nbsp; Новости улиц, людей и культуры &nbsp; ✦</div><div class="paper-edition"><span>Культура · город · люди</span><span>Утренний выпуск</span><span>Бесплатно</span></div><div class="paper-main"><section class="paper-story"><small>ГЛАВНАЯ НОВОСТЬ</small><h2>${e[0]}</h2><p class="paper-lead">${e[1]}</p>${paperIllustration(state.week)}<p>${e[4]}</p></section><aside class="paper-side"><small>ЛЮДИ И ГОРОД</small><h3>${e[2]}</h3><p>${e[3]}</p><hr><small>КОРОТКО</small><h3>${inc?inc.title:"Афиша района"}</h3><p>${inc?inc.news:"Следите за объявлениями местных культурных площадок."}</p><hr><div class="paper-quote">«У каждого района должно быть место для хороших историй».</div><small>ИЗ ПИСЕМ ЧИТАТЕЛЕЙ</small></aside></div><div class="paper-bottom-strip"><b>ОБЪЯВЛЕНИЯ</b><span>«Последний сеанс» · новая афиша формируется директором кинотеатра.</span><span>Сохрани выпуск — к нему можно вернуться при выборе фильмов.</span></div><div class="paper-footer"><span>Районный вестник</span><span>1</span></div></article>`;
}
 function newspaper(){
 root.innerHTML=`<div class="section-title"><div><small>УТРО · НЕДЕЛЯ ${state.week}</small><h2>Почта и свежая газета</h2></div></div><p>Перед открытием кинотеатра прочитай новости района. Они помогут понять, чем живут будущие зрители.</p>${newspaperContent()}${state.week===1?guide("Нашла старые документы","В шкафу прежнего владельца сохранились кассовая книга и записи о рекламе. Они помогут составить первую афишу, но район мог измениться. После первых показов будем сверяться с собственной историей.")+oldArchive(true):""}<div class="bottom paper-actions"><span>Газету можно перечитать при выборе фильмов.</span>${btn("Отложить газету и начать неделю →","readNews","primary")}</div>`;
}
 function newsPanel(){
 const texts=["Старый кинотеатр снова открывает двери.","О новой фантастике говорят в городских сообществах.","Школьники ждут выходных, родители ищут досуг.","Киноклуб обсуждает триллеры и детективы.","Горожане ищут лёгкие истории и встречи с друзьями.","Фестиваль собирает поклонников фантастики.","На выходные обещают дождь; жители строят планы на отдых в помещении.","В районной газете обсуждают будущее старого кинотеатра."];
 const inc=E.incident(state),current=E.decision(state);
 return `<details class="paper-reopen" data-ui-panel="paper"><summary>Перечитать «Районный вестник»</summary>${newspaperContent()}</details>${inc?`<section class="panel2 incident"><small>ПИСЬМО ДИРЕКТОРУ</small><h3>${inc.title}</h3><p>${inc.news}</p><div class="decision-grid">${inc.choices.map(c=>`<div class="panel2"><b>${c.label}</b><p>${c.text}</p>${btn((state.decision===c.id?"Выбрано · ":"Выбрать · ")+fmt(c.cost),"incident:"+c.id,state.decision===c.id?"primary":"quiet",c.cost>state.cash-E.licenseCost(state,owned)-E.overhead(state)+(current?.cost||0)&&c.cost>0)}</div>`).join("")}</div>${state.decision?`<small>Выбранное решение учитывается в расходах и событиях этой недели.</small>`:`<p>Выбери, как поступить, прежде чем открывать кинотеатр.</p>`}</section>`:""}`;
}
 function licences(){
  const last=state.week>1?archive.at(-1)?.feedback:null,planned=chosen();
  root.innerHTML=`<div class="section-title"><div><small>ПРОКАТЧИК</small><h2>${state.week===1?"Откроем кинотеатр снова":"Новая афиша, новые зрители"}</h2></div></div><p>${state.week===1?"Кинотеатр на грани закрытия. За восемь недель накопи 15 000 ₽, доведи репутацию до 60 и купи два улучшения.":"Спрос и предложения прокатчиков меняются каждую неделю. Следи за расходами на содержание: с третьей недели заканчивается льготная аренда, а с пятой растут расходы на персонал."}</p>${last?`<details class="last-week" data-ui-panel="last-week"><summary>Записки и отзывы с прошлой недели</summary>${last.reviews.slice(0,4).map(v=>`<p>«${v.quote}» <small>— ${v.film}, ${v.time}</small></p>`).join("")}${last.notes.map(n=>`<p class="muted">${n}</p>`).join("")}</details>`:""}${guidance("Начнём с фильмов",`<p>Нажми на карточку, чтобы купить лицензию. Она даёт право показывать фильм несколько раз за неделю. Повторное нажатие отменяет выбор.</p><p>${owned.length===0?"Для знакомства с расписанием попробуй выбрать два или три фильма разных жанров. Покупать все необязательно.":owned.length===1?"Один фильм выбран. Добавь ещё один, чтобы появились альтернативные сеансы, или переходи дальше.":"Отлично, теперь у тебя есть выбор сеансов. Нажми «Составить афишу»."}</p>`)}${newsPanel()}${oldArchive()}${planned.length?`<div class="notice retained-schedule"><b>Текущая афиша сохранена · ${planned.length} показов</b><p>${planned.map(s=>`${s.name} · ${time(s.start)}`).join(" · ")}</p><small>Можно добавить лицензии. При отмене лицензии на запланированный фильм игра предупредит об удалении его показов.</small></div>`:""}${state.week>=3?`<div class="panel2 week-event"><small>ЦЕНЫ И ПРОГРАММА</small>`:""}${state.week>=3?`<div class="small-row">Цена билета: ${[35,45,55].map(p=>btn(fmt(p),"price:"+p,state.price===p?"primary":"quiet")).join("")}</div><small>Дешевле — больше зрителей; дороже — больше выручка с билета, но меньше спрос и возможное снижение репутации.</small>`:""}${state.week>=5&&E.event(state).genre?`<div class="small-row">${btn(state.special?"Отменить тематическую программу":"Организовать тематическую программу · 180 ₽","special",state.special?"primary":"quiet")}</div><small>Дополнительный спрос на фильмы недели; расходы оплачиваются вместе с арендой.</small>`:""}${state.week>=3?"</div>":""}<div class="films">${E.catalog(state).map(f=>`<button class="film ${owned.includes(f.id)?"picked":""}" data-action="buy:${f.id}" style="--poster:${f.color}" aria-pressed="${owned.includes(f.id)}"><span class="poster poster-${f.id}"><span class="poster-emblem" aria-hidden="true">${({l:"◈",s:"◐",m:"✦",o:"◎",f:"✿",d:"▥",k:"✧"})[f.id]||"◈"}</span><small>${f.genre}</small></span><strong>${f.name}</strong><span>${E.filmType(f)} · ${f.duration} ч с уборкой · ${fmt(f.cost)}</span><b>${owned.includes(f.id)?planned.some(s=>s.film===f.id)?`В афише · ${planned.filter(s=>s.film===f.id).length} пок. ✓`:"Лицензия выбрана ✓":"Купить лицензию"}</b></button>`).join("")}</div><div class="bottom"><span>Лицензии: <b>${fmt(licCost())}</b> · после лицензий и обязательных расходов ${fmt(state.cash-licCost()-E.overhead(state))}</span><div class="small-row">${btn("Оставить кинотеатр закрытым на неделю","skipWeek","quiet")}${btn(planned.length?"Вернуться к афише →":"Составить афишу →","schedule","primary",!owned.length||!!E.incident(state)&&!state.decision)}</div></div>`;
 }
 function oldArchive(open=false){
 return `<details class="old-archive" data-ui-panel="archive" ${open?"open":""}><summary>Архив прежнего владельца</summary><div class="archive-document"><small>НАЙДЕНО В КАБИНЕТЕ ДИРЕКТОРА · ДО ЗАКРЫТИЯ</small><h3>Старая кассовая книга</h3><p>Среднее число зрителей без отдельной рекламы. Старый зал: 40 мест, билет 45 ₽. Записи неполные и могут устареть.</p><div class="scroll"><table class="archive-table"><thead><tr><th>Жанр</th><th>До 16:00</th><th>С 16:00</th></tr></thead><tbody>${E.oldLedger.map(v=>`<tr><td>${v.genre}</td><td>${v.day}</td><td>${v.evening}</td></tr>`).join("")}</tbody></table></div><h3>Записки рекламного менеджера</h3><p>Средний дополнительный отклик одного пакета в старых кампаниях.</p>${E.oldAds.map(v=>`<div class="archive-ad"><b>${E.channels.find(c=>c.id===v.id).name} · около ${v.usual} зр./пакет</b><p>${v.note} Для ${v.genres.map(g=>g.toLowerCase()).join(", ")} ориентир был около ${v.usual+1}.</p></div>`).join("")}<p class="archive-foot">Не прогноз на новую неделю. Сверяй эти записи с собственными продажами и отзывами.</p></div></details>`;
}
 function journal(){
 const past=archive.slice(-8);if(!past.length)return oldArchive();
 return `${oldArchive()}<details class="last-week" data-ui-panel="journal"><summary>Журнал кинотеатра · отзывы и прошлые продажи</summary>${past.map((r,i)=>`<div class="history-week"><b>Неделя ${state.week-past.length+i}</b><p>Прибыль: ${fmt(r.profit)} · зрителей: ${r.attendance}</p>${r.shows.map(s=>`<div class="receipt-row"><span>${s.name} · ${time(s.start)}</span><span>${s.visitors} билетов · без рекламы ${s.demand} · реклама ${fmt(s.ad)} · пришло благодаря ей +${s.extra}${s.orders?.length?" · "+s.orders.map(o=>o.channelName+": "+num(o.packages)+" пак. → "+o.extra+" зр.").join(", "):""}</span></div>`).join("")}${(r.feedback?.reviews||[]).map(v=>`<p>«${v.quote}» <small>— ${v.person||"Зритель"}</small></p>`).join("")}${(r.feedback?.notes||[]).map(n=>`<p class="muted">${n}</p>`).join("")}</div>`).join("")}</details>`;
}
 function estimatesPanel(list,mode){
 const editable=state.week>2;
 return `<details class="estimate-panel" data-ui-panel="estimates-${mode}"><summary>${editable?"Мои оценки для расчёта · источники":"Откуда взялись учебные оценки?"}</summary><p>${editable?"Числа — рабочие предположения из журнала или старых записей. Меняй их, если новости и отзывы дают основания. Это не меняет реальную посещаемость.":"Учебные диапазоны построены вокруг старых записей или твоих уже проведённых показов. Это ориентиры, не обещание."}</p>${list.map(s=>`<div class="receipt-row estimate-row"><div><b>${s.name} · ${time(s.start)}${mode==="lp"?" · "+s.channelName:""}</b><small>${mode==="dp"?s.estimateSource:s.rateSource}</small><small>${mode==="dp"?s.estimateReference:s.rateReference}</small>${mode==="lp"?`<small>Оценка обычного спроса: ${s.demand} · ${s.estimateSource}</small>`:""}</div><span>${mode==="dp"?`${editable?btn("−","estimate:demand:"+s.id+":-","quiet"):""} ${s.demand} зр. ${editable?btn("+","estimate:demand:"+s.id+":+","quiet"):""}`:`${editable?btn("−","estimate:rate:"+s.id+":-","quiet"):""} ${s.rate} зр./пакет ${editable?btn("+","estimate:rate:"+s.id+":+","quiet"):""}`}</span></div>`).join("")}</details>`;
}
 function schedule(){
  const all=slots(),picks=chosen();
  root.innerHTML=`<div class="section-title"><div><small>КАБИНЕТ ДИРЕКТОРА</small><h2>Составь афишу</h2></div>${btn("Изменить лицензии","licenses","quiet")}</div><p>Зал один. Выбирай сеансы так, чтобы они не накладывались. ${state.week<=2?"Диапазон — приблизительная оценка по старой кассовой книге и прошлым продажам. Реальный спрос может отличаться.":"Ориентируйся на отзывы, прошлую афишу и интересы зрителей на этой неделе."}</p>${journal()}${guidance("Как выбрать выгодные сеансы?",`<p>Нажми на строку фильма, чтобы поставить его на афишу. Нажми повторно, чтобы убрать. Серый сеанс пересекается с уже выбранным.</p><p>Справа указан примерный диапазон продаж без рекламы по архиву и журналу. Расходы на проведение одного показа — ${fmt(E.SERVICE)}. В планировщике можно сравнить приблизительные доходы, но итог узнаешь только после показов.</p><p>Не всегда выгодно брать один самый прибыльный показ: два коротких могут принести больше. ${learnedDP?"Ты уже попробовал планировщик. Можешь изменить афишу вручную.":"Давай сравним варианты вместе с планировщиком Беллмана."}</p>`,btn(learnedDP?"Повторить обучение Беллману":"Научиться составлять афишу →","teachDP","primary"))}${previous?`<p class="hint">Предыдущий рекламный черновик: ${previous.names}${state.week<=2?` · оценка вклада ${fmt(previous.value)}`:""}. Можно сравнить состав афиши и изменить распределение рекламы.</p>`:""}<div id="dpTop">${dp&&training()?`<div class="lesson"><div id="dpArea"></div></div>`:""}</div><div class="timeline"><div class="hours">${Array.from({length:10},(_,i)=>`<span>${12+i}:00</span>`).join("")}</div><div class="track">${picks.map(s=>`<div class="block" style="grid-column:${s.start-11}/span ${s.duration};background:${s.color}" title="${s.name}">${s.name}</div>`).join("")}</div></div><div class="schedule-list">${all.map(s=>{const blocked=!check(s.id)&&picks.some(t=>!E.compatible(t,s));return `<button class="slot ${check(s.id)?"picked":""} ${blocked?"conflict":""}" data-action="slot:${s.id}" aria-pressed="${check(s.id)}"><span class="slot-time">${time(s.start)}–${time(s.end)}</span><span><b>${s.name}</b><small>${s.genre} · проведение ${fmt(E.SERVICE)}${state.week<=2?` · ориентир ${s.forecastLow}–${s.forecastHigh} зрителей`:""}</small></span><span>${state.week<=2?`${s.forecastLow}–${s.forecastHigh} чел.`:s.genre===E.event(state).genre?"Тема недели":""}<small>${check(s.id)?"В афише":blocked?"Пересекается":"Свободное время"}</small></span></button>`}).join("")}</div><div class="bottom"><span>Показов: <b>${picks.length}</b> · занято ${picks.reduce((n,s)=>n+s.duration,0)} ч из 10 · расходы на показы ${fmt(picks.length*E.SERVICE)}</span>${btn("Рекламный кабинет →","ads","primary",!picks.length)}</div>${dp&&training()?"":`<details id="dpBox" data-ui-panel="dp-box" ${dp?"open":""}><summary>Планировщик афиши · принцип Беллмана</summary><div id="dpArea"></div></details>`}`;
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
 function adData(){const shows=chosen(),s=E.adOptions(state,shows),lim=E.adLimits(state,owned,s);return {s,shows,lim,x:amounts()}}
 function adResources(s,lim,x){
 const used=s.reduce((n,t,i)=>n+t.money*x[i],0),hours=s.reduce((n,t,i)=>n+t.hours*x[i],0);
 const meter=(name,used,total,suffix)=>`<div class="metric"><small>${name}</small><strong>${num(Math.max(0,total-used))} ${suffix} осталось</strong><div class="occupancy"><span style="width:${Math.max(0,Math.min(100,total?100*used/total:0))}%"></span></div><small>Израсходовано ${num(used)} из ${num(total)} ${suffix}</small></div>`;
 return meter("Деньги на рекламу",used*E.UNIT,lim.money*E.UNIT,"₽")+meter("Время команды",hours,lim.hours,"ч");
}
 function adPreview(t,x){if(!Number.isFinite(x)||x<0)return "Укажи неотрицательный объём.";return `<div class="ad-line"><span>Расход <b>${fmt(x*t.money*E.UNIT)}</b></span><span>Время <b>${num(x*t.hours)} ч</b></span>${state.week<=2?`<span>Возможный отклик <b>${Math.round(t.adForecastLow*x)}–${Math.round(t.adForecastHigh*x)} чел.</b></span>`:""}</div>`}
 function adStatus(s,lim,x){if(!E.feasible(s,lim,x))return "Рекламный заказ превышает доступные ресурсы.";const spend=s.reduce((n,t,i)=>n+t.money*E.UNIT*x[i],0),hours=s.reduce((n,t,i)=>n+t.hours*x[i],0);return `Заказано рекламы на ${fmt(spend)} · ${num(hours)} ч работы. Продажи и прибыль станут известны после показов.`}
 function advertising(){
 const {s,shows,lim,x}=adData(),valid=E.feasible(s,lim,x);
 root.innerHTML=`<div class="section-title"><div><small>РЕКЛАМНЫЙ КАБИНЕТ</small><h2>Расскажи городу о фильмах</h2></div>${btn("Вернуться к афише","backSchedule","quiet")}</div><p>Выбирай каналы продвижения для каждого фильма. Один бюджет и одна команда на всю афишу. Объявления могут привести больше людей, чем поместится в зале.</p>${journal()}${training()?guide("Разные способы рассказать о кино",`<p>Соцсети требуют больше времени, афиши — больше денег. Выбери объём реальной рекламы; в первые две недели примерные диапазоны из архива и прошлых кампаний помогут сравнить варианты. С третьей недели откроются газета и листовки, а прогнозы исчезнут.</p><p>В рабочем листе можно распределять ресурсы между каналами с учётом вместимости каждого сеанса. Результат узнаешь только после показов.</p>`,btn("Открыть планировщик рекламы","teachLP","quiet")):""}<div id="lpTop">${tab?`<div class="lesson"><div id="lpArea"></div></div>`:""}</div><div class="resources" id="adResources">${adResources(s,lim,x)}</div>${shows.map(show=>`<section class="panel2 ad-show"><h3>${show.name} · ${time(show.start)}</h3><small>${show.genre} · билет ${fmt(E.ticket(state))} · проведение ${fmt(E.SERVICE)}${state.week<=2?` · без рекламы ${show.forecastLow}–${show.forecastHigh} зрителей`:""}</small><div class="channel-grid">${s.filter(t=>t.showId===show.id).map(t=>{const i=s.indexOf(t);return `<div class="channel"><b>${t.channelName}</b><p>${t.channelDesc}</p><small>Пакет: ${fmt(t.money*E.UNIT)} · ${num(t.hours)} ч${state.week<=2?` · ${t.adForecastLow}–${t.adForecastHigh} новых зрителей`:""}</small><div class="ad-control"><div class="stepper">${btn("−","ad:"+t.id+":-","quiet",x[i]<=0)}<input aria-label="${t.channelName} ${show.name}" data-ad="${t.id}" type="number" step="any" min="0" value="${Number.isFinite(x[i])?Number(x[i].toFixed(6)):""}">${btn("+","ad:"+t.id+":+","quiet")}</div><input type="range" min="0" max="${t.cap}" step="any" data-range="${t.id}" value="${Number.isFinite(x[i])?Math.min(t.cap,x[i]):0}" aria-label="Объём ${t.channelName}"></div><div data-preview="${t.id}">${adPreview(t,x[i])}</div></div>`}).join("")}</div></section>`).join("")}<div id="adWarning">${valid?"":note("Не хватает денег или времени команды. Уменьши объёмы рекламы.")}</div><div class="panel2"><b>Рекламный заказ</b><p id="adStatus">${adStatus(s,lim,x)}</p></div><div class="bottom">${btn("Сохранить для сравнения и вернуться к афише","compare","quiet",!valid)}${btn("Открыть кинотеатр →","run","primary",!valid)}</div>${!tab?btn("Рабочий лист · симплекс-метод","teachLP","quiet"):""}`;
 if(tab)drawLP();
}
 function variable(t,i){if(i<t.n)return "x"+(i+1);return "s"+(i-t.n+1)}
 function drawLP(){
  const area=$("lpArea"),{s}=adData(),t=tab,rr=enter===null?[]:E.ratios(t,enter),low=rr.length?Math.min(...rr.map(x=>x.ratio)):Infinity;
  const rows=["Бюджет","Часы",...chosen().map(v=>"Места "+time(v.start))];
  const improving=t.mat.at(-1).slice(0,-1).map((v,i)=>({v,i})).filter(z=>z.v< -1e-8&&!t.basis.includes(z.i));
  const recommended=improving.slice().sort((a,b)=>a.v-b.v)[0];
  const human=i=>i<t.n?`${s[i].name} · ${time(s[i].start)} · ${s[i].channelName}`:`Освободить ресурс: ${rows[i-t.n]}`;
  const easy=`<div class="panel2 tutorial-lp"><small>ШАГ ${lpMoves+1} · ${enter===null?"ВЫБИРАЕМ НАПРАВЛЕНИЕ":"ИЩЕМ ОГРАНИЧЕНИЕ"}</small>${enter===null?(recommended?`<h3>Как увеличить доход?</h3><p>${training()?`У ${human(recommended.i)} (${variable(t,recommended.i)}) самый большой прирост цели на единицу — ${fmt(-recommended.v)}. Но проверь, какой ресурс закончится первым.`:"Выбери направление перераспределения ресурсов. Сравни возможный прирост и ограничения."}</p><div class="guide-actions">${improving.map(z=>btn(`${human(z.i)} (+${fmt(-z.v)})`,"enter:"+z.i,training()&&z.i===recommended.i?"primary":"quiet")).join("")}</div>`:`<h3>План больше нельзя улучшить одним симплекс-поворотом</h3><p>Все коэффициенты цели неотрицательны. Теперь можно перенести найденный план. Ты сам распределил ограниченные ресурсы.</p>`):`<h3>Что закончится первым?</h3><p>Для выбранного направления раздели остаток каждого ресурса на расход одной дополнительной единицы. Наименьшее отношение показывает, сколько ещё можно добавить, не нарушив ни одного ограничения.</p><div class="guide-actions">${rr.map(z=>btn(`${rows[z.i]}: ${num(z.ratio)}`,"pivot:"+z.i,training()&&z.ratio<=low+1e-8?"primary":"quiet")).join("")}</div>${training()?`<p class="hint">${rr.length?`Первым исчерпается ${rows[rr.find(z=>z.ratio<=low+1e-8).i]}; максимум ${num(low)} единиц по этому направлению. Выбери ограничение, чтобы пересчитать план.`:"Нет допустимого поворота."}</p>`:""}` }<p>Расчётный прирост по твоим оценкам: <b>${fmt(t.mat.at(-1).at(-1))}</b></p></div>`;
  area.innerHTML=`<small>РАБОЧИЙ ЛИСТ · СИМПЛЕКС-МЕТОД</small><h3>Улучшаем рекламный план</h3>${estimatesPanel(s,"lp")}${easy}<p>Планировщик работает с оценками, а не с будущими продажами. Начинаем с нулевой рекламы. x — объёмы пакетов, s — остатки ресурсов. Отрицательный коэффициент в строке цели показывает направление, которое может увеличить ожидаемый чистый вклад. Выбери столбец, затем строку с наименьшим допустимым отношением остатка к расходу.</p><div class="small-row">${btn("Новый лист","lpReset","quiet")}${state.week<=2?btn(help?"Подсказки: вкл.":"Подсказки: выкл.","help","quiet"):""}</div><div class="legend">${s.map((v,i)=>`x${i+1} — ${v.name} ${time(v.start)} · ${v.channelName}`).join(" · ")}</div><details data-ui-panel="lp-math"><summary>Математическая таблица (дополнительно)</summary><div class="scroll"><table class="simplex"><thead><tr><th>Базис</th>${Array.from({length:t.n+t.m},(_,i)=>`<th>${btn(variable(t,i),"enter:"+i,enter===i?"picked":"quiet",t.basis.includes(i))}</th>`).join("")}<th>Остаток</th>${enter===null?"":"<th>Отношение</th>"}</tr></thead><tbody>${t.mat.map((r,i)=>`<tr><th>${i===t.m?"Цель":variable(t,t.basis[i])+" · "+rows[i]}</th>${r.map((v,j)=>`<td class="${enter===j?"highlight":""}">${num(v)}</td>`).join("")}${enter===null?"":i===t.m?"<td>—</td>":`<td>${rr.some(z=>z.i===i)?btn(num(rr.find(z=>z.i===i).ratio),"pivot:"+i,"quiet"):"—"}</td>`}</tr>`).join("")}</tbody></table></div></details>${training()?`<p class="hint">${enter===null?"Сначала выбери столбец с отрицательным коэффициентом в строке цели.":Number.isFinite(low)?`Минимальное отношение: ${num(low)}. Этот ресурс исчерпается первым.`:"Нет допустимого поворота."}</p>`:""}<p>Текущий план листа: ${E.solution(t).map((v,i)=>`x${i+1}=${num(v)}`).join(" · ")}</p>${btn("Перенести текущий план","applyLP","primary")}<small class="muted"> Можно остановиться на любом допустимом базисе.</small>`;
 }
 function openLP(){const {s,lim}=adData();tab=E.tableau(E.adLinear(s,lim));enter=null;lpMoves=0}
 function screening(){
 const s=report.shows[showIndex];if(!s){phase=3;render();return}
 const f=report.feedback||feedback(E,state,owned,report),last=showIndex+1===report.shows.length,reviews=f.reviews.filter(v=>v.film===s.name&&v.time===time(s.start)&&v.kind!=="request");
 const order=Array.from({length:state.capacity},(_,i)=>i).sort((a,b)=>Math.floor(a/10)-Math.floor(b/10)||Math.abs(a%10-4.5)-Math.abs(b%10-4.5)||a-b),occupied=new Map(order.slice(0,s.visitors).map((v,i)=>[v,700+Math.round(i/Math.max(1,s.visitors-1)*2400)]));
 root.innerHTML=`<div class="section-title"><div><small>КИНОТЕАТР ОТКРЫТ · ПОКАЗ ${showIndex+1} ИЗ ${report.shows.length}</small><h2>${s.name} · ${time(s.start)}</h2></div>${btn("Пропустить анимацию → итоги недели","skipScreen","quiet")}</div><div class="panel2 screening ${s.failed?"screen-failed":s.visitors===state.capacity?"screen-full":""}"><div class="theatre-proscenium"><span class="curtain left" aria-hidden="true"></span><span class="curtain right" aria-hidden="true"></span><div class="screen-line"><span>ПОСЛЕДНИЙ СЕАНС</span><strong>${s.name}</strong></div></div>${s.failed?`<h3>Показ отменён</h3><p>Киномеханик не смог запустить проектор. Продажи отменены, расходы на подготовку сохранились.</p>`:`<div class="live-hall show-complete"><div class="hall-ticket"><span>БИЛЕТНАЯ КАССА</span><strong data-ticket-counter>${s.visitors} / ${state.capacity}</strong><small data-show-stage>${s.visitors===state.capacity?"Аншлаг · все билеты проданы":"Свет погас · сеанс начался"}</small></div><div class="live-progress" aria-hidden="true"><i data-ticket-progress style="width:${100*s.visitors/state.capacity}%"></i></div><div class="animated-seats live-seats" role="img" aria-label="Продано ${s.visitors} билетов">${Array.from({length:state.capacity},(_,i)=>`<i class="${occupied.has(i)?"occupied":""}" ${occupied.has(i)?`data-arrival="${occupied.get(i)}"`:""}></i>`).join("")}</div><div class="hall-legend"><span>Свободно</span><span>Занято</span></div><div class="reveal-totals"><h3>${s.visitors===state.capacity?"✦ Аншлаг! ✦":"Продажа билетов завершена"}</h3><p>Продано ${s.visitors} из ${state.capacity} билетов · ${fmt(s.revenue)} в кассу.</p></div></div><div class="finish-visuals">${btn("Показать результат сразу","finishVisuals","quiet")}</div>`}</div><section class="screen-feedback"><h3>После сеанса</h3><div class="resources">${mini("Продано билетов",`${s.visitors} / ${state.capacity}`)}${mini("Зрители от рекламы",`+${s.extra}`)}${mini("Расходы на рекламу",fmt(s.ad))}${mini("Билеты за прошедшие показы",fmt(report.shows.slice(0,showIndex+1).reduce((n,t)=>n+t.revenue,0)))}</div><h3>Что говорят зрители</h3><div class="reviews">${reviews.map(v=>`<article class="review"><div class="review-head"><span class="stars" aria-label="${v.stars} из 5">${"★".repeat(v.stars)}${"☆".repeat(5-v.stars)}</span><small>${v.person}</small></div><p>«${v.quote}»</p></article>`).join("")||"<p>Отдельных отзывов об этом сеансе пока нет. Все сообщения района будут в отчёте недели.</p>"}</div></section><div class="bottom screening-next"><span>${last?"Все показы завершены. Дальше — полный отчёт, отзывы зрителей и записка Анны.":"После последнего сеанса откроются итоги всей недели."}</span>${btn(last?"К итогам недели и отзывам →":"Следующий сеанс →","screenNext","primary")}</div>`;
}
 function results(){
 const r=report,f=r.feedback||feedback(E,state,owned,r);
 root.innerHTML=`<div class="section-title"><div><small>КИНОТЕАТР · ВЕЧЕР ПОСЛЕ ПОКАЗОВ</small><h2>Итоги недели ${state.week}</h2><p>${r.profit>=0?"Касса закрылась с прибылью":"Расходы превысили доходы"}</p></div><div class="tag report-badge ${r.profit<0?"bad":""}">${r.profit>=0?"+":""}${fmt(r.profit)}</div></div><div class="report-ticket"><span>КАССОВАЯ ЛЕНТА · НЕДЕЛЯ ${state.week}</span><b>${r.attendance} зрителей · ${r.shows.length} показов</b></div><div class="resources report-metrics">${animatedMetric("Билеты и буфет",r.revenue+r.buffet)}${animatedMetric("Прибыль",r.profit)}${animatedMetric("Касса",r.cash," ₽",state.cash)}${animatedMetric("Репутация",r.rep,"/100",state.rep,` (${r.repChange>=0?"+":""}${r.repChange})`)}</div><div class="finish-visuals">${btn("Показать итоги сразу","finishVisuals","quiet")}</div><details class="receipt" open><summary>Кассовый отчёт · доходы и расходы</summary>${[["Билеты",fmt(r.revenue)],["Буфет (чистый доход)",fmt(r.buffet)],["Лицензии","−"+fmt(r.licenses)],["Реклама","−"+fmt(r.ads)],["Проведение показов","−"+fmt(r.service)],["Аренда и обязательные расходы","−"+fmt(r.fixed)],["Итого",fmt(r.profit)]].map(([l,v])=>`<div class="receipt-row"><span>${l}</span><b>${v}</b></div>`).join("")}</details><h3 class="report-heading">Посещаемость сеансов</h3><div class="reports">${r.shows.map(s=>`<article class="panel2"><div class="report-title"><b>${s.name}</b><span>${time(s.start)} · ${s.visitors}/${state.capacity}</span></div><div class="occupancy" aria-label="Заполненность ${Math.round(s.visitors/state.capacity*100)} процентов"><span style="width:${100*s.visitors/state.capacity}%"></span></div><small>${Math.round(s.visitors/state.capacity*100)}% мест занято</small>${seats(s.visitors,state.capacity)}<div class="muted">Без рекламы: ${s.demand} · благодаря рекламе: +${s.extra}</div>${s.failed?`<p>Показ отменён.</p>`:""}${s.segments?`<details><summary>Кто пришёл</summary>${E.groups.map((g,i)=>`<div class="receipt-row"><span>${g.name}</span><b>${s.segments[i]}</b></div>`).join("")}</details>`:""}${s.orders?.length?`<details><summary>Откуда пришли зрители</summary>${s.orders.map(o=>`<div class="receipt-row"><span>${o.channelName} · ${fmt(o.cost)}</span><b>+${o.extra}</b></div>`).join("")}</details>`:""}<div class="receipt-row"><span>Вклад сеанса</span><b>${fmt(s.margin)}</b></div></article>`).join("")}</div><h3 class="report-heading">Отзывы посетителей</h3><div class="reviews">${f.reviews.map(v=>`<article class="review"><div class="review-head"><span class="stars" aria-label="${v.stars} из 5">${"★".repeat(v.stars)}${"☆".repeat(5-v.stars)}</span><small>${v.film} · ${v.time}</small></div><p>«${v.quote}»</p><div class="review-fact">${v.person}</div></article>`).join("")||"<p>Сегодня зрительских отзывов нет.</p>"}</div><div class="panel2 admin-note"><div class="note-seal" aria-hidden="true">А</div><small>АННА · АДМИНИСТРАТОР</small><h3>Записка после закрытия кассы</h3>${f.notes.map(n=>`<p>${n}</p>`).join("")}</div><div class="bottom"><span>Касса после недели: <b>${fmt(r.cash)}</b></span>${btn(r.cash<0?"Завершить":"К развитию кинотеатра →","settle","primary")}</div>`;
}
 function development(){
 root.innerHTML=`<div class="section-title"><div><small>РАЗВИТИЕ КИНОТЕАТРА</small><h2>Выбери направление развития</h2></div></div><p>Улучшения действуют с будущей недели. Для победы достаточно любых двух; каждое меняет условия управления.</p><div class="decision-grid">${E.improvements.map(u=>`<div class="panel2"><h3>${u.name}</h3><p>${u.desc}</p><p class="muted">Стоимость: ${fmt(u.cost)}</p>${btn(state[u.id]?"Установлено":state.week<u.week?"С "+u.week+"-й недели":"Купить · "+fmt(u.cost),"improve:"+u.id,"primary",!!state[u.id]||state.cash<u.cost||state.week<u.week)}</div>`).join("")}</div><div class="bottom"><span>Улучшения: ${E.upgradeCount(state)} / минимум 2</span>${btn(!state.free&&state.week===E.WEEKS?"Подвести итоги →":"Следующая неделя →","next","primary")}</div>`;
}
 function ending(){
 const win=E.won(state);
 const confetti=win?Array.from({length:22},(_,i)=>`<i style="--x:${(i*37+11)%100}%;--d:${i%7*85}ms;--r:${i*47%360}deg;--s:${5+i%4*2}px;--c:${["#e9bd7a","#fff0c1","#bc7f5e","#9db9a5"][i%4]}"></i>`).join(""):"";
 root.innerHTML=`<div class="final-scene ${win?"final-win":"final-loss"}"><div class="final-particles" aria-hidden="true">${confetti}</div><div class="final-sign"><span>ПОСЛЕДНИЙ СЕАНС</span><strong>${win?"КИНОТЕАТР ЖИВЁТ":"КИНОТЕАТР ЗАКРЫТ"}</strong><small>${win?"✦ ДОГОВОР ПРОДЛЁН ✦":"СВЕТ В ЗАЛЕ ПОГАС"}</small></div><div class="final-curtain" aria-hidden="true"></div></div><div class="section-title"><div><small>${state.free?"СВОБОДНАЯ ИГРА":"ИТОГ КАМПАНИИ"}</small><h2>${state.cash<0?"Кинотеатр закрылся":win?"Последний сеанс отменяется!":"Договор аренды не продлён"}</h2></div></div><p>${win?"Соседи снова ходят в кино. Кинотеатр заработал право продолжить работу.":"Арендодатель ждёт устойчивой кассы, доверия зрителей и обновлённого зала. Можно попробовать другую стратегию."}</p><div class="resources">${mini("Касса",fmt(state.cash)+" / "+fmt(E.TARGET))}${mini("Репутация",state.rep+" / "+E.REPTARGET)}${mini("Улучшения",`${E.upgradeCount(state)}/2`)}</div><div class="panel2"><h3>История кинотеатра</h3>${archive.slice(-12).map((r,i)=>`<p>Неделя ${Math.max(0,archive.length-12)+i+1}: ${r.shows.length} показов, ${r.attendance} зрителей, прибыль ${fmt(r.profit)}</p>`).join("")}</div><div class="small-row">${win&&state.cash>=0?btn("Продолжить в свободном режиме","free","primary"):""}${btn("Новая кампания","reset","quiet")}</div>`;
}
 function save(){try{localStorage.setItem(saveKey,JSON.stringify({state,owned,selected,ads,phase,report,help,previous,showIndex,archive:archive.slice(-50),learnedDP,learnedLP}))}catch{}}
 function load(){try{const d=JSON.parse(localStorage.getItem(saveKey));if(!d||!d.state||!Number.isInteger(d.state.week)||d.state.week<1||d.phase<0||(d.phase>5&&d.phase!==7&&d.phase!==8)||!Array.isArray(d.archive))return false;({state,owned,selected,ads,phase,report,help,previous,archive,learnedDP,learnedLP}=d);showIndex=d.showIndex||0;state=E.migrateIncidents(state,archive,phase);state.observations=state.observations||[];state.estimates=state.estimates||{};help=state.week<=2&&help;dp=null;tab=null;enter=null;boost={};notice="";demo=null;lpMoves=0;render();return true}catch{return false}}
 function menu(){let has=false;try{has=!!localStorage.getItem(saveKey)}catch{}root.innerHTML=`<div class="panel2 cinema-menu"><div class="marquee" aria-hidden="true"><span>КИНОТЕАТР</span><strong>ПОСЛЕДНИЙ СЕАНС</strong><span>✦ &nbsp; СЕГОДНЯ В ПРОКАТЕ &nbsp; ✦</span></div><small>РАЙОННЫЙ КИНОТЕАТР · 8 НЕДЕЛЬ ДО ЗАКРЫТИЯ</small><h2>Сможешь ли ты спасти «Последний сеанс»?</h2><p>Управляй афишей, распределяй рекламу, слушай зрителей и развивай кинотеатр. Первые две недели Анна поможет разобраться, затем решения за тобой. В новой кампании появились городские события, рекламные каналы и развитие зала.</p><div class="small-row">${btn("Начать новую кампанию","reset","primary")}${has?btn("Продолжить сохранённую игру","load","quiet"):""}</div></div>`}
 function handle(action){
  notice="";const [a,id,dir,delta]=action.split(":");
  if(a==="audio"){if(typeof CinemaAudio!=="undefined")CinemaAudio.toggle();return}
  if(a==="effects"){if(typeof CinemaAudio!=="undefined")CinemaAudio.toggleEffects();return}
  if(a==="motion"){cycleMotion();return}
  if(a==="finishVisuals"){finishAnimation();root.classList?.remove("scene-enter");$("sceneTransition")?.classList?.remove("transition-play");return}
  if(typeof CinemaAudio!=="undefined"&&!["ad","estimate","enter","pivot","dp"].includes(a))CinemaAudio.effect(a==="run"?"start":a==="screenNext"?"ticket":"click");
  if(a==="reset"){if(phase!==6&&typeof window!=="undefined"&&!window.confirm("Начать новую кампанию? Текущая партия будет заменена."))return;reset();return}
  if(a==="load"&&phase===6){if(!load()){notice="Сохранение недоступно.";render()}return}
  if(a==="menu"){if(phase!==6)save();phase=6;render();return}
  if(a==="readNews"&&phase===8)phase=0;
  
  if(a==="skipWeek"&&phase===0){if(typeof window==="undefined"||window.confirm("Не проводить показы? Расходы на содержание всё равно будут списаны.")){owned=[];selected=[];invalidate();report=E.runWeek(state,[],[],[],[]);report.feedback=feedback(E,state,[],report);archive.push(report);phase=3}}
  if(a==="estimate"&&state.week>2){const target=(id==="demand"?slots():E.adOptions(state,chosen())).find(t=>t.id===dir);if(target){const key=id==="demand"?"demand":"rate",step=key==="demand"?3:1,val=Math.max(key==="demand"?0:1,Math.min(key==="demand"?state.capacity:15,target[key]+(delta==="+"?step:-step)));state.estimates={...(state.estimates||{}),[dir]:{...(state.estimates?.[dir]||{}),[key]:val}};boost={};if(phase===1)openDP();if(phase===2)openLP();notice="Рабочая оценка изменена; расчёт начат заново."}}
  if(a==="incident"&&phase===0){const c=E.incident(state)?.choices.find(v=>v.id===id);if(c&&(!c.cost||state.cash>=E.licenseCost(state,owned)+E.overhead(state)-(E.decision(state)?.cost||0)+c.cost)){state={...state,decision:id};invalidate()}}
  if(a==="price"&&phase===0&&[35,45,55].includes(Number(id))){state={...state,price:Number(id)};invalidate()}
  if(a==="special"&&phase===0&&state.week>=5){if(state.special||state.cash>=E.licenseCost(state,owned)+E.overhead(state)+180){state={...state,special:!state.special};invalidate()}else notice="Не хватает денег на тематическую программу."}
  if(a==="buy"&&phase===0){
 const f=E.catalog(state).find(f=>f.id===id);if(!f)return;
 if(owned.includes(id)){
  const affected=chosen().filter(s=>s.film===id),removed=new Set(affected.map(s=>s.id));
  if(affected.length&&typeof window!=="undefined"&&!window.confirm("Отменить лицензию на «"+f.name+"»?\n\nИз афиши будут удалены следующие сеансы: "+affected.map(s=>time(s.start)).join(", ")+". Реклама этих сеансов также будет отменена. Остальные показы сохранятся."))return;
  owned=owned.filter(x=>x!==id);selected=selected.filter(x=>!removed.has(x));
  ads=Object.fromEntries(Object.entries(ads).filter(([key])=>!removed.has(key.split("~")[0])));
  if(affected.length)notice="Лицензия на «"+f.name+"» отменена. Удалено показов: "+affected.length+". Остальная афиша сохранена.";
  dp=null;tab=null;enter=null;boost={};previous=null;
 }else if(licCost()+f.cost+E.overhead(state)<=state.cash){
  owned.push(id);dp=null;tab=null;enter=null;boost={};previous=null;
 }else notice="Не хватает денег на лицензию и обязательные расходы.";
}
  if(a==="licenses"&&phase===1){phase=0;dp=null;tab=null;enter=null;boost={}}
  if(a==="schedule"&&phase===0&&owned.length&&(!E.incident(state)||state.decision)){phase=1}
  if(a==="slot"&&phase===1){const s=slots().find(x=>x.id===id);if(!s)return;if(check(id))changeSchedule(selected.filter(x=>x!==id));else if(chosen().some(t=>!E.compatible(t,s)))notice="Зал уже занят в это время. Сначала убери пересекающийся показ.";else changeSchedule([...selected,id])}
  if((a==="dpReset"||a==="teachDP")&&phase===1){if(a==="teachDP"){const box=$("dpBox");if(box)box.open=true}openDP();}
  if(a==="dp"&&dp&&dp.i<dp.rows.length){const i=dp.i,r=dp.rows[i],take=id==="take",value=take?dp.values[r.p]+r.v:dp.values[i];dp.values.push(value);dp.plans.push(take?[...dp.plans[r.p],r.s.id]:[...dp.plans[i]]);dp.steps.push({choice:id,value});dp.i++}
  if(a==="applyDP"&&dp&&dp.i===dp.rows.length){const ids=dp.plans.at(-1);changeSchedule(ids);learnedDP=true;dp=null;notice="Афиша перенесена. Проверь выбранные сеансы на временной шкале."}
  if(a==="help"&&state.week<=2)help=!help;
  if(a==="ads"&&phase===1&&selected.length)phase=2;
  if(a==="backSchedule"&&phase===2){boost={};phase=1;dp=null}
  if(a==="compare"&&phase===2){const {s,lim,x}=adData();if(E.feasible(s,lim,x)){boost=Object.fromEntries(chosen().map(t=>[t.id,0]));s.forEach((t,i)=>{boost[t.showId]+=(t.rate*E.perVisitor(state)-t.money*E.UNIT)*x[i]});previous={names:selectedNames(),value:chosen().reduce((n,t)=>n+t.value+boost[t.id],0)};phase=1;dp=null;notice="Текущая афиша учитывает рекламу. При замене показов рекламный план будет сброшен."}}
  if(a==="ad"&&phase===2){const s=E.adOptions(state,chosen()).find(t=>t.id===id);if(s)ads[id]=Math.max(0,Math.min(s.cap,(ads[id]||0)+(dir==="+"?.25:-.25)));tab=null;enter=null}
  if((a==="lpReset"||a==="teachLP")&&phase===2)openLP();
  if(a==="enter"&&tab){enter=Number(id)}
  if(a==="pivot"&&tab&&enter!==null){const next=E.pivot(tab,enter,Number(id));if(next){tab=next;enter=null;lpMoves++}else notice="Эта строка нарушит ограничение ресурса. Выбери строку с минимальным допустимым отношением."}
  if(a==="applyLP"&&tab){E.solution(tab).forEach((v,i)=>ads[adData().s[i].id]=v);learnedLP=learnedLP||lpMoves>0;tab=null;enter=null;notice="Рекламный план перенесён из рабочего листа. Проверь расходы и время команды."}
  if(a==="run"&&phase===2){const {s,lim,x}=adData();if(E.feasible(s,lim,x)){report=E.runWeek(state,owned,chosen(),s,x);report.feedback=feedback(E,state,owned,report);archive.push(report);showIndex=0;phase=7}}
  if(a==="screenNext"&&phase===7){showIndex++;if(showIndex>=report.shows.length)phase=3}
  if(a==="skipScreen"&&phase===7)phase=3;
  if(a==="settle"&&phase===3){state=E.remember({...state,cash:report.cash,rep:report.rep},report);phase=state.cash<0?5:4}
  if(a==="improve"&&phase===4){const u=E.buyImprovement(state,id);if(u)state=u}
  if(a==="upgrade"&&phase===4){const u=E.upgrade(state);if(u)state=u}
  if(a==="buffet"&&phase===4&&state.week>=3){const u=E.buyBuffet(state);if(u)state=u}
  if((a==="next"&&phase===4)||(a==="free"&&phase===5&&E.won(state))){if(a==="next"&&!state.free&&state.week===E.WEEKS)phase=5;else{state={...state,week:state.week+1,special:false,free:state.free||a==="free",estimates:{},decision:null};owned=[];selected=[];invalidate();report=null;help=state.week<=2;demo=null;phase=8}}
  render();
 }
 document.addEventListener("click",ev=>{const b=ev.target.closest("[data-action]");if(!b||b.disabled)return;const action=b.dataset.action,oldScene=root.dataset.scene;handle(action);if(oldScene===root.dataset.scene&&canAnimate()&&root.querySelectorAll){const next=Array.from(root.querySelectorAll("[data-action]")).find(el=>el.dataset.action===action)||b;if(next.classList){next.classList.remove("pressed-flash");void next.offsetWidth;next.classList.add("pressed-flash");if(typeof window.setTimeout==="function"){const token=String((Number(next.dataset.pressToken)||0)+1);next.dataset.pressToken=token;window.setTimeout(()=>{if(next.dataset.pressToken===token)next.classList.remove("pressed-flash")},440)}}}});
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
 root.querySelector("[data-action=run]").disabled=!valid;root.querySelector("[data-action=compare]").disabled=!valid;financialTerms();save();
});
 root.addEventListener("toggle",ev=>{if(ev.target.id==="dpBox"&&ev.target.open&&!dp){openDP();drawDP()}if(ev.target.id==="lpBox"&&ev.target.open&&!tab){openLP();drawLP()}},true);
 syncMotion();state=E.initial();owned=[];selected=[];ads={};phase=6;report=null;help=true;dp=null;tab=null;enter=null;notice="";boost={};previous=null;archive=[];learnedDP=false;learnedLP=false;lpMoves=0;demo=null;render();
}
if(typeof document!=="undefined")boot();
if(typeof module!=="undefined"){module.exports=makeEngine;module.exports.feedback=feedback;}
