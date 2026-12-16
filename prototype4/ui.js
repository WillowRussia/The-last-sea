const tabs=['Кинотеатр','Афиша','Лицензии','Реклама','Развитие','Отчёты']
const btn=(a,t,on=false,off=false)=>'<button data-a="'+a+'" class="'+(on?'on':'')+'" '+(off?'disabled':'')+'>'+t+'</button>'
const title=i=>films[i][0].split(' ·')[0], label=i=>title(i)+' '+films[i][1]+'–'+films[i][2]
const list=(a,fn)=>a.map(fn).join(''),sum=a=>a.reduce((n,i)=>n+value(i),0)
let tab=-1,speed=1,msg='',last=performance.now(),advance=clock(),storage=true
const key=location.search.includes('test')?'cinema4-test':'cinema4'
try{const data=localStorage.getItem(key);if(data){restore(data);speed=0}else fresh()}catch{fresh();storage=false}
function save(){try{localStorage.setItem(key,encode())}catch{storage=false}}
function show(i){tab=i;msg='';panel.scrollTop=0;render()}
const queue=()=>s.people.filter(p=>p.state==='queue').length
function cinema(){
 return 'Очередь '+queue()+' · вышли после фильма '+s.visits+'<p>Сегодня</p>'+list(s.shows,f=>label(f.i)+' · '+f.sold+'/'+f.seats+' · '+(s.tick>=f.b?'завершён':s.tick>=f.a?'в зале':'продажа')+'<meter max="'+f.seats+'" value="'+f.sold+'"></meter>')+
 '<p>Завтра · билет</p>'+list([35,50,65,80],p=>btn('price '+p,p+' ₽',s.price===p))+
 '<p>'+btn('tab 1','Править афишу')+btn('tab 2','Прокат')+btn('tab 4','Улучшения')+'</p>'+feedback()
}
function feedback(){
 return '<b>Отзывы</b><p>'+(s.shows.some(f=>f.count>f.seats)?'«Мне не хватило места!»':s.shows[0]?.price>=65?'«С семьёй слишком дорого».':!s.shows.some(f=>f.a>=225)?'«После работы нет показов».':s.shows.length<3?'«Хочется больше выбора».':'«Загляну ещё!»')+'</p>'
}
function board(){
 const a=s.plan,d=s.day+1
 return 'Завтра · '+events[eventAt(d)]+'<p>08:00 — 24:00 · повтор до конца проката</p><div class=track>'+list(a,i=>'<span style="left:'+((films[i][1]-8)*6.25)+'%;width:'+((films[i][2]-films[i][1])*6.25)+'%">'+title(i)+'</span>')+'</div><p>Вклад до аренды и рекламы <b>'+sum(a)+' ₽</b></p>'+
 list(available(d),i=>btn('film '+i,(a.includes(i)?'− ':'+ ')+label(i)+' · '+demand(i,d)+' чел. · '+value(i)+' ₽',a.includes(i)))+
 btn('tab 2','+ Лицензии')+'<p>Анна · Сохраните утро, затем попробуйте другую пару. Нажмите на вариант, чтобы вернуть его и добавить вечер.</p>'+
 btn('keep','Сохранить до '+Math.max(8,...a.map(i=>films[i][2]))+':00',false,!a.length)+btn('clear','Очистить')+
 list(s.saved,(x,j)=>'<div>'+btn('load '+j,x.map(label).join(' + ')+' · '+sum(x)+' ₽')+btn('drop '+j,'×')+'</div>')
}
function licenses(){
 return 'Прокат на 7 дней с завтра · '+license()+' ₽'+list(catalog(),i=>'<p>'+films[i][0]+' · '+films[i][1]+'–'+films[i][2]+'<br>'+btn('renew '+i,s.until[i]>s.day?'Продлить · до дня '+s.until[i]:'Купить',false,s.until[i]>s.day+7||s.cash<license())+' прогноз '+value(i)+' ₽/день</p>')+btn('tab 1','К афише')
}
const round=x=>Math.round(x*10)/10
function ads(){
 const q=s.q
 let html='Один показ завтра · оплата на рассвете. Смена цели или цены сбрасывает заказ.<p>'+list(s.plan,i=>btn('target '+i,label(i),q?.i===i))+'</p>'
 if(!q)return html+(s.plan.length?'Выберите фильм.':btn('tab 1','Сначала добавьте показ'))
 const a=amounts(q),names=['Сети','Щиты','Бюджет ₽','Часы','Зоны','Места']
 return html+'Сети · 12 ₽ / 2 ч / '+q.rates[0]+' чел.<br>Щиты · 28 ₽ / 1 ч / '+q.rates[1]+' чел.<p>Заказ · '+impact(q).cost+' ₽ · охват +'+round(impact(q).reach)+'</p>'+
 list(a,(x,i)=>(i===2?'<hr>Остатки<br>':'')+names[i]+' <b>'+round(x)+'</b> '+(x<1e-6&&i>1?'· предел':'')+'<br>')+
 '<p>Анна · Выберите, что увеличить до ближайшего предела. Можно и освободить ресурс. Осталось правок '+(4-s.moves)+'</p>'+
 list(names,(name,j)=>{
 const next=move(q,j)
 if(!next)return ''
 const changes=amounts(next).map((v,k)=>round(v-a[k])).map((v,k)=>v?names[k]+(v>0?' +':' ')+v:'').filter(Boolean)
 return btn('pivot '+j,'↑ '+name+' · '+(changes.join(' / ')||'смена ограничения'),false,s.moves>=4)
 })+btn('cancel','Отменить заказ')
}
function reports(){
 return (s.end?'<h3>'+s.end+'</h3>':'')+feedback()+'Репутация +1 от 22 билетов, −1 ниже 12. Аренда '+rent(s.day)+' ₽. <p>Вчера и ранее · вклад афиши без рекламы против расчёта Беллмана при тех же правах и цене. Реклама за вычетом затрат. Предел по симплекс-методу для этого показа, факт по сравнению с тем же днём без рекламы. Отклонение включает случайный спрос и аншлаги.</p>'+
 list(s.reports.slice(0,7),r=>'<p>День '+r.day+' · '+r.sold+' бил. · <b>'+r.net+' ₽</b><br>Афиша '+r.base+' / '+r.ref+' ₽ · реклама '+r.ads+ ' ₽ (предел '+r.limit+', факт '+r.actual+') · отклонение '+r.noise+' чел.</p>')+
 btn('new','Новая партия')+'<hr>Последние операции<br>'+list(s.log.slice(-40).reverse(),r=>r[0]+' д. · '+r[2]+' '+r[3]+' ₽<br>')
}
function render(){
 const mins=Math.floor(s.tick*2.4)
 hud.innerHTML='<strong>ПОСЛЕДНИЙ СЕАНС</strong> М'+Math.ceil(s.day/30)+' · день '+s.day+'/90 · '+(8+Math.floor(mins/60))+':'+String(mins%60).padStart(2,'0')+' <b>'+s.cash+' ₽</b> ★ '+s.rep+'/60 · '+s.sales+' бил. <span>Билет '+(s.shows[0]?.price??s.price)+' ₽ · показ '+(s.shows[0]?.cost??fee(s.day))+' ₽ · '+(s.shows[0]?.seats??cap())+' мест</span><small>Цель 100 000 ₽ · ★60 · ремонт '+s.up.length+'/2</small>'
 anna.innerHTML='<b>'+events[eventAt(s.day)]+'</b> · в очереди '+queue()+'<br>Анна · '+(!storage?'Сохранение недоступно':s.end||(!s.plan.length?'Завтра пусто! Купите права и добавьте показы.':s.plan.some(i=>s.until[i]<=s.day+1)?'Пора продлить лицензии.':s.day===1?'Красные фигурки идут за билетами. Нажмите на кинотеатр.':s.day===2?'Сравните «Орбиту» с двумя короткими фильмами.':s.day===3?'На щите можно привлечь зрителей на один показ.':s.day===4?'Буфет приносит доход с каждого билета.':'Завтра '+s.plan.map(title).join(', ')+' · аренда '+rent(s.day+1)+' ₽'))
 const navText='<div>'+list([0,.5,1,2,4,...(key.endsWith('test')?[40]:[])],x=>btn('speed '+x,x?x+'×':'Ⅱ',speed===x))+'</div><div>'+list(tabs,(t,i)=>btn('tab '+i,t,i===tab))+'</div>'
 if(nav.dataset.v!==navText){nav.innerHTML=nav.dataset.v=navText}
 panel.hidden=tab<0
 if(tab<0)return
 const content=btn('close','×')+'<h3>'+tabs[tab]+'</h3>'+(msg?'<p><b>'+msg+'</b></p>':'')+[cinema,board,licenses,ads,()=> 'Изменения зала и затрат с завтра. Услуги сразу.'+list(upgrades,([name,cost],i)=>'<p>'+btn('buy '+i,name+' · '+(has(i)?'✓':cost+' ₽'),false,!!has(i)||s.cash<cost)+'</p>'),reports][tab]()
 if(panel.dataset.v!==content)panel.innerHTML=panel.dataset.v=content
}
document.onclick=e=>{
 if(!e.target.dataset.a)return
 const [a,v]=e.target.dataset.a.split(' '),i=+v
 msg=''
 if(a==='zoom')scaleMap(i)
 if(a==='tab')return show(i)
 if(a==='close')return show(-1)
 if(a==='new'&&confirm('Начать заново? Текущая партия будет заменена.')){fresh();speed=1;show(-1)}
 if(s.end)return
 if(a==='speed'){last=performance.now();speed=i}
 if(a==='price'&&s.price!==i){s.price=i;s.q=null}
 if(a==='buy'){if(s.q)msg='Условия изменились. Обновите рекламный заказ.';buy(i)}
 if(a==='renew')renew(i)
 if(a==='keep')s.saved.unshift([...s.plan])
 if(a==='drop')s.saved.splice(i,1)
 if(a==='clear')s.plan=[]
 if(a==='load'){
 if(s.saved[i].every(j=>available(s.day+1).includes(j)))s.plan=[...s.saved[i]]
 else msg='Сначала продлите права'
 }
 if(a==='film'){
 if(s.plan.includes(i))s.plan=s.plan.filter(j=>j!==i)
 else if(compatible([...s.plan,i]))s.plan.push(i)
 else msg='Время занято. Снимите пересекающийся показ.'
 }
 if(a==='target'&&s.q?.i!==i)s.q=quote(i)
 if(a==='cancel'||!s.plan.includes(s.q?.i))s.q=null
 if(a==='pivot'&&s.moves<4){s.q=move(s.q,i);s.moves++}
 save();render()
}
document.onkeydown=e=>{if(e.key==='Escape')show(-1);if(e.code==='Space'&&e.target===document.body&&!s.end){speed=speed?0:1;render()}}
document.onvisibilitychange=()=>{last=performance.now();if(document.hidden){speed=0;save()}}
window.onpagehide=save
let update=0,stored=0
function frame(now){
 const ended=s.end,d=s.day
 if(!document.hidden)advance(Math.max(0,now-last),speed)
 last=now
 if(!ended&&s.end){speed=0;show(5);save()}
 if(now-update>150||s.day!==d){render();update=now}
 if(now-stored>3000&&speed){save();stored=now}
 draw(0);requestAnimationFrame(frame)
}
render();requestAnimationFrame(frame)
